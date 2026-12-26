
const express = require("express");
const cors = require("cors");
require("dotenv").config();
const path = require("path");

const db = require("./db");
const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const instructorRoutes = require("./routes/instructorRoutes");
const questionRoutes = require("./routes/questionRoutes");
const aiQuestionRoutes = require("./routes/aiQuestionRoutes");
const assessmentRoutes = require("./routes/assessmentRoutes");
const adminRoutes = require("./routes/adminRoutes");


const app = express();

app.use(cors());
app.use(express.json());
// Make uploaded PDF files accessible
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

app.use("/api/auth", authRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/instructor", instructorRoutes);
app.use("/api/instructor/assessments", questionRoutes);
app.use("/api/instructor/ai-questions", aiQuestionRoutes);
app.use("/api/student/assessments", assessmentRoutes);
app.use("/api/admin", adminRoutes);

// Test backend route
app.get("/", (req, res) => {
  res.send("LearnSphere Backend Server is Running!");
});

// Test MySQL connection
app.get("/test-db", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT DATABASE() AS databaseName");

    res.json({
      message: "MySQL connected successfully!",
      database: rows[0].databaseName
    });
  } catch (error) {
    console.error("Database error:", error.message);
    res.status(500).json({
      message: "Database connection failed"
    });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`LearnSphere Server running on port ${PORT}`);
});
