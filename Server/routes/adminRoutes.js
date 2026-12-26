
const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db");
const verifyToken = require("../middleware/authMiddleware");

const router = express.Router();

// Admin authorization
const verifyAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      message: "Access denied. Admins only."
    });
  }

  next();
};

// GET: Dashboard statistics
router.get("/stats", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const [students] = await db.execute(
      "SELECT COUNT(*) AS total FROM users WHERE role = 'student'"
    );

    const [instructors] = await db.execute(
      "SELECT COUNT(*) AS total FROM users WHERE role = 'instructor'"
    );

    const [courses] = await db.execute(
      "SELECT COUNT(*) AS total FROM courses"
    );

    const [activeUsers] = await db.execute(
      `SELECT COUNT(*) AS total
       FROM users
       WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)`
    );

    res.status(200).json({
      totalStudents: students[0].total,
      totalInstructors: instructors[0].total,
      totalCourses: courses[0].total,
      activeUsers: activeUsers[0].total
    });

  } catch (error) {
    console.error("Admin statistics error:", error);

    res.status(500).json({
      message: "Failed to fetch dashboard statistics."
    });
  }
});

// GET: All registered students
router.get("/students", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const [students] = await db.execute(`
      SELECT
        u.user_id,
        u.full_name,
        u.email,
        u.created_at,
        GROUP_CONCAT(
          DISTINCT c.course_name
          ORDER BY c.course_name
          SEPARATOR ', '
        ) AS enrolled_courses
      FROM users u
      LEFT JOIN enrollments e ON u.user_id = e.student_id
      LEFT JOIN courses c ON e.course_id = c.course_id
      WHERE u.role = 'student'
      GROUP BY u.user_id, u.full_name, u.email, u.created_at
      ORDER BY u.created_at DESC
    `);

    res.status(200).json(students);

  } catch (error) {
    console.error("Fetch students error:", error);

    res.status(500).json({
      message: "Failed to fetch students."
    });
  }
});

// GET: All registered instructors
router.get("/instructors", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const [instructors] = await db.execute(`
      SELECT
        u.user_id,
        u.full_name,
        u.email,
        u.created_at,
        GROUP_CONCAT(
          DISTINCT c.course_name
          ORDER BY c.course_name
          SEPARATOR ', '
        ) AS assigned_courses
      FROM users u
      LEFT JOIN courses c ON u.user_id = c.instructor_id
      WHERE u.role = 'instructor'
      GROUP BY u.user_id, u.full_name, u.email, u.created_at
      ORDER BY u.created_at DESC
    `);

    res.status(200).json(instructors);

  } catch (error) {
    console.error("Fetch instructors error:", error);

    res.status(500).json({
      message: "Failed to fetch instructors."
    });
  }
});

// POST: Add a new instructor (Admin only)
router.post("/instructors", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { full_name, email, password } = req.body;

    // Validate required fields
    if (!full_name || !email || !password) {
      return res.status(400).json({
        message: "Full name, email and password are required."
      });
    }

    const instructorName = full_name.trim();
    const instructorEmail = email.trim().toLowerCase();

    if (!instructorName || !instructorEmail) {
      return res.status(400).json({
        message: "Please enter a valid name and email."
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(instructorEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address."
      });
    }

    // Validate password
    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters."
      });
    }

    // Check whether email already exists
    const [existingUser] = await db.execute(
      "SELECT user_id FROM users WHERE email = ?",
      [instructorEmail]
    );

    if (existingUser.length > 0) {
      return res.status(409).json({
        message: "An account with this email already exists."
      });
    }

    // Hash password using bcrypt
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert instructor with fixed instructor role
    const [result] = await db.execute(
      `INSERT INTO users
       (full_name, email, password_hash, role)
       VALUES (?, ?, ?, 'instructor')`,
      [instructorName, instructorEmail, hashedPassword]
    );

    res.status(201).json({
      message: "Instructor added successfully!",
      instructor: {
        user_id: result.insertId,
        full_name: instructorName,
        email: instructorEmail,
        role: "instructor"
      }
    });

  } catch (error) {
    console.error("Add instructor error:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "An account with this email already exists."
      });
    }

    res.status(500).json({
      message: "Failed to add instructor."
    });
  }
});

