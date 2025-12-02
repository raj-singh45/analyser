const express = require("express");
const mongoose = require("mongoose");
const Summary = require("./models/Summary");

const app = express();
app.use(express.json());
app.use(express.static("public"));

// --------------------
// DB Connection
// --------------------
const MONGO_URL = "mongodb://127.0.0.1:27017/smartLectureDB";

mongoose.connect(MONGO_URL)
  .then(() => console.log("🟢 MongoDB Connected"))
  .catch(err => console.log("❌ DB Error:", err));

// --------------------
// APIs
// --------------------

// Save summary (with bulletPoints)
app.post("/api/save-summary", async (req, res) => {
  try {
    const { originalText, summaryText, keywords, bulletPoints, transcript } = req.body;

    const newData = new Summary({
      originalText,
      summaryText,
      keywords,
      bulletPoints, // store bullets
      transcript
    });

    await newData.save();
    res.json({ success: true, msg: "Saved Successfully!" });
  } catch (err) {
    console.log(err);
    res.json({ success: false });
  }
});

// Fetch all summaries
app.get("/api/summaries", async (req, res) => {
  const data = await Summary.find().sort({ createdAt: -1 });
  res.json(data);
});

// Delete a summary
app.delete("/api/summaries/:id", async (req, res) => {
  await Summary.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});

// Start server
app.listen(5000, () => console.log("🚀 Server running on port 5000"));
