
const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db");
const verifyToken = require("../middleware/authMiddleware");

const upload = require("../middleware/uploadMiddleware");
const fs = require("fs");

const router = express.Router();


// ==========================================
// GET: Fetch courses assigned to instructor
// ==========================================

router.get("/courses", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({
        message: "Access denied. Instructors only."
      });
    }

    const [courses] = await db.execute(
      `SELECT
          c.course_id,
          c.course_name,
          c.description,
          COUNT(DISTINCT e.student_id) AS total_students,
          (
            SELECT COUNT(*)
            FROM assessments a
            WHERE a.course_id = c.course_id
          ) AS total_assessments
       FROM courses c
       LEFT JOIN enrollments e
          ON c.course_id = e.course_id
       WHERE c.instructor_id = ?
       GROUP BY c.course_id, c.course_name, c.description
       ORDER BY c.course_id`,
      [req.user.userId]
    );

    return res.status(200).json({
      message: "Instructor courses fetched successfully!",
      courses
    });

  } catch (error) {
    console.error("Fetch instructor courses error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch instructor courses."
    });
  }
});


// ==========================================
// POST: Create a new course
// ==========================================

router.post("/courses", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({
        message: "Access denied. Instructors only."
      });
    }

    const { course_name, description } = req.body;

    if (!course_name || !course_name.trim()) {
      return res.status(400).json({
        message: "Course name is required."
      });
    }

    const [existingCourses] = await db.execute(
      `SELECT course_id
       FROM courses
       WHERE LOWER(course_name) = LOWER(?)
       AND instructor_id = ?`,
      [course_name.trim(), req.user.userId]
    );

    if (existingCourses.length > 0) {
      return res.status(409).json({
        message: "You have already created a course with this name."
      });
    }

    const [result] = await db.execute(
      `INSERT INTO courses
       (course_name, description, instructor_id)
       VALUES (?, ?, ?)`,
      [
        course_name.trim(),
        description ? description.trim() : "",
        req.user.userId
      ]
    );

    return res.status(201).json({
      message: "Course created successfully!",
      course_id: result.insertId
    });

  } catch (error) {
    console.error("Create course error:", error.message);

    return res.status(500).json({
      message: "Unable to create course."
    });
  }
});


// ==========================================
// DELETE: Delete a course and related data
// ==========================================

