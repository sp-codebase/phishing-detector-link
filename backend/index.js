const express = require("express");
const cors = require("cors");
const { spawn } = require("child_process");
const path = require("path");
require("dotenv").config();

const connectDB = require("./config/db");
const PhishingResult = require("./models/PhishingResult");
const deepfakeRouter = require("./deepfake/node/deepfakedetector.js");

const app = express();
const PORT = process.env.PORT || 5001;

/* ======================= CORS ======================= */
/* ======================= CORS ======================= */
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      process.env.FRONTEND_URL
    ].filter(Boolean),
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);
/* ======================= BODY ======================= */
app.use(express.json());

/* ======================= ROUTES ======================= */

// ✅ Deepfake
app.use("/api/deepfake", deepfakeRouter);

// ✅ Health
app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

// ✅ Dashboard API
app.get("/api/dashboard", async (req, res) => {
  console.log("🔥 Dashboard API HIT");

  try {
    const rows = await PhishingResult.find().sort({ createdAt: -1 }).limit(10);

    const total = await PhishingResult.countDocuments();
    const phishing = await PhishingResult.countDocuments({ prediction: "phishing" });

    const recent = rows.map((r) => ({
      id: r._id,
      type: "Phishing",
      result: r.prediction,
      confidence: Math.round((r.confidence || 0) * 100),
      time: r.createdAt,
    }));

    res.json({
      total,
      phishing,
      deepfake: 0,
      recent,
    });
  } catch (err) {
    console.error("❌ DB Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ✅ Update API
app.put("/api/update/:id", async (req, res) => {
  const { id } = req.params;
  const { prediction, is_correct } = req.body;

  try {
    const updated = await PhishingResult.findByIdAndUpdate(
      id,
      { prediction, is_correct },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: "Record not found" });
    }

    console.log("✅ Updated row:", id);
    res.json({ success: true, data: updated });
  } catch (err) {
    console.error("❌ Update Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ======================= ML ROUTE ======================= */
app.post("/api/predict-ml", (req, res) => {
  console.log("🔥 API HIT");
  const { url } = req.body;

  if (!url) {
    return res.status(400).json({ error: "URL is required" });
  }

  console.log("🔍 URL:", url);

  const pyScript = path.resolve(
    __dirname,
    "phishing",
    "python",
    "inspect_pipeline.py"
  );

  const pythonCmd = process.platform === "win32" ? "python" : "python3";
  const py = spawn(pythonCmd, ["-u", pyScript, url]);

  let output = "";
  let error = "";

  py.stdout.on("data", (data) => {
    output += data.toString();
  });

  py.stderr.on("data", (data) => {
    error += data.toString();
  });

  py.on("close", async (code) => {
    console.log("🛑 Python exit:", code);
    console.log("RAW OUTPUT:", output);

    if (code !== 0) {
      console.error("❌ Python Error:", error);
      return res.status(500).json({ error: "Python failed" });
    }

    let result;
    try {
      result = JSON.parse(output);
      console.log("✅ Parsed JSON:", result);
    } catch (err) {
      console.error("❌ JSON parse error:", output);
      return res.status(500).json({ error: "Invalid ML Output" });
    }

    const prediction = result.prediction || "unknown";
    const confidence = result.confidence || 0;

    console.log("👉 Inserting:", url, prediction, confidence);

    try {
      const savedDoc = await PhishingResult.create({
        url,
        prediction,
        confidence,
      });

      console.log("✅ Saved to MongoDB:", savedDoc._id);

      res.json({
        success: true,
        result,
      });
    } catch (dbErr) {
      console.error("❌ DB INSERT ERROR:", dbErr);
      return res.status(500).json({ error: "DB insert failed" });
    }
  });
});

/* ======================= START ======================= */

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
});
