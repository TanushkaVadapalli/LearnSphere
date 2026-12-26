
const express = require("express");
const router = express.Router();

const db = require("../db");
const verifyToken = require("../middleware/authMiddleware");

// Get all assessments created by the logged-in instructor
router.get("/", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({
        message: "Only instructors can view assessments."
      });
    }

    const [assessments] = await db.query(
      `SELECT
        assessment_id,
        course_id,
        title,
        duration_minutes,
        passing_marks,
        total_marks,
        status
       FROM assessments
       WHERE instructor_id = ?
       ORDER BY assessment_id DESC`,
      [req.user.userId]
    );

    res.json(assessments);

  } catch (error) {
    console.error("Fetch assessments error:", error.message);

    res.status(500).json({
      message: "Unable to fetch assessments."
    });
  }
});


// ==========================================
// GET ALL PENDING QUESTIONS FOR INSTRUCTOR
// ==========================================

router.get("/pending-questions", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({
        message: "Only instructors can view pending questions."
      });
    }

    const [questions] = await db.query(
      `SELECT
        q.question_id,
        q.assessment_id,
        a.title AS assessment_title,
        q.topic,
        q.difficulty,
        q.question_text,
        q.option_a,
        q.option_b,
        q.option_c,
        q.option_d,
        q.correct_option,
        q.explanation,
        q.approval_status
       FROM questions q
       INNER JOIN assessments a
         ON q.assessment_id = a.assessment_id
       WHERE a.instructor_id = ?
         AND q.approval_status = 'pending'
       ORDER BY q.question_id DESC`,
      [req.user.userId]
    );

    res.json(questions);

  } catch (error) {
    console.error("Fetch pending questions error:", error.message);

    res.status(500).json({
      message: "Unable to fetch pending questions."
    });
  }
});


// ==========================================
// ADD A MANUAL QUESTION TO AN ASSESSMENT
// ==========================================