// GET: All courses with instructor details
router.get("/courses", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const [courses] = await db.execute(`
      SELECT
        c.course_id,
        c.course_name,
        c.description,
        c.created_at,
        u.full_name AS instructor_name,
        u.email AS instructor_email,
        COUNT(DISTINCT e.student_id) AS enrolled_students
      FROM courses c
      LEFT JOIN users u
        ON c.instructor_id = u.user_id
      LEFT JOIN enrollments e
        ON c.course_id = e.course_id
      GROUP BY
        c.course_id,
        c.course_name,
        c.description,
        c.created_at,
        u.full_name,
        u.email
      ORDER BY c.course_id ASC
    `);

    res.status(200).json(courses);

  } catch (error) {
    console.error("Fetch courses error:", error);

    res.status(500).json({
      message: "Failed to fetch courses."
    });
  }
});

// GET: Reports and Analytics
router.get("/reports", verifyToken, verifyAdmin, async (req, res) => {
  try {

    // Total assessments
    const [assessments] = await db.execute(`
      SELECT COUNT(*) AS total
      FROM assessments
    `);

    // Total submitted assessment attempts
    const [attempts] = await db.execute(`
      SELECT COUNT(*) AS total
      FROM assessment_attempts
      WHERE submitted_at IS NOT NULL
    `);

    // Overall average student score
    const [averageScore] = await db.execute(`
      SELECT
        COALESCE(
          ROUND(
            AVG(
              (aa.score / NULLIF(a.total_marks, 0)) * 100
            ),
            2
          ),
          0
        ) AS average_percentage
      FROM assessment_attempts aa
      INNER JOIN assessments a
        ON aa.assessment_id = a.assessment_id
      WHERE aa.submitted_at IS NOT NULL
        AND a.total_marks > 0
    `);

    // Overall pass percentage
    const [passStats] = await db.execute(`
      SELECT
        COUNT(*) AS total_attempts,
        SUM(
          CASE
            WHEN aa.score >= a.passing_marks THEN 1
            ELSE 0
          END
        ) AS passed_attempts
      FROM assessment_attempts aa
      INNER JOIN assessments a
        ON aa.assessment_id = a.assessment_id
      WHERE aa.submitted_at IS NOT NULL
    `);

    const totalAttempts = Number(passStats[0].total_attempts);
    const passedAttempts = Number(passStats[0].passed_attempts || 0);

    const passPercentage = totalAttempts > 0
      ? Number(((passedAttempts / totalAttempts) * 100).toFixed(2))
      : 0;

    // Course-wise analytics
    const [courseReports] = await db.execute(`
      SELECT
        c.course_id,
        c.course_name,

        (
          SELECT COUNT(*)
          FROM enrollments e
          WHERE e.course_id = c.course_id
        ) AS enrolled_students,

        (
          SELECT COUNT(*)
          FROM assessments a
          WHERE a.course_id = c.course_id
        ) AS total_assessments,

        (
          SELECT COUNT(*)
          FROM assessment_attempts aa
          INNER JOIN assessments a
            ON aa.assessment_id = a.assessment_id
          WHERE a.course_id = c.course_id
            AND aa.submitted_at IS NOT NULL
        ) AS total_attempts,

        (
          SELECT COALESCE(
            ROUND(
              AVG(
                (aa.score / NULLIF(a.total_marks, 0)) * 100
              ),
              2
            ),
            0
          )
          FROM assessment_attempts aa
          INNER JOIN assessments a
            ON aa.assessment_id = a.assessment_id
          WHERE a.course_id = c.course_id
            AND aa.submitted_at IS NOT NULL
            AND a.total_marks > 0
        ) AS average_score,

        (
          SELECT COALESCE(
            ROUND(
              100 * SUM(
                CASE
                  WHEN aa.score >= a.passing_marks THEN 1
                  ELSE 0
                END
              ) / NULLIF(COUNT(*), 0),
              2
            ),
            0
          )
          FROM assessment_attempts aa
          INNER JOIN assessments a
            ON aa.assessment_id = a.assessment_id
          WHERE a.course_id = c.course_id
            AND aa.submitted_at IS NOT NULL
        ) AS pass_percentage

      FROM courses c
      ORDER BY c.course_name ASC
    `);

    // Send complete report
    res.status(200).json({
      totalAssessments: assessments[0].total,
      totalAttempts: attempts[0].total,
      averageScore: averageScore[0].average_percentage,
      passPercentage,
      totalPassed: passedAttempts,
      courseReports
    });

  } catch (error) {
    console.error("Admin reports error:", error);

    res.status(500).json({
      message: "Failed to fetch reports and analytics."
    });
  }
});

module.exports = router;