router.delete("/courses/:courseId", verifyToken, async (req, res) => {
  let connection;

  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({
        message: "Access denied. Instructors only."
      });
    }

    const courseId = Number(req.params.courseId);

    if (!Number.isInteger(courseId) || courseId <= 0) {
      return res.status(400).json({
        message: "Invalid course ID."
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    // Verify course ownership
    const [courses] = await connection.execute(
      `SELECT course_id, course_name
       FROM courses
       WHERE course_id = ?
         AND instructor_id = ?
       FOR UPDATE`,
      [courseId, req.user.userId]
    );

    if (courses.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Course not found or access denied."
      });
    }

    const courseName = courses[0].course_name;

    // 1. Delete student answers
    await connection.execute(
      `DELETE sa
       FROM student_answers sa
       INNER JOIN assessment_attempts aa
         ON sa.attempt_id = aa.attempt_id
       INNER JOIN assessments a
         ON aa.assessment_id = a.assessment_id
       WHERE a.course_id = ?`,
      [courseId]
    );

    // 2. Delete assessment attempts
    await connection.execute(
      `DELETE aa
       FROM assessment_attempts aa
       INNER JOIN assessments a
         ON aa.assessment_id = a.assessment_id
       WHERE a.course_id = ?`,
      [courseId]
    );

    // 3. Delete questions belonging to the course
    await connection.execute(
      `DELETE FROM questions
       WHERE course_id = ?`,
      [courseId]
    );

    // 4. Delete assessments
    await connection.execute(
      `DELETE FROM assessments
       WHERE course_id = ?
         AND instructor_id = ?`,
      [courseId, req.user.userId]
    );

    // 5. Delete learning materials
    await connection.execute(
      `DELETE FROM learning_materials
       WHERE course_id = ?`,
      [courseId]
    );

    // 6. Delete enrollment requests
    await connection.execute(
      `DELETE FROM enrollment_requests
       WHERE course_id = ?`,
      [courseId]
    );

    // 7. Delete enrollments
    await connection.execute(
      `DELETE FROM enrollments
       WHERE course_id = ?`,
      [courseId]
    );

    // 8. Delete the course
    const [deleteResult] = await connection.execute(
      `DELETE FROM courses
       WHERE course_id = ?
         AND instructor_id = ?`,
      [courseId, req.user.userId]
    );

    if (deleteResult.affectedRows === 0) {
      throw new Error("Course could not be deleted.");
    }

    await connection.commit();

    return res.status(200).json({
      message: `"${courseName}" and its related records were deleted successfully.`,
      course_id: courseId
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Delete course error:", error.message);

    return res.status(500).json({
      message: "Unable to delete course. Please try again."
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
});


// ==========================================
// POST: Upload learning material
// ==========================================

router.post(
  "/courses/:courseId/materials",
  verifyToken,
  upload.single("file"),
  async (req, res) => {
    let uploadedFilePath = null;

    try {
      if (req.user.role !== "instructor") {
        if (req.file) {
          fs.unlinkSync(req.file.path);
        }

        return res.status(403).json({
          message: "Access denied. Instructors only."
        });
      }

      if (req.file) {
        uploadedFilePath = req.file.path;
      }

      const { courseId } = req.params;
      const { title, description } = req.body;

      if (!title || !title.trim()) {
        return res.status(400).json({
          message: "Material title is required."
        });
      }

      if (!req.file) {
        return res.status(400).json({
          message: "Please upload a PDF file."
        });
      }

      const [courses] = await db.execute(
        `SELECT course_id
         FROM courses
         WHERE course_id = ? AND instructor_id = ?`,
        [courseId, req.user.userId]
      );

      if (courses.length === 0) {
        return res.status(404).json({
          message: "Course not found or access denied."
        });
      }

      const fileUrl = `/uploads/${req.file.filename}`;

      const [result] = await db.execute(
        `INSERT INTO learning_materials
         (course_id, title, description, file_url, uploaded_by)
         VALUES (?, ?, ?, ?, ?)`,
        [
          courseId,
          title.trim(),
          description ? description.trim() : "",
          fileUrl,
          req.user.userId
        ]
      );

      return res.status(201).json({
        message: "Learning material uploaded successfully!",
        material_id: result.insertId,
        file_url: fileUrl
      });

    } catch (error) {
      console.error("Upload material error:", error.message);

      if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
        fs.unlinkSync(uploadedFilePath);
      }

      return res.status(500).json({
        message: "Unable to upload learning material."
      });
    }
  }
);


// ==========================================
// POST: Create a new assessment
// ==========================================

router.post("/assessments", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({
        message: "Access denied. Instructors only."
      });
    }

    const {
      course_id,
      title,
      duration_minutes,
      passing_marks,
      total_marks
    } = req.body;

    if (
      !course_id ||
      !title ||
      !title.trim() ||
      duration_minutes === undefined ||
      passing_marks === undefined ||
      total_marks === undefined
    ) {
      return res.status(400).json({
        message: "Please provide all assessment details."
      });
    }

    const duration = Number(duration_minutes);
    const passing = Number(passing_marks);
    const total = Number(total_marks);
    const courseId = Number(course_id);

    if (
      !Number.isInteger(courseId) ||
      courseId <= 0 ||
      !Number.isInteger(duration) ||
      duration <= 0 ||
      !Number.isFinite(passing) ||
      !Number.isFinite(total) ||
      total <= 0 ||
      passing < 0 ||
      passing > total
    ) {
      return res.status(400).json({
        message: "Please enter valid assessment values."
      });
    }

    const [courses] = await db.execute(
      `SELECT course_id
       FROM courses
       WHERE course_id = ? AND instructor_id = ?`,
      [courseId, req.user.userId]
    );

    if (courses.length === 0) {
      return res.status(404).json({
        message: "Course not found or access denied."
      });
    }

    const [result] = await db.execute(
      `INSERT INTO assessments
       (
         course_id,
         instructor_id,
         title,
         duration_minutes,
         passing_marks,
         total_marks,
         status
       )
       VALUES (?, ?, ?, ?, ?, ?, 'draft')`,
      [
        courseId,
        req.user.userId,
        title.trim(),
        duration,
        passing,
        total
      ]
    );

    return res.status(201).json({
      message: "Assessment created successfully!",
      assessment_id: result.insertId
    });

  } catch (error) {
    console.error("Create assessment error:", error.message);

    return res.status(500).json({
      message: "Unable to create assessment."
    });
  }
});


// ==========================================
// PATCH: Publish an assessment
// ==========================================