router.post("/:assessmentId/questions", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({
        message: "Only instructors can add questions."
      });
    }

    const { assessmentId } = req.params;

    const {
      topic,
      difficulty,
      question_text,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_option,
      explanation
    } = req.body;

    if (
      !topic ||
      !question_text ||
      !option_a ||
      !option_b ||
      !option_c ||
      !option_d ||
      !["A", "B", "C", "D"].includes(correct_option)
    ) {
      return res.status(400).json({
        message: "Please provide all required question details."
      });
    }

    if (!["easy", "medium", "hard"].includes(difficulty)) {
      return res.status(400).json({
        message: "Difficulty must be easy, medium, or hard."
      });
    }

    const [assessments] = await db.query(
      `SELECT assessment_id, course_id
       FROM assessments
       WHERE assessment_id = ? AND instructor_id = ?`,
      [assessmentId, req.user.userId]
    );

    if (assessments.length === 0) {
      return res.status(404).json({
        message: "Assessment not found or access denied."
      });
    }

    const courseId = assessments[0].course_id;

    await db.query(
      `INSERT INTO questions
      (
        assessment_id,
        course_id,
        topic,
        difficulty,
        question_text,
        option_a,
        option_b,
        option_c,
        option_d,
        correct_option,
        explanation,
        approval_status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        assessmentId,
        courseId,
        topic,
        difficulty,
        question_text,
        option_a,
        option_b,
        option_c,
        option_d,
        correct_option,
        explanation || null
      ]
    );

    res.status(201).json({
      message: "Question added successfully! Pending instructor approval."
    });

  } catch (error) {
    console.error("Add question error:", error.message);

    res.status(500).json({
      message: "Server error while adding question."
    });
  }
});


// ==========================================
// EDIT A PENDING QUESTION
// ==========================================

router.put("/questions/:questionId", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({
        message: "Only instructors can edit questions."
      });
    }

    const questionId = Number(req.params.questionId);

    const {
      topic,
      difficulty,
      question_text,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_option,
      explanation
    } = req.body;

    if (!Number.isInteger(questionId) || questionId <= 0) {
      return res.status(400).json({
        message: "Invalid question ID."
      });
    }

    if (
      typeof topic !== "string" || !topic.trim() ||
      typeof question_text !== "string" || !question_text.trim() ||
      typeof option_a !== "string" || !option_a.trim() ||
      typeof option_b !== "string" || !option_b.trim() ||
      typeof option_c !== "string" || !option_c.trim() ||
      typeof option_d !== "string" || !option_d.trim() ||
      !["A", "B", "C", "D"].includes(correct_option) ||
      !["easy", "medium", "hard"].includes(difficulty)
    ) {
      return res.status(400).json({
        message: "Please provide valid question details."
      });
    }

    const [result] = await db.query(
      `UPDATE questions q
       INNER JOIN assessments a
         ON q.assessment_id = a.assessment_id
       SET
         q.topic = ?,
         q.difficulty = ?,
         q.question_text = ?,
         q.option_a = ?,
         q.option_b = ?,
         q.option_c = ?,
         q.option_d = ?,
         q.correct_option = ?,
         q.explanation = ?
       WHERE q.question_id = ?
         AND a.instructor_id = ?
         AND q.approval_status = 'pending'`,
      [
        topic.trim(),
        difficulty,
        question_text.trim(),
        option_a.trim(),
        option_b.trim(),
        option_c.trim(),
        option_d.trim(),
        correct_option,
        explanation ? explanation.trim() : null,
        questionId,
        req.user.userId
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Pending question not found or access denied."
      });
    }

    res.json({
      message: "Question updated successfully!"
    });

  } catch (error) {
    console.error("Edit question error:", error.message);

    res.status(500).json({
      message: "Unable to update question."
    });
  }
});


// ==========================================
// APPROVE OR REJECT A QUESTION
// ==========================================

router.patch("/questions/:questionId/status", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({
        message: "Only instructors can review questions."
      });
    }

    const questionId = Number(req.params.questionId);
    const { approval_status } = req.body;

    if (!Number.isInteger(questionId) || questionId <= 0) {
      return res.status(400).json({
        message: "Invalid question ID."
      });
    }

    if (!["approved", "rejected"].includes(approval_status)) {
      return res.status(400).json({
        message: "Status must be approved or rejected."
      });
    }

    const [result] = await db.query(
      `UPDATE questions q
       INNER JOIN assessments a
         ON q.assessment_id = a.assessment_id
       SET q.approval_status = ?
       WHERE q.question_id = ?
         AND a.instructor_id = ?
         AND q.approval_status = 'pending'`,
      [
        approval_status,
        questionId,
        req.user.userId
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Pending question not found or access denied."
      });
    }

    res.json({
      message: `Question ${approval_status} successfully!`,
      approval_status
    });

  } catch (error) {
    console.error("Question approval error:", error.message);

    res.status(500).json({
      message: "Unable to update question status."
    });
  }
});


// ==========================================
// VIEW QUESTIONS FOR A PARTICULAR ASSESSMENT
// ==========================================

router.get("/:assessmentId/questions", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({
        message: "Only instructors can view these questions."
      });
    }

    const { assessmentId } = req.params;

    const [assessments] = await db.query(
      `SELECT assessment_id
       FROM assessments
       WHERE assessment_id = ? AND instructor_id = ?`,
      [assessmentId, req.user.userId]
    );

    if (assessments.length === 0) {
      return res.status(404).json({
        message: "Assessment not found or access denied."
      });
    }

    const [questions] = await db.query(
      `SELECT
        question_id,
        topic,
        difficulty,
        question_text,
        option_a,
        option_b,
        option_c,
        option_d,
        correct_option,
        explanation,
        approval_status
       FROM questions
       WHERE assessment_id = ?
       ORDER BY question_id DESC`,
      [assessmentId]
    );

    res.json(questions);

  } catch (error) {
    console.error("Fetch questions error:", error.message);

    res.status(500).json({
      message: "Server error while fetching questions."
    });
  }
});

module.exports = router;
