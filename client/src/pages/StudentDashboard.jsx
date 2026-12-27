
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./StudentDashboard.css";

function StudentDashboard() {
  const navigate = useNavigate();

  const user = JSON.parse(
    sessionStorage.getItem("user") || "null"
  );

  const token = sessionStorage.getItem("token");

  // Enrolled Courses
  const [courses, setCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [courseError, setCourseError] = useState("");

  // Available Courses and Enrollment
  const [availableCourses, setAvailableCourses] = useState([]);
  const [loadingAvailableCourses, setLoadingAvailableCourses] = useState(true);
  const [availableCourseError, setAvailableCourseError] = useState("");
  const [enrollingCourseId, setEnrollingCourseId] = useState(null);
  const [enrollmentMessage, setEnrollmentMessage] = useState("");

  // Learning materials popup
  const [showMaterials, setShowMaterials] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [materialError, setMaterialError] = useState("");

  // Assessments
  const [assessments, setAssessments] = useState([]);
  const [loadingAssessments, setLoadingAssessments] = useState(true);
  const [assessmentError, setAssessmentError] = useState("");

  // Student Performance Analytics
  const [performance, setPerformance] = useState(null);
  const [loadingPerformance, setLoadingPerformance] = useState(true);
  const [performanceError, setPerformanceError] = useState("");

  // Examination
  const [showExam, setShowExam] = useState(false);
  const [activeAssessment, setActiveAssessment] = useState(null);
  const [attemptId, setAttemptId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [startingExam, setStartingExam] = useState(false);
  const [submittingExam, setSubmittingExam] = useState(false);
  const [examError, setExamError] = useState("");
  const [examExpired, setExamExpired] = useState(false);

  // Results
  const [showResults, setShowResults] = useState(false);
  const [assessmentResult, setAssessmentResult] = useState(null);
  const [loadingResult, setLoadingResult] = useState(false);

  // Redirect if not logged in as student
  useEffect(() => {
    if (!user || user.role !== "student") {
      navigate("/", { replace: true });
    }
  }, [user?.user_id, user?.role, navigate]);

  // Fetch enrolled courses
  const fetchCourses = async () => {
    try {
      setCourseError("");

      const response = await fetch(
        "https://learnsphere-production-a7d021e0.up.railway.app/api/student/courses",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch courses.");
      }

      setCourses(data.courses || []);
    } catch (error) {
      console.error("Course fetching error:", error);
      setCourseError(error.message);
    } finally {
      setLoadingCourses(false);
    }
  };

  useEffect(() => {
    if (user && user.role === "student") {
      fetchCourses();
    } else {
      setLoadingCourses(false);
    }
  }, [user?.user_id, user?.role]);

  // Fetch available courses
  const fetchAvailableCourses = async () => {
    try {
      setAvailableCourseError("");

      const response = await fetch(
        "https://learnsphere-production-a7d021e0.up.railway.app/api/student/available-courses",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to fetch available courses."
        );
      }

      setAvailableCourses(data.courses || []);
    } catch (error) {
      console.error("Available courses error:", error);
      setAvailableCourseError(error.message);
    } finally {
      setLoadingAvailableCourses(false);
    }
  };

  useEffect(() => {
    if (user && user.role === "student") {
      fetchAvailableCourses();
    } else {
      setLoadingAvailableCourses(false);
    }
  }, [user?.user_id, user?.role]);

  // Fetch published assessments
  const fetchAssessments = async () => {
    try {
      setAssessmentError("");

      const response = await fetch(
        "https://learnsphere-production-a7d021e0.up.railway.app/api/student/assessments",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch assessments."
        );
      }

      setAssessments(data.assessments || []);
    } catch (error) {
      console.error("Assessment fetching error:", error);
      setAssessmentError(error.message);
    } finally {
      setLoadingAssessments(false);
    }
  };

  useEffect(() => {
    if (user && user.role === "student") {
      fetchAssessments();
    } else {
      setLoadingAssessments(false);
    }
  }, [user?.user_id, user?.role]);

  // Enroll in a course
  const handleEnrollCourse = async (course) => {
    setEnrollingCourseId(course.course_id);
    setEnrollmentMessage("");
    setAvailableCourseError("");

    try {
      const response = await fetch(
        `https://learnsphere-production-a7d021e0.up.railway.app/api/student/courses/${course.course_id}/enroll`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to enroll in this course.");
      }

      setEnrollmentMessage(data.message);

      // Refresh enrolled courses
      await fetchCourses();

      // Refresh available courses
      await fetchAvailableCourses();

      // Refresh assessments
      await fetchAssessments();

    } catch (error) {
      console.error("Enrollment error:", error);
      setAvailableCourseError(error.message);
    } finally {
      setEnrollingCourseId(null);
    }
  };

  // Fetch student performance analytics
  useEffect(() => {
    const fetchPerformance = async () => {
      try {
        const response = await fetch(
          "https://learnsphere-production-a7d021e0.up.railway.app/api/student/performance",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to fetch performance."
          );
        }

        setPerformance(data);
      } catch (error) {
        console.error("Performance fetching error:", error);
        setPerformanceError(error.message);
      } finally {
        setLoadingPerformance(false);
      }
    };

    if (user && user.role === "student") {
      fetchPerformance();
    } else {
      setLoadingPerformance(false);
    }
  }, [user?.user_id, user?.role]);

  // Fetch learning materials
  const handleViewMaterials = async (course) => {
    setSelectedCourse(course);
    setMaterials([]);
    setMaterialError("");
    setShowMaterials(true);
    setLoadingMaterials(true);

    try {
      const response = await fetch(
        `https://learnsphere-production-a7d021e0.up.railway.app/api/student/courses/${course.course_id}/materials`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to fetch learning materials."
        );
      }

      setMaterials(data.materials || []);
    } catch (error) {
      console.error("Materials fetching error:", error);
      setMaterialError(error.message);
    } finally {
      setLoadingMaterials(false);
    }
  };

  // Local answer storage key
  const getAnswerStorageKey = (assessmentId) => {
    return `learnsphere_answers_${user.user_id}_${assessmentId}`;
  };

  // Start or resume assessment
  const handleStartAssessment = async (assessment) => {
    setStartingExam(true);
    setExamError("");
    setExamExpired(false);
    setAssessmentResult(null);

    try {
      const response = await fetch(
        `https://learnsphere-production-a7d021e0.up.railway.app/api/student/assessments/${assessment.assessment_id}/start`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        }
      );

      const data = await response.json();

      if (response.status === 409) {
        await handleViewResult(assessment);
        return;
      }

      if (response.status === 410) {
        setExamExpired(true);
        setExamError(data.message || "Your assessment time has expired.");
        setActiveAssessment(assessment);
        setShowExam(true);
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to start assessment.");
      }

      const storageKey = getAnswerStorageKey(
        assessment.assessment_id
      );

      let savedAnswers = {};

      try {
        savedAnswers = JSON.parse(
          localStorage.getItem(storageKey) || "{}"
        );
      } catch {
        savedAnswers = {};
      }

      setActiveAssessment(data.assessment || assessment);
      setAttemptId(data.attempt_id);
      setQuestions(data.questions || []);
      setAnswers(savedAnswers);
      setCurrentQuestion(0);
      setRemainingSeconds(Number(data.remaining_seconds) || 0);
      setShowExam(true);
    } catch (error) {
      console.error("Start assessment error:", error);
      setExamError(error.message);
      alert(error.message);
    } finally {
      setStartingExam(false);
    }
  };

  // Save selected answer
  const handleAnswerSelect = (questionId, option) => {
    setAnswers((previousAnswers) => {
      const updatedAnswers = {
        ...previousAnswers,
        [questionId]: option
      };

      if (activeAssessment) {
        localStorage.setItem(
          getAnswerStorageKey(activeAssessment.assessment_id),
          JSON.stringify(updatedAnswers)
        );
      }

      return updatedAnswers;
    });
  };

  // Countdown timer
  useEffect(() => {
    if (!showExam || examExpired || remainingSeconds <= 0) {
      return;
    }

    const timer = setInterval(() => {
      setRemainingSeconds((previous) => {
        if (previous <= 1) {
          clearInterval(timer);
          setExamExpired(true);
          return 0;
        }

        return previous - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [showExam, examExpired, attemptId]);

  // Format timer
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remaining
    ).padStart(2, "0")}`;
  };

  // Submit assessment
  const handleSubmitAssessment = async () => {
    if (!window.confirm("Are you sure you want to submit your assessment?")) {
      return;
    }

    setSubmittingExam(true);
    setExamError("");

    try {
      const submittedAnswers = questions.map((question) => ({
        question_id: question.question_id,
        selected_option: answers[question.question_id] || null
      }));

      const response = await fetch(
        `https://learnsphere-production-a7d021e0.up.railway.app/api/student/assessments/${activeAssessment.assessment_id}/submit`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            attempt_id: attemptId,
            answers: submittedAnswers
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit assessment.");
      }

      localStorage.removeItem(
        getAnswerStorageKey(activeAssessment.assessment_id)
      );

      setShowExam(false);

      await fetchAssessments();
      await handleViewResult(activeAssessment);
    } catch (error) {
      console.error("Submit assessment error:", error);
      setExamError(error.message);
      alert(error.message);
    } finally {
      setSubmittingExam(false);
    }
  };

  // Fetch result
  const handleViewResult = async (assessment) => {
    setLoadingResult(true);
    setAssessmentResult(null);

    try {
      const response = await fetch(
        `https://learnsphere-production-a7d021e0.up.railway.app/api/student/assessments/${assessment.assessment_id}/result`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch results.");
      }

      setAssessmentResult(data);
      setShowResults(true);
    } catch (error) {
      console.error("Result fetching error:", error);
      alert(error.message);
    } finally {
      setLoadingResult(false);
    }
  };

  // Logout
  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/", { replace: true });
  };

  if (!user || user.role !== "student") {
    return null;
  }

  const activeQuestion = questions[currentQuestion];

  return (
    <div className="dashboard">

      {/* Sidebar */}
      <aside className="sidebar">
        <h2>LearnSphere</h2>

        <nav>
          <a href="#overview">Dashboard</a>
          <a href="#courses">My Courses</a>
          <a href="#available-courses">Explore Courses</a>
          <a href="#assessments">Assessments</a>
          <a href="#performance">My Performance</a>
          <a href="#recommendations">Recommendations</a>
        </nav>

        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      {/* Main Content */}
      <main className="dashboard-main">

        <header className="dashboard-header">
          <div>
            <h1>Student Dashboard</h1>
            <p>
              Welcome back, {user.full_name}!
              Continue your learning journey.
            </p>
          </div>

          <div className="student-profile">
            <span>👩‍🎓</span>
            <div>
              <strong>{user.full_name}</strong>
              <p>{user.email}</p>
            </div>
          </div>
        </header>

        {/* Overview Cards */}
        <section className="stats-container" id="overview">
          <div className="stat-card">
            <h3>Enrolled Courses</h3>
            <h2>{courses.length}</h2>
            <p>Active courses</p>
          </div>

          <div className="stat-card">
            <h3>Completed Tests</h3>
            <h2>
              {assessments.filter(
                (item) => Number(item.already_submitted) > 0
              ).length}
            </h2>
            <p>Assessments completed</p>
          </div>

          <div className="stat-card">
            <h3>Available Tests</h3>
            <h2>{assessments.length}</h2>
            <p>Published assessments</p>
          </div>

          <div className="stat-card">
            <h3>Pending Tests</h3>
            <h2>
              {assessments.filter(
                (item) => Number(item.already_submitted) === 0
              ).length}
            </h2>
            <p>Assessments to attempt</p>
          </div>
        </section>

        {/* My Courses */}
        <section className="dashboard-section" id="courses">
          <h2>My Courses</h2>

          {loadingCourses ? (
            <p>Loading your courses...</p>
          ) : courseError ? (
            <p style={{ color: "red" }}>{courseError}</p>
          ) : courses.length === 0 ? (
            <p>You are not enrolled in any courses yet. Explore available courses below!</p>
          ) : (
            <div className="course-container">
              {courses.map((course) => (
                <div
                  className="course-card"
                  key={course.course_id}
                >
                  <h3>{course.course_name}</h3>
                  <p>{course.description}</p>

                  <p>
                    <strong>Instructor:</strong>{" "}
                    {course.instructor_name || "Not assigned"}
                  </p>

                  <button
                    type="button"
                    onClick={() => handleViewMaterials(course)}
                    style={{
                      marginTop: "15px",
                      padding: "10px 16px",
                      background: "#14b8a6",
                      color: "white",
                      border: "none",
                      borderRadius: "8px",
                      cursor: "pointer",
                      fontWeight: "600"
                    }}
                  >
                    View Materials
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Available Courses */}
        <section
          className="dashboard-section"
          id="available-courses"
        >
          <h2>Explore Available Courses</h2>

          <p style={{ color: "#64748b", marginBottom: "20px" }}>
            Discover courses offered by instructors and enroll to start learning.
          </p>

          {enrollmentMessage && (
            <p style={{ color: "#15803d", fontWeight: "600" }}>
              ✓ {enrollmentMessage}
            </p>
          )}

          {loadingAvailableCourses ? (
            <p>Loading available courses...</p>
          ) : availableCourseError ? (
            <p style={{ color: "red" }}>{availableCourseError}</p>
          ) : availableCourses.length === 0 ? (
            <div className="recommendation-card">
              <h3>You're all caught up! 🎉</h3>
              <p>
                You have enrolled in all currently available courses.
              </p>
            </div>
          ) : (
            <div className="course-container">
              {availableCourses.map((course) => (
                <div
                  className="course-card"
                  key={course.course_id}
                >
                  <h3>{course.course_name}</h3>

                  <p>
                    {course.description || "No course description available."}
                  </p>

                  <p>
                    <strong>Instructor:</strong>{" "}
                    {course.instructor_name || "Not assigned"}
                  </p>

                  <button
                    type="button"
                    onClick={() => handleEnrollCourse(course)}
                    disabled={enrollingCourseId !== null}
                    style={{
                      marginTop: "15px",
                      padding: "10px 18px",
                      background: "#14b8a6",
                      color: "white",
                      border: "none",
                      borderRadius: "8px",
                      cursor: enrollingCourseId !== null ? "not-allowed" : "pointer",
                      fontWeight: "600",
                      opacity: enrollingCourseId !== null ? 0.6 : 1
                    }}
                  >
                    {enrollingCourseId === course.course_id
                      ? "Enrolling..."
                      : "Enroll Now"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Assessments */}
        <section className="dashboard-section" id="assessments">
          <h2>Upcoming Assessments</h2>

          {loadingAssessments ? (
            <p>Loading assessments...</p>
          ) : assessmentError ? (
            <p style={{ color: "red" }}>{assessmentError}</p>
          ) : assessments.length === 0 ? (
            <p>
              No published assessments are available for your enrolled
              courses yet.
            </p>
          ) : (
            assessments.map((assessment) => {
              const completed =
                Number(assessment.already_submitted) > 0;

              return (
                <div
                  className="assessment-card"
                  key={assessment.assessment_id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "20px",
                    flexWrap: "wrap"
                  }}
                >
                  <div>
                    <h3>{assessment.title}</h3>
                    <p>Course: {assessment.course_name}</p>
                    <p>
                      Duration: {assessment.duration_minutes} Minutes
                    </p>
                    <p>Total Marks: {assessment.total_marks}</p>
                    <p>Questions: {assessment.total_questions}</p>
                    <p>Passing Marks: {assessment.passing_marks}</p>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                      alignItems: "center"
                    }}
                  >
                    <span
                      className="pending"
                      style={{
                        color: completed ? "#15803d" : "#b45309",
                        fontWeight: "600"
                      }}
                    >
                      {completed ? "Completed" : "Upcoming"}
                    </span>

                    {completed ? (
                      <button
                        type="button"
                        onClick={() => handleViewResult(assessment)}
                        disabled={loadingResult}
                        style={{
                          padding: "10px 18px",
                          background: "#0f172a",
                          color: "white",
                          border: "none",
                          borderRadius: "8px",
                          cursor: "pointer"
                        }}
                      >
                        {loadingResult ? "Loading..." : "View Result"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleStartAssessment(assessment)}
                        disabled={
                          startingExam ||
                          Number(assessment.total_questions) === 0
                        }
                        style={{
                          padding: "10px 18px",
                          background: "#14b8a6",
                          color: "white",
                          border: "none",
                          borderRadius: "8px",
                          cursor: "pointer",
                          fontWeight: "600",
                          opacity:
                            startingExam ||
                            Number(assessment.total_questions) === 0
                              ? 0.6
                              : 1
                        }}
                      >
                        {startingExam
                          ? "Starting..."
                          : Number(assessment.total_questions) === 0
                          ? "No Questions"
                          : "Start Assessment"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </section>

        {/* Student Performance */}
        <section
          className="dashboard-section"
          id="performance"
        >
          <h2>My Performance</h2>

          {loadingPerformance ? (
            <p>Loading performance...</p>
          ) : performanceError ? (
            <p style={{ color: "red" }}>{performanceError}</p>
          ) : performance ? (
            <>
              <div className="stats-container">

                <div className="stat-card">
                  <h3>Completed Tests</h3>
                  <h2>{performance.stats.completed_assessments}</h2>
                </div>

                <div className="stat-card">
                  <h3>Average Score</h3>
                  <h2>{performance.stats.average_percentage}%</h2>
                </div>

                <div className="stat-card">
                  <h3>Highest Score</h3>
                  <h2>{performance.stats.highest_percentage}%</h2>
                </div>

                <div className="stat-card">
                  <h3>Passed Tests</h3>
                  <h2>{performance.stats.passed_assessments}</h2>
                </div>

              </div>

              <h3 style={{ marginTop: "25px" }}>
                Topic-wise Performance
              </h3>

              {performance.topic_performance.length === 0 ? (
                <p>Complete an assessment to view topic performance.</p>
              ) : (
                performance.topic_performance.map((topic, index) => (
                  <div
                    key={index}
                    className="recommendation-card"
                    style={{ marginBottom: "12px" }}
                  >
                    <h3>{topic.topic}</h3>

                    <p>
                      Correct Answers: {topic.correct_answers} /{" "}
                      {topic.total_questions}
                    </p>

                    <p>
                      Performance: {topic.percentage}%
                    </p>

                    <div
                      style={{
                        width: "100%",
                        height: "10px",
                        background: "#e2e8f0",
                        borderRadius: "10px",
                        overflow: "hidden",
                        marginTop: "10px"
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(0, Number(topic.percentage))
                          )}%`,
                          height: "100%",
                          background: "#14b8a6",
                          borderRadius: "10px"
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </>
          ) : (
            <p>No performance data available.</p>
          )}
        </section>

        {/* Personalized Recommendations */}
        <section
          className="dashboard-section"
          id="recommendations"
        >
          <h2>Learning Recommendations</h2>

          {loadingPerformance ? (
            <p>Loading recommendations...</p>
          ) : performanceError ? (
            <p style={{ color: "red" }}>{performanceError}</p>
          ) : !performance ||
            performance.recommendations.length === 0 ? (
            <div className="recommendation-card">
              <h3>Keep Learning! 🎉</h3>
              <p>
                Complete assessments to receive personalized
                learning recommendations.
              </p>
            </div>
          ) : (
            performance.recommendations.map((item, index) => (
              <div
                className="recommendation-card"
                key={index}
                style={{ marginBottom: "12px" }}
              >
                <h3>Improve Your {item.topic} Skills</h3>
                <p>{item.message}</p>
              </div>
            ))
          )}
        </section>

      </main>

      {/* Learning Materials Popup */}
      {showMaterials && (
        <div
          onClick={() => setShowMaterials(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: "20px"
          }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              background: "white",
              width: "100%",
              maxWidth: "520px",
              maxHeight: "80vh",
              overflowY: "auto",
              padding: "28px",
              borderRadius: "14px",
              boxShadow: "0 15px 40px rgba(0,0,0,0.2)"
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px"
              }}
            >
              <div>
                <h2 style={{ margin: 0 }}>Learning Materials</h2>
                <p
                  style={{
                    color: "#64748b",
                    marginTop: "6px"
                  }}
                >
                  {selectedCourse?.course_name}
                </p>
              </div>

              <button
                onClick={() => setShowMaterials(false)}
                style={{
                  border: "none",
                  background: "#f1f5f9",
                  borderRadius: "8px",
                  padding: "8px 12px",
                  cursor: "pointer",
                  fontSize: "18px"
                }}
              >
                ✕
              </button>
            </div>

            {loadingMaterials ? (
              <p>Loading learning materials...</p>
            ) : materialError ? (
              <p style={{ color: "red" }}>{materialError}</p>
            ) : materials.length === 0 ? (
              <p style={{ color: "#64748b" }}>
                No learning materials have been uploaded for this
                course yet.
              </p>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px"
                }}
              >
                {materials.map((material) => (
                  <div
                    key={material.material_id}
                    style={{
                      border: "1px solid #e2e8f0",
                      padding: "16px",
                      borderRadius: "10px"
                    }}
                  >
                    <h3
                      style={{
                        margin: "0 0 8px",
                        color: "#0f172a"
                      }}
                    >
                      📄 {material.title}
                    </h3>

                    <p
                      style={{
                        color: "#64748b",
                        fontSize: "14px",
                        marginBottom: "14px"
                      }}
                    >
                      {material.description ||
                        "No description available."}
                    </p>

                    <a
                      href={`https://learnsphere-production-a7d021e0.up.railway.app${material.file_url}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: "inline-block",
                        background: "#14b8a6",
                        color: "white",
                        padding: "9px 16px",
                        borderRadius: "7px",
                        textDecoration: "none",
                        fontWeight: "600",
                        fontSize: "14px"
                      }}
                    >
                      View PDF
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Examination Popup */}
      {showExam && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1100,
            padding: "15px"
          }}
        >
          <div
            style={{
              background: "white",
              width: "100%",
              maxWidth: "700px",
              maxHeight: "90vh",
              overflowY: "auto",
              borderRadius: "16px",
              padding: "25px",
              boxShadow: "0 15px 45px rgba(0,0,0,0.25)"
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: "15px"
              }}
            >
              <div>
                <h2 style={{ margin: 0, color: "#0f172a" }}>
                  {activeAssessment?.title}
                </h2>
                <p
                  style={{
                    margin: "6px 0 0",
                    color: "#64748b"
                  }}
                >
                  Answer all questions before submitting.
                </p>
              </div>

              <div
                style={{
                  background: examExpired ? "#fee2e2" : "#ecfdf5",
                  color: examExpired ? "#b91c1c" : "#047857",
                  padding: "10px 14px",
                  borderRadius: "9px",
                  fontWeight: "700",
                  fontSize: "18px",
                  whiteSpace: "nowrap"
                }}
              >
                ⏱ {formatTime(remainingSeconds)}
              </div>
            </div>

            {examError && (
              <p style={{ color: "#dc2626", marginTop: "15px" }}>
                {examError}
              </p>
            )}

            {examExpired ? (
              <div style={{ padding: "25px 5px", textAlign: "center" }}>
                <h3 style={{ color: "#dc2626" }}>Time Expired</h3>
                <p>
                  Your assessment time has expired. The current
                  backend does not accept submissions after the
                  deadline.
                </p>
                <button
                  onClick={() => setShowExam(false)}
                  style={{
                    padding: "11px 20px",
                    background: "#0f172a",
                    color: "white",
                    border: "none",
                    borderRadius: "8px",
                    cursor: "pointer"
                  }}
                >
                  Close
                </button>
              </div>
            ) : questions.length > 0 && activeQuestion ? (
              <>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    margin: "20px 0 10px",
                    color: "#64748b",
                    fontSize: "14px"
                  }}
                >
                  <span>
                    Question {currentQuestion + 1} of {questions.length}
                  </span>
                  <span>
                    {Object.keys(answers).filter(
                      (id) => answers[id]
                    ).length}{" "}
                    answered
                  </span>
                </div>

                <div
                  style={{
                    width: "100%",
                    height: "7px",
                    background: "#e2e8f0",
                    borderRadius: "20px",
                    overflow: "hidden"
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${
                        ((currentQuestion + 1) / questions.length) * 100
                      }%`,
                      background: "#14b8a6",
                      transition: "width 0.2s"
                    }}
                  />
                </div>

                <div style={{ marginTop: "25px" }}>
                  <p
                    style={{
                      color: "#64748b",
                      fontSize: "13px"
                    }}
                  >
                    Topic: {activeQuestion.topic || "General"} |{" "}
                    Difficulty: {activeQuestion.difficulty || "Not specified"}
                  </p>

                  <h3
                    style={{
                      color: "#0f172a",
                      lineHeight: "1.6",
                      marginBottom: "20px"
                    }}
                  >
                    {activeQuestion.question_text}
                  </h3>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px"
                    }}
                  >
                    {["A", "B", "C", "D"].map((option) => {
                      const optionText =
                        activeQuestion[`option_${option.toLowerCase()}`];

                      if (!optionText) return null;

                      const selected =
                        answers[activeQuestion.question_id] === option;

                      return (
                        <button
                          type="button"
                          key={option}
                          onClick={() =>
                            handleAnswerSelect(
                              activeQuestion.question_id,
                              option
                            )
                          }
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                            textAlign: "left",
                            padding: "14px",
                            border: selected
                              ? "2px solid #14b8a6"
                              : "1px solid #cbd5e1",
                            background: selected ? "#ecfdf5" : "white",
                            borderRadius: "10px",
                            cursor: "pointer",
                            color: "#0f172a",
                            fontSize: "15px"
                          }}
                        >
                          <strong
                            style={{
                              background: selected ? "#14b8a6" : "#e2e8f0",
                              color: selected ? "white" : "#334155",
                              padding: "6px 10px",
                              borderRadius: "7px"
                            }}
                          >
                            {option}
                          </strong>
                          {optionText}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "10px",
                    marginTop: "28px",
                    flexWrap: "wrap"
                  }}
                >
                  <button
                    type="button"
                    disabled={currentQuestion === 0}
                    onClick={() =>
                      setCurrentQuestion((previous) => previous - 1)
                    }
                    style={{
                      padding: "11px 18px",
                      border: "1px solid #cbd5e1",
                      background: "white",
                      borderRadius: "8px",
                      cursor: currentQuestion === 0 ? "not-allowed" : "pointer",
                      opacity: currentQuestion === 0 ? 0.5 : 1
                    }}
                  >
                    ← Previous
                  </button>

                  {currentQuestion < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentQuestion((previous) => previous + 1)
                      }
                      style={{
                        padding: "11px 20px",
                        background: "#14b8a6",
                        color: "white",
                        border: "none",
                        borderRadius: "8px",
                        cursor: "pointer",
                        fontWeight: "600"
                      }}
                    >
                      Next →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSubmitAssessment}
                      disabled={submittingExam}
                      style={{
                        padding: "11px 20px",
                        background: "#0f172a",
                        color: "white",
                        border: "none",
                        borderRadius: "8px",
                        cursor: "pointer",
                        fontWeight: "600"
                      }}
                    >
                      {submittingExam ? "Submitting..." : "Submit Test"}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p style={{ marginTop: "20px" }}>
                No questions are available for this assessment.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Results Popup */}
      {showResults && assessmentResult && (
        <div
          onClick={() => setShowResults(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1200,
            padding: "15px"
          }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              background: "white",
              width: "100%",
              maxWidth: "650px",
              maxHeight: "85vh",
              overflowY: "auto",
              borderRadius: "16px",
              padding: "25px",
              boxShadow: "0 15px 45px rgba(0,0,0,0.25)"
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}
            >
              <h2 style={{ color: "#0f172a" }}>Assessment Results</h2>
              <button
                onClick={() => setShowResults(false)}
                style={{
                  border: "none",
                  background: "#f1f5f9",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  cursor: "pointer"
                }}
              >
                ✕
              </button>
            </div>

            <h3>{assessmentResult.result.assessment_title}</h3>

            <div
              style={{
                background: "#f8fafc",
                padding: "20px",
                borderRadius: "12px",
                textAlign: "center",
                margin: "20px 0"
              }}
            >
              <h1 style={{ color: "#0f172a", margin: "5px" }}>
                {assessmentResult.result.score} /{" "}
                {assessmentResult.result.total_marks}
              </h1>

              <h2 style={{ color: "#14b8a6" }}>
                {assessmentResult.result.percentage}%
              </h2>

              <span
                style={{
                  color:
                    assessmentResult.result.result_status === "Pass"
                      ? "#15803d"
                      : "#dc2626",
                  fontWeight: "700",
                  fontSize: "18px"
                }}
              >
                {assessmentResult.result.result_status}
              </span>
            </div>

            <p>
              <strong>Passing Marks:</strong>{" "}
              {assessmentResult.result.passing_marks}
            </p>

            <h3>Topic-wise Performance</h3>

            {assessmentResult.topic_performance.map((topic, index) => (
              <div
                key={index}
                style={{
                  border: "1px solid #e2e8f0",
                  padding: "13px",
                  borderRadius: "9px",
                  marginBottom: "10px"
                }}
              >
                <strong>{topic.topic}</strong>
                <p style={{ margin: "6px 0" }}>
                  Correct: {topic.correct_answers} /{" "}
                  {topic.total_questions}
                </p>
                <p style={{ margin: 0 }}>
                  Score: {topic.percentage}%
                </p>
                {topic.needs_improvement && (
                  <p style={{ color: "#dc2626", marginBottom: 0 }}>
                    Needs improvement
                  </p>
                )}
              </div>
            ))}

            <h3>Learning Recommendations</h3>

            {assessmentResult.recommendations.length === 0 ? (
              <p>
                Great work! You scored at least 50% in every topic.
              </p>
            ) : (
              assessmentResult.recommendations.map((item, index) => (
                <div
                  key={index}
                  style={{
                    background: "#ecfdf5",
                    padding: "12px",
                    borderRadius: "8px",
                    marginBottom: "8px"
                  }}
                >
                  <strong>{item.topic}</strong>
                  <p style={{ marginBottom: 0 }}>{item.message}</p>
                </div>
              ))
            )}

            <h3>Answer Review</h3>

            {assessmentResult.answers.map((answer, index) => (
              <div
                key={answer.question_id}
                style={{
                  border: "1px solid #e2e8f0",
                  padding: "13px",
                  borderRadius: "9px",
                  marginBottom: "10px"
                }}
              >
                <strong>
                  {index + 1}. {answer.question_text}
                </strong>

                <p>
                  Your answer: {answer.selected_option || "Not answered"}
                </p>

                <p>
                  Correct answer: {answer.correct_option}
                </p>

                <p
                  style={{
                    color: Number(answer.is_correct) === 1
                      ? "#15803d"
                      : "#dc2626",
                    fontWeight: "600"
                  }}
                >
                  {Number(answer.is_correct) === 1
                    ? "Correct"
                    : "Incorrect"}
                </p>

                {answer.explanation && (
                  <p>
                    Explanation: {answer.explanation}
                  </p>
                )}
              </div>
            ))}

            <button
              onClick={() => setShowResults(false)}
              style={{
                width: "100%",
                padding: "12px",
                marginTop: "12px",
                background: "#0f172a",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer"
              }}
            >
              Close Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentDashboard;