router.patch(
  "/assessments/:assessmentId/publish",
  verifyToken,
  async (req, res) => {
    try {
      if (req.user.role !== "instructor") {
        return res.status(403).json({
          message: "Access denied. Instructors only."
        });
      }

      const assessmentId = Number(req.params.assessmentId);

      if (!Number.isInteger(assessmentId) || assessmentId <= 0) {
        return res.status(400).json({
          message: "Invalid assessment ID."
        });
      }

      const [assessments] = await db.execute(
        `SELECT assessment_id, status
         FROM assessments
         WHERE assessment_id = ? AND instructor_id = ?`,
        [assessmentId, req.user.userId]
      );

      if (assessments.length === 0) {
        return res.status(404).json({
          message: "Assessment not found or access denied."
        });
      }

      if (assessments[0].status === "published") {
        return res.status(400).json({
          message: "This assessment is already published."
        });
      }

      const [questions] = await db.execute(
        `SELECT COUNT(*) AS approved_count
         FROM questions
         WHERE assessment_id = ?
         AND approval_status = 'approved'`,
        [assessmentId]
      );

      const approvedCount = Number(questions[0].approved_count);

      if (approvedCount === 0) {
        return res.status(400).json({
          message: "Please approve at least one question before publishing."
        });
      }

      await db.execute(
        `UPDATE assessments
         SET status = 'published'
         WHERE assessment_id = ? AND instructor_id = ?`,
        [assessmentId, req.user.userId]
      );

      return res.status(200).json({
        message: "Assessment published successfully!",
        assessment_id: assessmentId,
        approved_questions: approvedCount,
        status: "published"
      });

    } catch (error) {
      console.error("Publish assessment error:", error.message);

      return res.status(500).json({
        message: "Unable to publish assessment."
      });
    }
  }
);


// ==========================================
// GET: Fetch enrollment requests
// ==========================================

router.get("/enrollment-requests", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({
        message: "Access denied. Instructors only."
      });
    }

    const [requests] = await db.execute(
      `SELECT
          er.request_id,
          er.student_id,
          u.full_name AS student_name,
          u.email AS student_email,
          er.course_id,
          c.course_name,
          er.status,
          er.requested_at
       FROM enrollment_requests er
       JOIN users u
          ON er.student_id = u.user_id
       JOIN courses c
          ON er.course_id = c.course_id
       WHERE c.instructor_id = ?
         AND er.status = 'pending'
       ORDER BY er.requested_at ASC`,
      [req.user.userId]
    );

    return res.status(200).json({
      message: "Enrollment requests fetched successfully.",
      requests
    });

  } catch (error) {
    console.error("Fetch enrollment requests error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch enrollment requests."
    });
  }
});


// ==========================================
// PATCH: Approve an enrollment request
// ==========================================

router.patch(
  "/enrollment-requests/:requestId/approve",
  verifyToken,
  async (req, res) => {
    let connection;

    try {
      if (req.user.role !== "instructor") {
        return res.status(403).json({
          message: "Access denied. Instructors only."
        });
      }

      const requestId = Number(req.params.requestId);

      if (!Number.isInteger(requestId) || requestId <= 0) {
        return res.status(400).json({
          message: "Invalid enrollment request ID."
        });
      }

      connection = await db.getConnection();
      await connection.beginTransaction();

      const [requests] = await connection.execute(
        `SELECT
            er.request_id,
            er.student_id,
            er.course_id,
            er.status
         FROM enrollment_requests er
         JOIN courses c
            ON er.course_id = c.course_id
         WHERE er.request_id = ?
           AND c.instructor_id = ?
         FOR UPDATE`,
        [requestId, req.user.userId]
      );

      if (requests.length === 0) {
        await connection.rollback();

        return res.status(404).json({
          message: "Enrollment request not found or access denied."
        });
      }

      const request = requests[0];

      if (request.status !== "pending") {
        await connection.rollback();

        return res.status(409).json({
          message: "This enrollment request has already been processed."
        });
      }

      await connection.execute(
        `INSERT IGNORE INTO enrollments
         (student_id, course_id)
         VALUES (?, ?)`,
        [request.student_id, request.course_id]
      );

      await connection.execute(
        `UPDATE enrollment_requests
         SET status = 'approved'
         WHERE request_id = ?`,
        [requestId]
      );

      await connection.commit();

      return res.status(200).json({
        message: "Enrollment request approved successfully!",
        request_id: requestId,
        status: "approved"
      });

    } catch (error) {
      if (connection) {
        await connection.rollback();
      }

      console.error("Approve enrollment request error:", error.message);

      return res.status(500).json({
        message: "Unable to approve enrollment request."
      });

    } finally {
      if (connection) {
        connection.release();
      }
    }
  }
);


// ==========================================
// PATCH: Reject an enrollment request
// ==========================================

