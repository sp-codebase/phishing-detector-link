const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      console.warn("⚠️ Warning: MONGO_URI is not set in .env! Attempting default local fallback.");
    }
    const conn = await mongoose.connect(
      mongoUri || "mongodb://127.0.0.1:27017/project_phishing"
    );
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (err) {
    console.error("❌ MongoDB Connection Error:", err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
