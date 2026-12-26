
const express = require("express");
const db = require("../db");
const verifyToken = require("../middleware/authMiddleware");

const router = express.Router();

// ==========================================
// GET: Courses enrolled by the logged-in student
// ==========================================

router.get("/courses", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Access denied. Students only."
      });
    }

    const [courses] = await db.execute(
      `SELECT
          c.course_id,
          c.course_name,
          c.description,
          u.full_name AS instructor_name,
          e.enrolled_at
       FROM enrollments e
       JOIN courses c
          ON e.course_id = c.course_id
       LEFT JOIN users u
          ON c.instructor_id = u.user_id
       WHERE e.student_id = ?
       ORDER BY e.enrolled_at DESC`,
      [req.user.userId]
    );

    return res.status(200).json({
      message: "Student courses fetched successfully!",
      courses
    });

  } catch (error) {
    console.error("Fetch courses error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch student courses."
    });
  }
});


// ==========================================
// GET: Available courses for the student
// Includes enrollment request status
// ==========================================

router.get("/available-courses", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Access denied. Students only."
      });
    }

    const [courses] = await db.execute(
      `SELECT
          c.course_id,
          c.course_name,
          c.description,
          u.full_name AS instructor_name,
          er.status AS request_status
       FROM courses c
       LEFT JOIN users u
          ON c.instructor_id = u.user_id
       LEFT JOIN enrollment_requests er
          ON er.course_id = c.course_id
          AND er.student_id = ?
       WHERE NOT EXISTS (
          SELECT 1
          FROM enrollments e
          WHERE e.course_id = c.course_id
            AND e.student_id = ?
       )
       ORDER BY c.course_name`,
      [req.user.userId, req.user.userId]
    );

    return res.status(200).json({
      message: "Available courses fetched successfully!",
      courses
    });

  } catch (error) {
    console.error("Fetch available courses error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch available courses."
    });
  }
});


// ==========================================
// POST: Request enrollment in a course
// Instructor approval is required
// ==========================================

router.post("/courses/:courseId/enroll", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Access denied. Students only."
      });
    }

    const courseId = Number(req.params.courseId);
    const studentId = req.user.userId;

    if (!Number.isInteger(courseId) || courseId <= 0) {
      return res.status(400).json({
        message: "Invalid course ID."
      });
    }

    // Check whether the course exists
    const [courses] = await db.execute(
      `SELECT course_id, course_name
       FROM courses
       WHERE course_id = ?`,
      [courseId]
    );

    if (courses.length === 0) {
      return res.status(404).json({
        message: "Course not found."
      });
    }

    // Check whether the student is already enrolled
    const [existingEnrollment] = await db.execute(
      `SELECT enrollment_id
       FROM enrollments
       WHERE student_id = ? AND course_id = ?`,
      [studentId, courseId]
    );

    if (existingEnrollment.length > 0) {
      return res.status(409).json({
        message: "You are already enrolled in this course."
      });
    }

    // Check for an existing enrollment request
    const [existingRequest] = await db.execute(
      `SELECT request_id, status
       FROM enrollment_requests
       WHERE student_id = ? AND course_id = ?`,
      [studentId, courseId]
    );

    // Request is already pending
    if (
      existingRequest.length > 0 &&
      existingRequest[0].status === "pending"
    ) {
      return res.status(409).json({
        message: "Your enrollment request is already pending."
      });
    }

    // Request was already approved
    if (
      existingRequest.length > 0 &&
      existingRequest[0].status === "approved"
    ) {
      return res.status(409).json({
        message: "Your enrollment request was already approved."
      });
    }

    // If previously rejected, allow the student to request again
    if (
      existingRequest.length > 0 &&
      existingRequest[0].status === "rejected"
    ) {
      await db.execute(
        `UPDATE enrollment_requests
         SET status = 'pending',
             requested_at = CURRENT_TIMESTAMP
         WHERE request_id = ?`,
        [existingRequest[0].request_id]
      );

    } else {
      // Create a new pending enrollment request
      await db.execute(
        `INSERT INTO enrollment_requests
          (student_id, course_id, status)
         VALUES (?, ?, 'pending')`,
        [studentId, courseId]
      );
    }

    return res.status(201).json({
      message: `Enrollment request for ${courses[0].course_name} submitted successfully! Waiting for instructor approval.`,
      status: "pending"
    });

  } catch (error) {
    console.error("Enrollment request error:", error.message);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "An enrollment request already exists."
      });
    }

    return res.status(500).json({
      message: "Unable to submit enrollment request."
    });
  }
});


// ==========================================
// GET: Learning materials for an enrolled course
// ==========================================

router.get("/courses/:courseId/materials", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Access denied. Students only."
      });
    }

    const { courseId } = req.params;

    const [enrollments] = await db.execute(
      `SELECT enrollment_id
       FROM enrollments
       WHERE student_id = ? AND course_id = ?`,
      [req.user.userId, courseId]
    );

    if (enrollments.length === 0) {
      return res.status(403).json({
        message: "You are not enrolled in this course."
      });
    }

    const [materials] = await db.execute(
      `SELECT
          material_id,
          title,
          description,
          file_url,
          uploaded_at
       FROM learning_materials
       WHERE course_id = ?
       ORDER BY uploaded_at DESC`,
      [courseId]
    );

    return res.status(200).json({
      message: "Learning materials fetched successfully!",
      materials
    });

  } catch (error) {
    console.error("Fetch learning materials error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch learning materials."
    });
  }
});


