const mongoose = require("mongoose");

const phishingResultSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
    },
    prediction: {
      type: String,
      default: "unknown",
      trim: true,
    },
    confidence: {
      type: Number,
      default: 0,
    },
    is_correct: {
      type: Boolean,
      default: null,
    },
  },
  {
    timestamps: true, // adds createdAt and updatedAt
  }
);

module.exports = mongoose.model("PhishingResult", phishingResultSchema);
