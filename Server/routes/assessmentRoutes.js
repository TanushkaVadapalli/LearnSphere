
const express = require("express");
const db = require("../db");
const verifyToken = require("../middleware/authMiddleware");

const router = express.Router();

// ==========================================
// GET: Fetch published assessments for student
// ==========================================

router.get("/", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Access denied. Students only."
      });
    }

    const [assessments] = await db.execute(
      `SELECT
          a.assessment_id,
          a.title,
          a.duration_minutes,
          a.passing_marks,
          a.total_marks,
          a.status,
          c.course_id,
          c.course_name,
          (
            SELECT COUNT(*)
            FROM questions q
            WHERE q.assessment_id = a.assessment_id
            AND q.approval_status = 'approved'
          ) AS total_questions,
          (
            SELECT COUNT(*)
            FROM assessment_attempts aa
            WHERE aa.assessment_id = a.assessment_id
            AND aa.student_id = ?
            AND aa.status = 'submitted'
          ) AS already_submitted
       FROM assessments a
       INNER JOIN courses c
          ON a.course_id = c.course_id
       INNER JOIN enrollments e
          ON e.course_id = c.course_id
       WHERE e.student_id = ?
       AND a.status = 'published'
       ORDER BY a.created_at DESC`,
      [req.user.userId, req.user.userId]
    );

    return res.status(200).json({
      message: "Available assessments fetched successfully!",
      assessments
    });

  } catch (error) {
    console.error("Fetch student assessments error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch assessments."
    });
  }
});


// ==========================================
// POST: Start or resume an assessment
// ==========================================