// ==========================================
// GET: Student Performance Analytics
// Personalized Learning Recommendations
// ==========================================

router.get("/performance", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Access denied. Students only."
      });
    }

    const studentId = req.user.userId;

    // 1. Overall performance statistics
    const [stats] = await db.execute(
      `SELECT
          COUNT(aa.attempt_id) AS completed_assessments,

          COALESCE(
            SUM(CASE
              WHEN aa.score >= a.passing_marks THEN 1
              ELSE 0
            END), 0
          ) AS passed_assessments,

          COALESCE(
            SUM(CASE
              WHEN aa.score < a.passing_marks THEN 1
              ELSE 0
            END), 0
          ) AS failed_assessments,

          COALESCE(
            ROUND(
              AVG(
                CASE
                  WHEN a.total_marks > 0
                  THEN (aa.score / a.total_marks) * 100
                  ELSE NULL
                END
              ), 2
            ), 0
          ) AS average_percentage,

          COALESCE(
            MAX(
              CASE
                WHEN a.total_marks > 0
                THEN ROUND(
                  (aa.score / a.total_marks) * 100, 2
                )
                ELSE 0
              END
            ), 0
          ) AS highest_percentage

       FROM assessment_attempts aa
       JOIN assessments a
          ON aa.assessment_id = a.assessment_id

       WHERE aa.student_id = ?
         AND aa.status = 'submitted'`,
      [studentId]
    );

    // 2. Topic-wise performance
    // Based on actual submitted answers
    const [topicPerformance] = await db.execute(
      `SELECT
          COALESCE(q.topic, 'General') AS topic,

          COUNT(sa.answer_id) AS total_questions,

          COALESCE(
            SUM(
              CASE
                WHEN sa.is_correct = 1 THEN 1
                ELSE 0
              END
            ), 0
          ) AS correct_answers,

          COALESCE(
            ROUND(
              (
                SUM(
                  CASE
                    WHEN sa.is_correct = 1 THEN 1
                    ELSE 0
                  END
                ) / NULLIF(COUNT(sa.answer_id), 0)
              ) * 100, 2
            ), 0
          ) AS percentage

       FROM assessment_attempts aa

       JOIN student_answers sa
          ON aa.attempt_id = sa.attempt_id

       JOIN questions q
          ON sa.question_id = q.question_id

       WHERE aa.student_id = ?
         AND aa.status = 'submitted'

       GROUP BY q.topic

       ORDER BY percentage ASC`,
      [studentId]
    );

    // 3. Generate personalized recommendations
    const recommendations = topicPerformance.map((topic) => {
      const percentage = Number(topic.percentage);

      if (percentage < 50) {
        return {
          topic: topic.topic,
          percentage,
          level: "Needs Improvement",
          message:
            `Your accuracy in ${topic.topic} is ${percentage}%. ` +
            `Start by revising the fundamental concepts, ` +
            `reviewing incorrect answers and practising basic questions.`
        };
      }

      if (percentage < 75) {
        return {
          topic: topic.topic,
          percentage,
          level: "Developing",
          message:
            `You scored ${percentage}% in ${topic.topic}. ` +
            `Your understanding is developing. Focus on the concepts ` +
            `behind your incorrect answers and practise targeted questions.`
        };
      }

      if (percentage < 90) {
        return {
          topic: topic.topic,
          percentage,
          level: "Good Progress",
          message:
            `Great progress! You scored ${percentage}% in ${topic.topic}. ` +
            `Strengthen your understanding with intermediate-level ` +
            `questions and practise improving your accuracy.`
        };
      }

      return {
        topic: topic.topic,
        percentage,
        level: "Excellent",
        message:
          `Excellent work! You scored ${percentage}% in ${topic.topic}. ` +
          `Challenge yourself with advanced questions and explore ` +
          `more complex concepts to maintain your performance.`
      };
    });

    // 4. Return performance and recommendations
    return res.status(200).json({
      message: "Student performance fetched successfully!",

      stats: {
        completed_assessments: Number(
          stats[0].completed_assessments
        ),

        passed_assessments: Number(
          stats[0].passed_assessments
        ),

        failed_assessments: Number(
          stats[0].failed_assessments
        ),

        average_percentage: Number(
          stats[0].average_percentage
        ),

        highest_percentage: Number(
          stats[0].highest_percentage
        )
      },

      topic_performance: topicPerformance.map((topic) => ({
        ...topic,
        total_questions: Number(topic.total_questions),
        correct_answers: Number(topic.correct_answers),
        percentage: Number(topic.percentage)
      })),

      recommendations
    });

  } catch (error) {
    console.error("Student performance error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch student performance."
    });
  }
});

module.exports = router;