router.patch(
  "/enrollment-requests/:requestId/reject",
  verifyToken,
  async (req, res) => {
    try {
      if (req.user.role !== "instructor") {
        return res.status(403).json({
          message: "Access denied. Instructors only."
        });
      }

      const requestId = Number(req.params.requestId);

      if (!Number.isInteger(requestId) || requestId <= 0) {
        return res.status(400).json({
          message: "Invalid enrollment request ID."
        });
      }

      const [requests] = await db.execute(
        `SELECT er.request_id, er.status
         FROM enrollment_requests er
         JOIN courses c
            ON er.course_id = c.course_id
         WHERE er.request_id = ?
           AND c.instructor_id = ?`,
        [requestId, req.user.userId]
      );

      if (requests.length === 0) {
        return res.status(404).json({
          message: "Enrollment request not found or access denied."
        });
      }

      if (requests[0].status !== "pending") {
        return res.status(409).json({
          message: "This enrollment request has already been processed."
        });
      }

      await db.execute(
        `UPDATE enrollment_requests
         SET status = 'rejected'
         WHERE request_id = ?`,
        [requestId]
      );

      return res.status(200).json({
        message: "Enrollment request rejected successfully.",
        request_id: requestId,
        status: "rejected"
      });

    } catch (error) {
      console.error("Reject enrollment request error:", error.message);

      return res.status(500).json({
        message: "Unable to reject enrollment request."
      });
    }
  }
);


// ==========================================
// GET: Fetch students enrolled in instructor's courses
// ==========================================

router.get("/students", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({
        message: "Access denied. Instructors only."
      });
    }

    const [students] = await db.execute(
      `SELECT
        u.user_id,
        u.full_name,
        u.email,
        u.created_at,
        COUNT(DISTINCT e.course_id) AS enrolled_courses,
        GROUP_CONCAT(
          DISTINCT c.course_name
          ORDER BY c.course_name
          SEPARATOR ', '
        ) AS course_names,
        COUNT(DISTINCT aa.attempt_id) AS completed_assessments,
        COALESCE(
          ROUND(
            AVG(
              CASE
                WHEN a.total_marks > 0
                THEN (aa.score / a.total_marks) * 100
              END
            ), 2
          ), 0
        ) AS average_percentage

      FROM users u

      INNER JOIN enrollments e
        ON e.student_id = u.user_id

      INNER JOIN courses c
        ON c.course_id = e.course_id

      LEFT JOIN assessments a
        ON a.course_id = c.course_id
        AND a.status = 'published'

      LEFT JOIN assessment_attempts aa
        ON aa.student_id = u.user_id
        AND aa.assessment_id = a.assessment_id
        AND aa.status = 'submitted'

      WHERE
        u.role = 'student'
        AND c.instructor_id = ?

      GROUP BY
        u.user_id,
        u.full_name,
        u.email,
        u.created_at

      ORDER BY u.full_name`,
      [req.user.userId]
    );

    return res.status(200).json({
      message: "Students fetched successfully.",
      students
    });

  } catch (error) {
    console.error("Fetch students error:", error);

    return res.status(500).json({
      message: "Unable to fetch students."
    });
  }
});


// ==========================================
// POST: Add a student and enroll in courses
// ==========================================

router.post("/students", verifyToken, async (req, res) => {
  let connection;

  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({
        message: "Access denied. Instructors only."
      });
    }

    const { full_name, email, password, course_ids } = req.body;

    if (
      !full_name ||
      !email ||
      !password ||
      !Array.isArray(course_ids) ||
      course_ids.length === 0
    ) {
      return res.status(400).json({
        message: "Please provide student details and select at least one course."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const uniqueCourseIds = [...new Set(course_ids.map(Number))];

    if (
      uniqueCourseIds.some(
        id => !Number.isInteger(id) || id <= 0
      )
    ) {
      return res.status(400).json({
        message: "Invalid course selection."
      });
    }

    const [existingUser] = await db.execute(
      "SELECT user_id FROM users WHERE email = ?",
      [normalizedEmail]
    );

    if (existingUser.length > 0) {
      return res.status(409).json({
        message: "This email is already registered."
      });
    }

    const placeholders = uniqueCourseIds.map(() => "?").join(",");

    const [courses] = await db.execute(
      `SELECT course_id FROM courses
       WHERE instructor_id = ?
       AND course_id IN (${placeholders})`,
      [req.user.userId, ...uniqueCourseIds]
    );

    if (courses.length !== uniqueCourseIds.length) {
      return res.status(400).json({
        message: "One or more selected courses are invalid."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [userResult] = await connection.execute(
      `INSERT INTO users
       (full_name, email, password_hash, role)
       VALUES (?, ?, ?, 'student')`,
      [full_name.trim(), normalizedEmail, hashedPassword]
    );

    const studentId = userResult.insertId;

    for (const courseId of uniqueCourseIds) {
      await connection.execute(
        `INSERT INTO enrollments (student_id, course_id)
         VALUES (?, ?)`,
        [studentId, courseId]
      );
    }

    await connection.commit();

    return res.status(201).json({
      message: "Student added and enrolled successfully!",
      student: {
        user_id: studentId,
        full_name: full_name.trim(),
        email: normalizedEmail,
        course_ids: uniqueCourseIds
      }
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "This email is already registered."
      });
    }

    console.error("Add student error:", error);

    return res.status(500).json({
      message: "Unable to add student. Please try again."
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
});


module.exports = router;
