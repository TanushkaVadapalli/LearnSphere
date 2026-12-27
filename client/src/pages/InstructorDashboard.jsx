
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  GraduationCap,
  BookOpen,
  FileText,
  Users,
  Brain,
  BarChart3,
  Plus,
  LogOut,
  X,
  Upload,
  Sparkles,
  Check,
  UserCheck,
  UserX,
  Clock,
  Trash2,
  AlertTriangle
} from "lucide-react";

import "./InstructorDashboard.css";
import PendingQuestions from "./PendingQuestions";
import StudentsPage from "./Studentspage";

function InstructorDashboard() {
  const [showStudentsPage, setShowStudentsPage] = useState(false);
  const [showEnrollmentRequests, setShowEnrollmentRequests] = useState(false);

  const navigate = useNavigate();

  const user = JSON.parse(sessionStorage.getItem("user") || "null");
  const token = sessionStorage.getItem("token");

  const [courses, setCourses] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [courseError, setCourseError] = useState("");

  const [showPendingQuestions, setShowPendingQuestions] = useState(false);

  // Enrollment Requests
  const [enrollmentRequests, setEnrollmentRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestMessage, setRequestMessage] = useState("");
  const [processingRequestId, setProcessingRequestId] = useState(null);

  // Create Course
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [courseName, setCourseName] = useState("");
  const [description, setDescription] = useState("");
  const [creatingCourse, setCreatingCourse] = useState(false);
  const [formMessage, setFormMessage] = useState("");

  // Delete Course
  const [showDeleteCourseModal, setShowDeleteCourseModal] = useState(false);
  const [selectedDeleteCourse, setSelectedDeleteCourse] = useState("");
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [deletingCourse, setDeletingCourse] = useState(false);
  const [deleteCourseMessage, setDeleteCourseMessage] = useState("");

  // Learning Materials
  const [showMaterialsModal, setShowMaterialsModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [materialTitle, setMaterialTitle] = useState("");
  const [materialDescription, setMaterialDescription] = useState("");
  const [materialFile, setMaterialFile] = useState(null);
  const [uploadingMaterial, setUploadingMaterial] = useState(false);
  const [materialMessage, setMaterialMessage] = useState("");

  // Create Assessment
  const [showAssessmentModal, setShowAssessmentModal] = useState(false);
  const [assessmentCourse, setAssessmentCourse] = useState("");
  const [assessmentTitle, setAssessmentTitle] = useState("");
  const [assessmentDuration, setAssessmentDuration] = useState("30");
  const [assessmentTotalMarks, setAssessmentTotalMarks] = useState("40");
  const [assessmentPassingMarks, setAssessmentPassingMarks] = useState("20");
  const [creatingAssessment, setCreatingAssessment] = useState(false);
  const [assessmentMessage, setAssessmentMessage] = useState("");

  // Manual Questions
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [questionAssessment, setQuestionAssessment] = useState("");
  const [questionTopic, setQuestionTopic] = useState("");
  const [questionDifficulty, setQuestionDifficulty] = useState("easy");
  const [questionText, setQuestionText] = useState("");
  const [optionA, setOptionA] = useState("");
  const [optionB, setOptionB] = useState("");
  const [optionC, setOptionC] = useState("");
  const [optionD, setOptionD] = useState("");
  const [correctOption, setCorrectOption] = useState("A");
  const [questionExplanation, setQuestionExplanation] = useState("");
  const [addingQuestion, setAddingQuestion] = useState(false);
  const [questionMessage, setQuestionMessage] = useState("");

  // AI Question Generator
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiAssessment, setAiAssessment] = useState("");
  const [aiTopic, setAiTopic] = useState("");
  const [aiDifficulty, setAiDifficulty] = useState("easy");
  const [aiQuestionCount, setAiQuestionCount] = useState("3");
  const [generatingAI, setGeneratingAI] = useState(false);
  const [aiMessage, setAiMessage] = useState("");

  // Fetch Courses
  const fetchCourses = async () => {
    try {
      const response = await fetch(
        "https://learnsphere-production-a7d021e0.up.railway.app/api/instructor/courses",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch courses.");
      }

      setCourses(data.courses || []);
      setCourseError("");
    } catch (error) {
      setCourseError(error.message);
    } finally {
      setLoadingCourses(false);
    }
  };

  // Fetch Assessments
  const fetchAssessments = async () => {
    try {
      const response = await fetch(
        "https://learnsphere-production-a7d021e0.up.railway.app/api/instructor/assessments",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch assessments.");
      }

      setAssessments(Array.isArray(data) ? data : data.assessments || []);
    } catch (error) {
      console.error("Assessment loading error:", error.message);
    }
  };

  // Fetch Enrollment Requests
  const fetchEnrollmentRequests = async () => {
    try {
      setLoadingRequests(true);
      setRequestMessage("");

      const response = await fetch(
        "https://learnsphere-production-a7d021e0.up.railway.app/api/instructor/enrollment-requests",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to fetch enrollment requests."
        );
      }

      setEnrollmentRequests(
        Array.isArray(data)
          ? data
          : data.requests || data.enrollmentRequests || []
      );
    } catch (error) {
      setRequestMessage(error.message);
    } finally {
      setLoadingRequests(false);
    }
  };

  // Approve or Reject Enrollment Request
  const handleEnrollmentRequest = async (requestId, action) => {
    const actionText = action === "approve" ? "approved" : "rejected";

    try {
      setProcessingRequestId(requestId);
      setRequestMessage("");

      const response = await fetch(
        `https://learnsphere-production-a7d021e0.up.railway.app/api/instructor/enrollment-requests/${requestId}/${action}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || `Unable to ${action} enrollment request.`
        );
      }

      setRequestMessage(
        `Enrollment request ${actionText} successfully!`
      );

      await fetchEnrollmentRequests();
      await fetchCourses();
    } catch (error) {
      setRequestMessage(error.message);
    } finally {
      setProcessingRequestId(null);
    }
  };

  // Publish Assessment
  const handlePublishAssessment = async (assessmentId) => {
    try {
      const response = await fetch(
        `https://learnsphere-production-a7d021e0.up.railway.app/api/instructor/assessments/${assessmentId}/publish`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to publish assessment.");
      }

      alert("Assessment published successfully!");

      await fetchAssessments();
      await fetchCourses();
    } catch (error) {
      alert(error.message);
    }
  };

  // Check Login and Load Dashboard
  useEffect(() => {
    if (!user || user.role !== "instructor" || !token) {
      navigate("/", { replace: true });
      return;
    }

    fetchCourses();
    fetchAssessments();
    fetchEnrollmentRequests();
  }, [user?.user_id, user?.role, token, navigate]);

  // Create Course
  const handleCreateCourse = async (event) => {
    event.preventDefault();

    if (!courseName.trim()) {
      setFormMessage("Please enter a course name.");
      return;
    }

    try {
      setCreatingCourse(true);
      setFormMessage("");

      const response = await fetch(
        "https://learnsphere-production-a7d021e0.up.railway.app/api/instructor/courses",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            course_name: courseName,
            description: description
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to create course.");
      }

      setCourseName("");
      setDescription("");
      setShowCourseForm(false);
      setFormMessage("");

      await fetchCourses();
    } catch (error) {
      setFormMessage(error.message);
    } finally {
      setCreatingCourse(false);
    }
  };

  // Open Delete Course Popup
  const openDeleteCourseModal = () => {
    setSelectedDeleteCourse("");
    setDeleteCourseMessage("");
    setShowDeleteConfirmation(false);
    setShowDeleteCourseModal(true);
  };

  // Continue to Delete Confirmation
  const handleContinueDelete = () => {
    if (!selectedDeleteCourse) {
      setDeleteCourseMessage("Please select a course to delete.");
      return;
    }

    setDeleteCourseMessage("");
    setShowDeleteCourseModal(false);
    setShowDeleteConfirmation(true);
  };

  // Delete Selected Course
  const handleDeleteCourse = async () => {
    if (!selectedDeleteCourse) {
      return;
    }

    try {
      setDeletingCourse(true);
      setDeleteCourseMessage("");

      const response = await fetch(
        `https://learnsphere-production-a7d021e0.up.railway.app/api/instructor/courses/${selectedDeleteCourse}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete course.");
      }

      const deletedCourseId = Number(selectedDeleteCourse);

      setCourses((previousCourses) =>
        previousCourses.filter(
          (course) => Number(course.course_id) !== deletedCourseId
        )
      );

      setAssessments((previousAssessments) =>
        previousAssessments.filter(
          (assessment) =>
            Number(assessment.course_id) !== deletedCourseId
        )
      );

      setEnrollmentRequests((previousRequests) =>
        previousRequests.filter(
          (request) => Number(request.course_id) !== deletedCourseId
        )
      );

      setSelectedDeleteCourse("");
      setShowDeleteConfirmation(false);
      setDeleteCourseMessage(data.message || "Course deleted successfully!");

      await fetchCourses();
      await fetchAssessments();
      await fetchEnrollmentRequests();

    } catch (error) {
      setDeleteCourseMessage(error.message);
    } finally {
      setDeletingCourse(false);
    }
  };

  // Open Manage Materials Popup
  const openMaterialsModal = (course) => {
    setSelectedCourse(course);
    setMaterialTitle("");
    setMaterialDescription("");
    setMaterialFile(null);
    setMaterialMessage("");
    setShowMaterialsModal(true);
  };

  // Upload Learning Material
  const handleMaterialUpload = async (event) => {
    event.preventDefault();

    if (!materialFile) {
      setMaterialMessage("Please select a PDF file.");
      return;
    }

    try {
      setUploadingMaterial(true);
      setMaterialMessage("");

      const formData = new FormData();
      formData.append("title", materialTitle);
      formData.append("description", materialDescription);
      formData.append("file", materialFile);

      const response = await fetch(
        `https://learnsphere-production-a7d021e0.up.railway.app/api/instructor/courses/${selectedCourse.course_id}/materials`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formData
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to upload material.");
      }

      setMaterialMessage("Learning material uploaded successfully!");
      setMaterialTitle("");
      setMaterialDescription("");
      setMaterialFile(null);
      event.target.reset();
    } catch (error) {
      setMaterialMessage(error.message);
    } finally {
      setUploadingMaterial(false);
    }
  };

  // Open Create Assessment Popup
  const openAssessmentModal = () => {
    setAssessmentCourse("");
    setAssessmentTitle("");
    setAssessmentDuration("30");
    setAssessmentTotalMarks("40");
    setAssessmentPassingMarks("20");
    setAssessmentMessage("");
    setShowAssessmentModal(true);
  };

  // Create Assessment
  const handleCreateAssessment = async (event) => {
    event.preventDefault();

    const duration = Number(assessmentDuration);
    const totalMarks = Number(assessmentTotalMarks);
    const passingMarks = Number(assessmentPassingMarks);

    if (!assessmentCourse) {
      setAssessmentMessage("Please select a course.");
      return;
    }

    if (!assessmentTitle.trim()) {
      setAssessmentMessage("Please enter an assessment title.");
      return;
    }

    if (
      !Number.isInteger(duration) ||
      duration <= 0 ||
      !Number.isFinite(totalMarks) ||
      totalMarks <= 0 ||
      !Number.isFinite(passingMarks) ||
      passingMarks < 0 ||
      passingMarks > totalMarks
    ) {
      setAssessmentMessage(
        "Enter valid duration and marks. Passing marks cannot exceed total marks."
      );
      return;
    }

    try {
      setCreatingAssessment(true);
      setAssessmentMessage("");

      const response = await fetch(
        "https://learnsphere-production-a7d021e0.up.railway.app/api/instructor/assessments",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            course_id: Number(assessmentCourse),
            title: assessmentTitle.trim(),
            duration_minutes: duration,
            passing_marks: passingMarks,
            total_marks: totalMarks
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to create assessment.");
      }

      setAssessmentMessage(
        "Assessment created successfully! Status: Draft."
      );

      await fetchCourses();
      await fetchAssessments();

      setTimeout(() => {
        setShowAssessmentModal(false);
        setAssessmentMessage("");
      }, 1200);
    } catch (error) {
      setAssessmentMessage(error.message);
    } finally {
      setCreatingAssessment(false);
    }
  };

  // Open Manual Questions Popup
  const openQuestionModal = async () => {
    setQuestionAssessment("");
    setQuestionTopic("");
    setQuestionDifficulty("easy");
    setQuestionText("");
    setOptionA("");
    setOptionB("");
    setOptionC("");
    setOptionD("");
    setCorrectOption("A");
    setQuestionExplanation("");
    setQuestionMessage("");

    await fetchAssessments();
    setShowQuestionModal(true);
  };

  // Add Manual MCQ Question
  const handleAddQuestion = async (event) => {
    event.preventDefault();

    if (!questionAssessment) {
      setQuestionMessage("Please select an assessment.");
      return;
    }

    try {
      setAddingQuestion(true);
      setQuestionMessage("");

      const response = await fetch(
        `https://learnsphere-production-a7d021e0.up.railway.app/api/instructor/assessments/${questionAssessment}/questions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            topic: questionTopic.trim(),
            difficulty: questionDifficulty,
            question_text: questionText.trim(),
            option_a: optionA.trim(),
            option_b: optionB.trim(),
            option_c: optionC.trim(),
            option_d: optionD.trim(),
            correct_option: correctOption,
            explanation: questionExplanation.trim()
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to add question.");
      }

      setQuestionMessage(
        "Question added successfully! Pending Approval."
      );

      setQuestionTopic("");
      setQuestionDifficulty("easy");
      setQuestionText("");
      setOptionA("");
      setOptionB("");
      setOptionC("");
      setOptionD("");
      setCorrectOption("A");
      setQuestionExplanation("");
    } catch (error) {
      setQuestionMessage(error.message);
    } finally {
      setAddingQuestion(false);
    }
  };

  // Open AI Question Generator Popup
  const openAIModal = async () => {
    setAiAssessment("");
    setAiTopic("");
    setAiDifficulty("easy");
    setAiQuestionCount("3");
    setAiMessage("");

    await fetchAssessments();
    setShowAIModal(true);
  };

  // Generate Questions Using Gemini AI
  const handleGenerateAIQuestions = async (event) => {
    event.preventDefault();

    if (!aiAssessment) {
      setAiMessage("Please select an assessment.");
      return;
    }

    if (!aiTopic.trim()) {
      setAiMessage("Please enter a topic.");
      return;
    }

    try {
      setGeneratingAI(true);
      setAiMessage("");

      const response = await fetch(
        "https://learnsphere-production-a7d021e0.up.railway.app/api/instructor/ai-questions/generate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            assessment_id: Number(aiAssessment),
            topic: aiTopic.trim(),
            difficulty: aiDifficulty,
            number_of_questions: Number(aiQuestionCount)
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "AI generation failed.");
      }

      setAiMessage(
        `${data.count} AI questions generated successfully! All are Pending Approval.`
      );
    } catch (error) {
      setAiMessage(error.message);
    } finally {
      setGeneratingAI(false);
    }
  };

  // Dashboard Statistics
  const totalCourses = courses.length;

  const totalStudents = courses.reduce(
    (total, course) => total + Number(course.total_students || 0),
    0
  );

  const totalAssessments = courses.reduce(
    (total, course) => total + Number(course.total_assessments || 0),
    0
  );

  const pendingRequestsCount = enrollmentRequests.filter(
    (request) => request.status === "pending"
  ).length;

  const courseBeingDeleted = courses.find(
    (course) =>
      Number(course.course_id) === Number(selectedDeleteCourse)
  );

  // Logout
  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/");
  };

  return (
    <div className="instructor-dashboard">

      <aside className="instructor-sidebar">
        <h2><GraduationCap /> LearnSphere</h2>

        <nav>
          <a
            className={
              !showStudentsPage && !showEnrollmentRequests ? "active" : ""
            }
            onClick={() => {
              setShowStudentsPage(false);
              setShowEnrollmentRequests(false);
            }}
          >
            <BarChart3 /> Dashboard
          </a>

          <a
            onClick={() => {
              setShowStudentsPage(false);
              setShowEnrollmentRequests(false);
            }}
          >
            <BookOpen /> My Courses
          </a>

          <a
            onClick={() => {
              setShowStudentsPage(false);
              setShowEnrollmentRequests(false);
            }}
          >
            <FileText /> Assessments
          </a>

          <a
            className={showEnrollmentRequests ? "active" : ""}
            onClick={() => {
              setShowStudentsPage(false);
              setShowEnrollmentRequests(true);
              fetchEnrollmentRequests();
            }}
          >
            <Clock /> Enrollment Requests
            {pendingRequestsCount > 0 && (
              <span className="enrollment-request-count">
                {pendingRequestsCount}
              </span>
            )}
          </a>

          <a onClick={openAIModal}>
            <Brain /> AI Question Generator
          </a>

          <a onClick={() => setShowPendingQuestions(true)}>
            <FileText /> Review AI Questions
          </a>

          <a
            className={showStudentsPage ? "active" : ""}
            onClick={() => {
              setShowStudentsPage(true);
              setShowEnrollmentRequests(false);
            }}
          >
            <Users /> Students
          </a>
        </nav>

        <button onClick={handleLogout}>
          <LogOut /> Logout
        </button>
      </aside>

      <main className="instructor-main">

        {showStudentsPage ? (
          <StudentsPage
            onBack={() => setShowStudentsPage(false)}
          />
        ) : showEnrollmentRequests ? (

          <>
            <header className="instructor-header">
              <div>
                <h1>Enrollment Requests</h1>
                <p>Review and manage student course enrollment requests.</p>
              </div>

              <div className="instructor-profile">
                <GraduationCap size={22} />
                <span>{user?.full_name || "Instructor"}</span>
              </div>
            </header>

            <section className="instructor-welcome">
              <h2>Student Enrollment Requests</h2>
              <p>
                Approve students to give them access to your courses,
                or reject requests that you cannot accept.
              </p>
            </section>

            <section className="instructor-section">

              <div className="section-heading">
                <h2>
                  Pending Requests ({pendingRequestsCount})
                </h2>

                <button
                  className="add-course-btn"
                  onClick={fetchEnrollmentRequests}
                  disabled={loadingRequests}
                >
                  {loadingRequests ? "Refreshing..." : "Refresh Requests"}
                </button>
              </div>

              {requestMessage && (
                <p className="course-form-message">
                  {requestMessage}
                </p>
              )}

              {loadingRequests ? (
                <p>Loading enrollment requests...</p>
              ) : enrollmentRequests.length === 0 ? (

                <div className="instructor-course-card">
                  <div>
                    <h3>No Enrollment Requests</h3>
                    <p>
                      There are currently no pending enrollment requests
                      for your courses.
                    </p>
                  </div>
                </div>

              ) : (

                <div className="instructor-course-list">

                  {enrollmentRequests.map((request) => (

                    <div
                      className="instructor-course-card"
                      key={request.request_id}
                    >

                      <div>
                        <h3>{request.student_name}</h3>

                        <p>
                          Email: {request.student_email}
                        </p>

                        <p>
                          <BookOpen size={16} />
                          Course: {request.course_name}
                        </p>

                        <p>
                          <Clock size={16} />
                          Requested:{" "}
                          {request.requested_at
                            ? new Date(
                                request.requested_at
                              ).toLocaleString()
                            : "Date unavailable"}
                        </p>

                        <p>
                          Status:{" "}
                          <strong>
                            {request.status || "Pending"}
                          </strong>
                        </p>
                      </div>

                      <div className="course-card-actions">

                        {request.status === "pending" ? (

                          <>
                            <button
                              className="manage-materials-btn"
                              disabled={
                                processingRequestId === request.request_id
                              }
                              onClick={() =>
                                handleEnrollmentRequest(
                                  request.request_id,
                                  "approve"
                                )
                              }
                            >
                              <UserCheck size={16} />
                              {processingRequestId === request.request_id
                                ? "Processing..."
                                : "Approve"}
                            </button>

                            <button
                              className="course-cancel-btn"
                              disabled={
                                processingRequestId === request.request_id
                              }
                              onClick={() =>
                                handleEnrollmentRequest(
                                  request.request_id,
                                  "reject"
                                )
                              }
                            >
                              <UserX size={16} />
                              Reject
                            </button>
                          </>

                        ) : (

                          <span>{request.status}</span>

                        )}

                      </div>

                    </div>

                  ))}

                </div>

              )}

            </section>
          </>

        ) : (

          <>

            <header className="instructor-header">
              <div>
                <h1>Instructor Dashboard</h1>
                <p>Manage your courses and track student performance.</p>
              </div>

              <div className="instructor-profile">
                <GraduationCap size={22} />
                <span>{user?.full_name || "Instructor"}</span>
              </div>
            </header>

            <section className="instructor-welcome">
              <h2>Welcome, {user?.full_name || "Instructor"}! 👋</h2>
              <p>
                Create engaging learning experiences and help students
                achieve their academic goals.
              </p>
            </section>

            <section className="instructor-stats">

              <div className="instructor-stat-card">
                <BookOpen />
                <p>Total Courses</p>
                <h2>{totalCourses}</h2>
              </div>

              <div className="instructor-stat-card">
                <Users />
                <p>Student Enrollments</p>
                <h2>{totalStudents}</h2>
              </div>

              <div className="instructor-stat-card">
                <FileText />
                <p>Total Assessments</p>
                <h2>{totalAssessments}</h2>
              </div>

            </section>

            {/* My Courses */}
            <section className="instructor-section">

              <div className="section-heading">
                <h2>My Courses</h2>

                <button
                  className="course-cancel-btn"
                  onClick={openDeleteCourseModal}
                  disabled={courses.length === 0}
                >
                  <Trash2 size={18} /> Delete Course
                </button>
              </div>

              {loadingCourses ? (
                <p>Loading your courses...</p>
              ) : courseError ? (
                <p>{courseError}</p>
              ) : courses.length === 0 ? (
                <p>No courses have been assigned to you yet.</p>
              ) : (
                <div className="instructor-course-list">

                  {courses.map((course) => (
                    <div
                      className="instructor-course-card"
                      key={course.course_id}
                    >
                      <div>
                        <h3>{course.course_name}</h3>
                        <p>{course.description}</p>

                        <p>
                          <Users size={16} />
                          {course.total_students} Students
                        </p>

                        <p>
                          <FileText size={16} />
                          {course.total_assessments} Assessments
                        </p>
                      </div>

                      <div className="course-card-actions">
                        <span>Assigned</span>

                        <button
                          className="manage-materials-btn"
                          onClick={() => openMaterialsModal(course)}
                        >
                          <Upload size={16} />
                          Manage Materials
                        </button>
                      </div>
                    </div>
                  ))}

                </div>
              )}

            </section>

            {/* Quick Actions */}
            <section className="instructor-quick-actions">
              <h2>Quick Actions</h2>

              <div className="quick-action-grid">

                <button onClick={() => setShowCourseForm(true)}>
                  <Plus />
                  <span>Create Course</span>
                </button>

                <button onClick={openAssessmentModal}>
                  <FileText />
                  <span>Create Assessment</span>
                </button>

                <button onClick={openQuestionModal}>
                  <Brain />
                  <span>Add Manual Questions</span>
                </button>

                <button onClick={openAIModal}>
                  <Sparkles />
                  <span>Generate AI Questions</span>
                </button>

                <button onClick={() => setShowPendingQuestions(true)}>
                  <Check />
                  <span>Review Pending Questions</span>
                </button>

                <button
                  onClick={() => {
                    setShowEnrollmentRequests(true);
                    setShowStudentsPage(false);
                    fetchEnrollmentRequests();
                  }}
                >
                  <Users />
                  <span>Enrollment Requests</span>
                </button>

                <button
                  onClick={() => {
                    setShowStudentsPage(true);
                    setShowEnrollmentRequests(false);
                  }}
                >
                  <BarChart3 />
                  <span>View Performance</span>
                </button>

              </div>
            </section>

            {/* Assessment Management */}
            <section className="instructor-section">

              <div className="section-heading">
                <h2>Assessment Management</h2>
              </div>

              {assessments.length === 0 ? (
                <p>No assessments have been created yet.</p>
              ) : (

                <div className="instructor-course-list">

                  {assessments.map((assessment) => (

                    <div
                      className="instructor-course-card"
                      key={assessment.assessment_id}
                    >

                      <div>
                        <h3>{assessment.title}</h3>

                        <p>
                          Course: {assessment.course_name || "Course"}
                        </p>

                        <p>
                          Duration: {assessment.duration_minutes} Minutes
                        </p>

                        <p>
                          Total Marks: {assessment.total_marks}
                        </p>

                        <p>
                          Passing Marks: {assessment.passing_marks}
                        </p>
                      </div>

                      <div className="course-card-actions">

                        <span>
                          Status: {assessment.status}
                        </span>

                        {String(assessment.status).toLowerCase() === "draft" && (
                          <button
                            className="manage-materials-btn"
                            onClick={() =>
                              handlePublishAssessment(assessment.assessment_id)
                            }
                          >
                            Publish Assessment
                          </button>
                        )}

                        {String(assessment.status).toLowerCase() === "published" && (
                          <span>Published</span>
                        )}

                      </div>

                    </div>

                  ))}

                </div>

              )}

            </section>

          </>
        )}

      </main>

      {/* Create Course Popup */}
      {showCourseForm && (
        <div className="course-modal-overlay">
          <div className="course-modal">

            <div className="course-modal-header">
              <h2>Create New Course</h2>

              <button
                type="button"
                className="course-modal-close"
                onClick={() => setShowCourseForm(false)}
              >
                <X />
              </button>
            </div>

            <form onSubmit={handleCreateCourse}>

              <label>Course Name</label>
              <input
                type="text"
                placeholder="Enter course name"
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                required
              />

              <label>Course Description</label>
              <textarea
                placeholder="Enter course description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows="4"
              />

              {formMessage && (
                <p className="course-form-message">{formMessage}</p>
              )}

              <div className="course-modal-actions">
                <button
                  type="button"
                  className="course-cancel-btn"
                  onClick={() => setShowCourseForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="course-submit-btn"
                  disabled={creatingCourse}
                >
                  {creatingCourse ? "Creating..." : "Create Course"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Delete Course Selection Popup */}
      {showDeleteCourseModal && (
        <div className="course-modal-overlay">

          <div className="course-modal">

            <div className="course-modal-header">
              <div>
                <h2>Delete Course</h2>
                <p className="materials-course-name">
                  Select the course you want to delete.
                </p>
              </div>

              <button
                type="button"
                className="course-modal-close"
                onClick={() => setShowDeleteCourseModal(false)}
              >
                <X />
              </button>
            </div>

            <label>Select Course</label>

            <select
              value={selectedDeleteCourse}
              onChange={(e) => {
                setSelectedDeleteCourse(e.target.value);
                setDeleteCourseMessage("");
              }}
            >
              <option value="">Choose a course</option>

              {courses.map((course) => (
                <option
                  key={course.course_id}
                  value={course.course_id}
                >
                  {course.course_name}
                </option>
              ))}
            </select>

            {deleteCourseMessage && (
              <p className="course-form-message">
                {deleteCourseMessage}
              </p>
            )}

            <div className="course-modal-actions">

              <button
                type="button"
                className="course-cancel-btn"
                onClick={() => setShowDeleteCourseModal(false)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="course-submit-btn"
                onClick={handleContinueDelete}
              >
                Continue
              </button>

            </div>

          </div>
        </div>
      )}

      {/* Delete Course Confirmation Popup */}
      {showDeleteConfirmation && (
        <div className="course-modal-overlay">

          <div className="course-modal">

            <div className="course-modal-header">
              <h2>
                <AlertTriangle size={22} />
                Confirm Deletion
              </h2>

              <button
                type="button"
                className="course-modal-close"
                disabled={deletingCourse}
                onClick={() => {
                  setShowDeleteConfirmation(false);
                  setDeleteCourseMessage("");
                }}
              >
                <X />
              </button>
            </div>

            <div className="delete-course-warning">

              <p>
                Are you sure you want to permanently delete
                <strong>
                  {" "}{courseBeingDeleted?.course_name}
                </strong>?
              </p>

              <p>
                This action will permanently remove:
              </p>

              <ul>
                <li>The selected course</li>
                <li>All student enrollments and enrollment requests</li>
                <li>All learning materials</li>
                <li>All assessments and questions</li>
                <li>All assessment attempts and student answers</li>
              </ul>

              <p>
                Student and instructor accounts will not be deleted.
                This action cannot be undone.
              </p>

            </div>

            {deleteCourseMessage && (
              <p className="course-form-message">
                {deleteCourseMessage}
              </p>
            )}

            <div className="course-modal-actions">

              <button
                type="button"
                className="course-cancel-btn"
                disabled={deletingCourse}
                onClick={() => {
                  setShowDeleteConfirmation(false);
                  setDeleteCourseMessage("");
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                className="course-delete-confirm-btn"
                disabled={deletingCourse || !courseBeingDeleted}
                onClick={handleDeleteCourse}
              >
                <Trash2 size={16} />
                {deletingCourse ? "Deleting..." : "Yes, Delete Course"}
              </button>

            </div>

          </div>
        </div>
      )}

      {/* Manage Materials Popup */}
      {showMaterialsModal && selectedCourse && (
        <div className="course-modal-overlay">

          <div className="course-modal materials-modal">

            <div className="course-modal-header">
              <div>
                <h2>Manage Learning Materials</h2>
                <p className="materials-course-name">
                  {selectedCourse.course_name}
                </p>
              </div>

              <button
                type="button"
                className="course-modal-close"
                onClick={() => setShowMaterialsModal(false)}
              >
                <X />
              </button>
            </div>

            <form onSubmit={handleMaterialUpload}>

              <label>Material Title</label>
              <input
                type="text"
                placeholder="Enter material title"
                value={materialTitle}
                onChange={(e) => setMaterialTitle(e.target.value)}
                required
              />

              <label>Description</label>
              <textarea
                placeholder="Enter material description"
                value={materialDescription}
                onChange={(e) => setMaterialDescription(e.target.value)}
                rows="3"
              />

              <label>Upload PDF File</label>
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={(e) =>
                  setMaterialFile(e.target.files[0] || null)
                }
                required
              />

              {materialMessage && (
                <p className="course-form-message">
                  {materialMessage}
                </p>
              )}

              <div className="course-modal-actions">

                <button
                  type="button"
                  className="course-cancel-btn"
                  onClick={() => setShowMaterialsModal(false)}
                >
                  Close
                </button>

                <button
                  type="submit"
                  className="course-submit-btn"
                  disabled={uploadingMaterial}
                >
                  {uploadingMaterial ? "Uploading..." : "Upload Material"}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

      {/* Create Assessment Popup */}
      {showAssessmentModal && (
        <div className="course-modal-overlay">

          <div className="course-modal assessment-modal">

            <div className="course-modal-header">
              <div>
                <h2>Create Assessment</h2>
                <p className="materials-course-name">
                  Configure your assessment details
                </p>
              </div>

              <button
                type="button"
                className="course-modal-close"
                onClick={() => setShowAssessmentModal(false)}
              >
                <X />
              </button>
            </div>

            <form onSubmit={handleCreateAssessment}>

              <label>Select Course</label>

              <select
                value={assessmentCourse}
                onChange={(e) => setAssessmentCourse(e.target.value)}
                required
              >
                <option value="">Choose a course</option>

                {courses.map((course) => (
                  <option
                    key={course.course_id}
                    value={course.course_id}
                  >
                    {course.course_name}
                  </option>
                ))}

              </select>

              <label>Assessment Title</label>

              <input
                type="text"
                placeholder="Example: Java Fundamentals Test"
                value={assessmentTitle}
                onChange={(e) => setAssessmentTitle(e.target.value)}
                required
              />

              <label>Duration (Minutes)</label>

              <input
                type="number"
                min="1"
                value={assessmentDuration}
                onChange={(e) => setAssessmentDuration(e.target.value)}
                required
              />

              <label>Total Marks</label>

              <input
                type="number"
                min="1"
                step="0.01"
                value={assessmentTotalMarks}
                onChange={(e) => setAssessmentTotalMarks(e.target.value)}
                required
              />

              <label>Passing Marks</label>

              <input
                type="number"
                min="0"
                step="0.01"
                value={assessmentPassingMarks}
                onChange={(e) => setAssessmentPassingMarks(e.target.value)}
                required
              />

              {assessmentMessage && (
                <p className="course-form-message">
                  {assessmentMessage}
                </p>
              )}

              <div className="course-modal-actions">

                <button
                  type="button"
                  className="course-cancel-btn"
                  onClick={() => setShowAssessmentModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="course-submit-btn"
                  disabled={creatingAssessment || courses.length === 0}
                >
                  {creatingAssessment ? "Creating..." : "Create Assessment"}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

      {/* Manual Add Questions Popup */}
      {showQuestionModal && (
        <div className="course-modal-overlay">

          <div className="course-modal question-modal">

            <div className="course-modal-header">
              <div>
                <h2>Add MCQ Question</h2>
                <p className="materials-course-name">
                  Add a question to an assessment
                </p>
              </div>

              <button
                type="button"
                className="course-modal-close"
                onClick={() => setShowQuestionModal(false)}
              >
                <X />
              </button>
            </div>

            <form onSubmit={handleAddQuestion}>

              <label>Select Assessment</label>

              <select
                value={questionAssessment}
                onChange={(e) => setQuestionAssessment(e.target.value)}
                required
              >
                <option value="">Choose an assessment</option>

                {assessments.map((assessment) => (
                  <option
                    key={assessment.assessment_id}
                    value={assessment.assessment_id}
                  >
                    {assessment.title}
                  </option>
                ))}

              </select>

              {assessments.length === 0 && (
                <p className="course-form-message">
                  No assessments found. Please create an assessment first.
                </p>
              )}

              <label>Topic</label>

              <input
                type="text"
                placeholder="Example: Java OOP"
                value={questionTopic}
                onChange={(e) => setQuestionTopic(e.target.value)}
                required
              />

              <label>Difficulty</label>

              <select
                value={questionDifficulty}
                onChange={(e) => setQuestionDifficulty(e.target.value)}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>

              <label>Question</label>

              <textarea
                placeholder="Enter your question"
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                rows="3"
                required
              />

              <label>Option A</label>
              <input
                type="text"
                placeholder="Enter option A"
                value={optionA}
                onChange={(e) => setOptionA(e.target.value)}
                required
              />

              <label>Option B</label>
              <input
                type="text"
                placeholder="Enter option B"
                value={optionB}
                onChange={(e) => setOptionB(e.target.value)}
                required
              />

              <label>Option C</label>
              <input
                type="text"
                placeholder="Enter option C"
                value={optionC}
                onChange={(e) => setOptionC(e.target.value)}
                required
              />

              <label>Option D</label>
              <input
                type="text"
                placeholder="Enter option D"
                value={optionD}
                onChange={(e) => setOptionD(e.target.value)}
                required
              />

              <label>Correct Answer</label>

              <select
                value={correctOption}
                onChange={(e) => setCorrectOption(e.target.value)}
              >
                <option value="A">Option A</option>
                <option value="B">Option B</option>
                <option value="C">Option C</option>
                <option value="D">Option D</option>
              </select>

              <label>Explanation (Optional)</label>

              <textarea
                placeholder="Explain why this answer is correct"
                value={questionExplanation}
                onChange={(e) => setQuestionExplanation(e.target.value)}
                rows="2"
              />

              {questionMessage && (
                <p className="course-form-message">
                  {questionMessage}
                </p>
              )}

              <div className="course-modal-actions">

                <button
                  type="button"
                  className="course-cancel-btn"
                  onClick={() => setShowQuestionModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="course-submit-btn"
                  disabled={addingQuestion || assessments.length === 0}
                >
                  {addingQuestion ? "Saving..." : "Save Question"}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

      {/* AI Question Generator Popup */}
      {showAIModal && (
        <div className="course-modal-overlay">

          <div className="course-modal ai-question-modal">

            <div className="course-modal-header">
              <div>
                <h2>
                  <Sparkles size={22} /> AI Question Generator
                </h2>

                <p className="materials-course-name">
                  Generate MCQs using Gemini AI
                </p>
              </div>

              <button
                type="button"
                className="course-modal-close"
                onClick={() => setShowAIModal(false)}
              >
                <X />
              </button>
            </div>

            <form onSubmit={handleGenerateAIQuestions}>

              <label>Select Assessment</label>

              <select
                value={aiAssessment}
                onChange={(e) => setAiAssessment(e.target.value)}
                required
              >
                <option value="">Choose an assessment</option>

                {assessments.map((assessment) => (
                  <option
                    key={assessment.assessment_id}
                    value={assessment.assessment_id}
                  >
                    {assessment.title}
                  </option>
                ))}

              </select>

              {assessments.length === 0 && (
                <p className="course-form-message">
                  No assessments found. Please create an assessment first.
                </p>
              )}

              <label>Enter Topic</label>

              <input
                type="text"
                placeholder="Example: Java OOP, Inheritance, Polymorphism"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                maxLength="150"
                required
              />

              <label>Difficulty Level</label>

              <select
                value={aiDifficulty}
                onChange={(e) => setAiDifficulty(e.target.value)}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>

              <label>Number of Questions</label>

              <select
                value={aiQuestionCount}
                onChange={(e) => setAiQuestionCount(e.target.value)}
              >
                <option value="3">3 Questions</option>
                <option value="5">5 Questions</option>
                <option value="10">10 Questions</option>
              </select>

              <div className="ai-info">
                <Sparkles size={17} />
                <p>
                  Gemini AI will generate MCQs based on your selected
                  topic and difficulty. Generated questions will be
                  saved as pending instructor approval.
                </p>
              </div>

              {aiMessage && (
                <p className="course-form-message">
                  {aiMessage}
                </p>
              )}

              <div className="course-modal-actions">

                <button
                  type="button"
                  className="course-cancel-btn"
                  onClick={() => setShowAIModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="course-submit-btn"
                  disabled={generatingAI || assessments.length === 0}
                >
                  {generatingAI
                    ? "Generating..."
                    : "Generate Questions"}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

      {/* Review Pending Questions Popup */}
      {showPendingQuestions && (
        <PendingQuestions
          token={token}
          onClose={() => setShowPendingQuestions(false)}
        />
      )}

    </div>
  );
}

export default InstructorDashboard;