router.post("/:assessmentId/start", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Access denied. Students only."
      });
    }

    const assessmentId = Number(req.params.assessmentId);
    const studentId = req.user.userId;

    if (!Number.isInteger(assessmentId) || assessmentId <= 0) {
      return res.status(400).json({
        message: "Invalid assessment ID."
      });
    }

    // Check published assessment and enrollment
    const [assessments] = await db.execute(
      `SELECT
          a.assessment_id,
          a.title,
          a.duration_minutes,
          a.total_marks,
          a.passing_marks
       FROM assessments a
       INNER JOIN enrollments e
          ON e.course_id = a.course_id
       WHERE a.assessment_id = ?
       AND e.student_id = ?
       AND a.status = 'published'`,
      [assessmentId, studentId]
    );

    if (assessments.length === 0) {
      return res.status(404).json({
        message: "Assessment not found or you are not enrolled."
      });
    }

    const assessment = assessments[0];

    // Fetch only approved questions
    const [questions] = await db.execute(
      `SELECT
          question_id,
          topic,
          difficulty,
          question_text,
          option_a,
          option_b,
          option_c,
          option_d
       FROM questions
       WHERE assessment_id = ?
       AND approval_status = 'approved'
       ORDER BY question_id`,
      [assessmentId]
    );

    if (questions.length === 0) {
      return res.status(400).json({
        message: "This assessment has no approved questions."
      });
    }

    // Check whether an attempt already exists
    const [existingAttempts] = await db.execute(
      `SELECT
          attempt_id,
          started_at,
          submitted_at,
          score,
          status
       FROM assessment_attempts
       WHERE assessment_id = ?
       AND student_id = ?`,
      [assessmentId, studentId]
    );

    if (existingAttempts.length > 0) {
      const attempt = existingAttempts[0];

      if (attempt.status === "submitted") {
        return res.status(409).json({
          message: "You have already submitted this assessment."
        });
      }

      const startedAt = new Date(attempt.started_at);
      const deadline = new Date(
        startedAt.getTime() +
        assessment.duration_minutes * 60 * 1000
      );

      const remainingSeconds = Math.max(
        0,
        Math.floor((deadline.getTime() - Date.now()) / 1000)
      );

      if (remainingSeconds <= 0) {
        return res.status(410).json({
          message: "Your assessment time has expired.",
          attempt_id: attempt.attempt_id
        });
      }

      return res.status(200).json({
        message: "Existing assessment attempt resumed!",
        attempt_id: attempt.attempt_id,
        assessment,
        questions,
        started_at: attempt.started_at,
        remaining_seconds: remainingSeconds
      });
    }

    // Create a new attempt
    const [result] = await db.execute(
      `INSERT INTO assessment_attempts
       (assessment_id, student_id, started_at, status)
       VALUES (?, ?, NOW(), 'in_progress')`,
      [assessmentId, studentId]
    );

    const [attemptRows] = await db.execute(
      `SELECT started_at
       FROM assessment_attempts
       WHERE attempt_id = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      message: "Assessment started successfully!",
      attempt_id: result.insertId,
      assessment,
      questions,
      started_at: attemptRows[0].started_at,
      remaining_seconds: assessment.duration_minutes * 60
    });

  } catch (error) {
    console.error("Start assessment error:", error.message);

    return res.status(500).json({
      message: "Unable to start assessment."
    });
  }
});


// ==========================================
// POST: Submit assessment and calculate score
// ==========================================

router.post("/:assessmentId/submit", verifyToken, async (req, res) => {
  let connection;

  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Access denied. Students only."
      });
    }

    const assessmentId = Number(req.params.assessmentId);
    const studentId = req.user.userId;
    const { attempt_id, answers } = req.body;

    if (
      !Number.isInteger(assessmentId) ||
      assessmentId <= 0 ||
      !Number.isInteger(Number(attempt_id)) ||
      !Array.isArray(answers)
    ) {
      return res.status(400).json({
        message: "Invalid assessment submission details."
      });
    }

    // Validate answer format and prevent duplicate question IDs
    const submittedAnswers = new Map();

    for (const answer of answers) {
      const questionId = Number(answer.question_id);
      const selectedOption =
        answer.selected_option === null ||
        answer.selected_option === ""
          ? null
          : String(answer.selected_option).toUpperCase();

      if (
        !Number.isInteger(questionId) ||
        questionId <= 0 ||
        (selectedOption !== null &&
          !["A", "B", "C", "D"].includes(selectedOption))
      ) {
        return res.status(400).json({
          message: "One or more submitted answers are invalid."
        });
      }

      if (submittedAnswers.has(questionId)) {
        return res.status(400).json({
          message: "Duplicate answers are not allowed."
        });
      }

      submittedAnswers.set(questionId, selectedOption);
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    // Lock the attempt while grading
    const [attempts] = await connection.execute(
      `SELECT
          aa.attempt_id,
          aa.started_at,
          aa.status,
          a.duration_minutes,
          a.total_marks
       FROM assessment_attempts aa
       INNER JOIN assessments a
          ON a.assessment_id = aa.assessment_id
       WHERE aa.attempt_id = ?
       AND aa.assessment_id = ?
       AND aa.student_id = ?
       FOR UPDATE`,
      [Number(attempt_id), assessmentId, studentId]
    );

    if (attempts.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Assessment attempt not found."
      });
    }

    const attempt = attempts[0];

    if (attempt.status === "submitted") {
      await connection.rollback();

      return res.status(409).json({
        message: "This assessment has already been submitted."
      });
    }

    // Check the server-side assessment deadline
    const startedAt = new Date(attempt.started_at);
    const deadline =
      startedAt.getTime() +
      Number(attempt.duration_minutes) * 60 * 1000;

    if (Date.now() > deadline) {
      await connection.rollback();

      return res.status(410).json({
        message: "Assessment time has expired. Submission was not accepted."
      });
    }

    // Fetch correct answers only on the backend
    const [questions] = await connection.execute(
      `SELECT question_id, correct_option
       FROM questions
       WHERE assessment_id = ?
       AND approval_status = 'approved'`,
      [assessmentId]
    );

    if (questions.length === 0) {
      await connection.rollback();

      return res.status(400).json({
        message: "No approved questions found."
      });
    }

    // Reject answers that do not belong to this assessment
    const validQuestionIds = new Set(
      questions.map(question => Number(question.question_id))
    );

    for (const questionId of submittedAnswers.keys()) {
      if (!validQuestionIds.has(questionId)) {
        await connection.rollback();

        return res.status(400).json({
          message: "An invalid question was submitted."
        });
      }
    }

    // Calculate equal marks per question
    const marksPerQuestion =
      Number(attempt.total_marks) / questions.length;

    let score = 0;

    // Save answers and calculate marks
    for (const question of questions) {
      const questionId = Number(question.question_id);
      const selectedOption =
        submittedAnswers.get(questionId) || null;

      const isCorrect =
        selectedOption !== null &&
        selectedOption === question.correct_option;

      const marksAwarded = isCorrect
        ? marksPerQuestion
        : 0;

      score += marksAwarded;

      await connection.execute(
        `INSERT INTO student_answers
         (attempt_id, question_id, selected_option, is_correct, marks_awarded)
         VALUES (?, ?, ?, ?, ?)`,
        [
          Number(attempt_id),
          questionId,
          selectedOption,
          isCorrect ? 1 : 0,
          marksAwarded
        ]
      );
    }

    score = Number(score.toFixed(2));

    // Mark attempt as submitted
    await connection.execute(
      `UPDATE assessment_attempts
       SET score = ?,
           submitted_at = NOW(),
           status = 'submitted'
       WHERE attempt_id = ?`,
      [score, Number(attempt_id)]
    );

    await connection.commit();

    return res.status(200).json({
      message: "Assessment submitted successfully!",
      attempt_id: Number(attempt_id),
      score,
      total_marks: Number(attempt.total_marks),
      percentage: Number(
        ((score / Number(attempt.total_marks)) * 100).toFixed(2)
      ),
      total_questions: questions.length,
      correct_answers: questions.filter(question => {
        return (
          submittedAnswers.get(Number(question.question_id)) ===
          question.correct_option
        );
      }).length
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Submit assessment error:", error.message);

    return res.status(500).json({
      message: "Unable to submit assessment."
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
});


 // ==========================================
// GET: Fetch assessment results for student
// ==========================================

router.get("/:assessmentId/result", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Access denied. Students only."
      });
    }

    const assessmentId = Number(req.params.assessmentId);
    const studentId = req.user.userId;

    if (!Number.isInteger(assessmentId) || assessmentId <= 0) {
      return res.status(400).json({
        message: "Invalid assessment ID."
      });
    }

    // Fetch the student's submitted attempt
    const [attempts] = await db.execute(
      `SELECT
          aa.attempt_id,
          aa.score,
          aa.started_at,
          aa.submitted_at,
          aa.status,
          a.title,
          a.total_marks,
          a.passing_marks,
          a.duration_minutes
       FROM assessment_attempts aa
       INNER JOIN assessments a
          ON a.assessment_id = aa.assessment_id
       INNER JOIN enrollments e
          ON e.course_id = a.course_id
       WHERE aa.assessment_id = ?
       AND aa.student_id = ?
       AND e.student_id = ?
       AND aa.status = 'submitted'`,
      [assessmentId, studentId, studentId]
    );

    if (attempts.length === 0) {
      return res.status(404).json({
        message: "No submitted assessment result found."
      });
    }

    const attempt = attempts[0];

    const score = Number(attempt.score);
    const totalMarks = Number(attempt.total_marks);
    const passingMarks = Number(attempt.passing_marks);

    const percentage = Number(
      ((score / totalMarks) * 100).toFixed(2)
    );

    // Fetch topic-wise performance
    const [topicRows] = await db.execute(
      `SELECT
          COALESCE(q.topic, 'General') AS topic,
          COUNT(*) AS total_questions,
          SUM(sa.is_correct) AS correct_answers,
          SUM(CASE WHEN sa.is_correct = 0 THEN 1 ELSE 0 END)
            AS incorrect_answers,
          SUM(sa.marks_awarded) AS marks_obtained
       FROM student_answers sa
       INNER JOIN questions q
          ON q.question_id = sa.question_id
       WHERE sa.attempt_id = ?
       GROUP BY q.topic
       ORDER BY q.topic`,
      [attempt.attempt_id]
    );

    const topicPerformance = topicRows.map(row => {
      const totalQuestions = Number(row.total_questions);
      const correctAnswers = Number(row.correct_answers || 0);
      const topicPercentage = Number(
        ((correctAnswers / totalQuestions) * 100).toFixed(2)
      );

      return {
        topic: row.topic,
        total_questions: totalQuestions,
        correct_answers: correctAnswers,
        incorrect_answers: Number(row.incorrect_answers || 0),
        marks_obtained: Number(row.marks_obtained || 0),
        percentage: topicPercentage,
        needs_improvement: topicPercentage < 50
      };
    });

    // Generate personalized recommendations
    const recommendations = topicPerformance
      .filter(topic => topic.percentage < 50)
      .map(topic => ({
        topic: topic.topic,
        message: `Your score in ${topic.topic} is below 50%. Please revise this topic and practice more questions.`
      }));

    // Fetch individual answers and correct answers
    // This is safe because the assessment is already submitted.
    const [answerDetails] = await db.execute(
      `SELECT
          q.question_id,
          q.topic,
          q.question_text,
          q.option_a,
          q.option_b,
          q.option_c,
          q.option_d,
          sa.selected_option,
          q.correct_option,
          q.explanation,
          sa.is_correct,
          sa.marks_awarded
       FROM student_answers sa
       INNER JOIN questions q
          ON q.question_id = sa.question_id
       WHERE sa.attempt_id = ?
       ORDER BY q.question_id`,
      [attempt.attempt_id]
    );

    return res.status(200).json({
      message: "Assessment results fetched successfully!",
      result: {
        attempt_id: attempt.attempt_id,
        assessment_title: attempt.title,
        score,
        total_marks: totalMarks,
        passing_marks: passingMarks,
        percentage,
        result_status: score >= passingMarks ? "Pass" : "Fail",
        started_at: attempt.started_at,
        submitted_at: attempt.submitted_at
      },
      topic_performance: topicPerformance,
      recommendations,
      answers: answerDetails
    });

  } catch (error) {
    console.error("Fetch assessment result error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch assessment results."
    });
  }
});


module.exports = router;
