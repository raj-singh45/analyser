const mongoose = require("mongoose");

const summarySchema = new mongoose.Schema({
  originalText: {
    type: String,
    required: true
  },
  summaryText: {
    type: String,
    required: true
  },
  keywords: {
    type: [String],
    default: []
  },
  bulletPoints: {       
    type: [String],
    default: []
  },
  transcript: {
    type: String,
    default: ""
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("Summary", summarySchema);
