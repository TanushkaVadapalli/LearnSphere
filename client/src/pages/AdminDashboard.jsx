
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  GraduationCap,
  LayoutDashboard,
  Users,
  UserRound,
  BookOpen,
  BarChart3,
  Settings,
  LogOut,
  UserPlus,
  Activity,
  ShieldCheck,
  RefreshCw,
  ArrowLeft,
  Search,
  ClipboardList,
  Target,
  TrendingUp,
  Award,
  Plus,
  X
} from "lucide-react";

import "./AdminDashboard.css";

function AdminDashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    totalStudents: 0,
    totalInstructors: 0,
    totalCourses: 0,
    activeUsers: 0
  });

  const [students, setStudents] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [courses, setCourses] = useState([]);

  const [reports, setReports] = useState({
    totalAssessments: 0,
    totalAttempts: 0,
    averageScore: 0,
    passPercentage: 0,
    totalPassed: 0,
    courseReports: []
  });

  const [loading, setLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [instructorsLoading, setInstructorsLoading] = useState(false);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [reportsLoading, setReportsLoading] = useState(false);

  const [error, setError] = useState("");
  const [studentsError, setStudentsError] = useState("");
  const [instructorsError, setInstructorsError] = useState("");
  const [coursesError, setCoursesError] = useState("");
  const [reportsError, setReportsError] = useState("");

  const [showStudents, setShowStudents] = useState(false);
  const [showInstructors, setShowInstructors] = useState(false);
  const [showCourses, setShowCourses] = useState(false);
  const [showReports, setShowReports] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const [search, setSearch] = useState("");

  // Add Instructor Modal
  const [showAddInstructor, setShowAddInstructor] = useState(false);

  const [instructorForm, setInstructorForm] = useState({
    full_name: "",
    email: "",
    password: "",
    confirmPassword: ""
  });

  const [addingInstructor, setAddingInstructor] = useState(false);
  const [addInstructorMessage, setAddInstructorMessage] = useState("");
  const [addInstructorError, setAddInstructorError] = useState("");

  // Get logged-in admin details
  const [adminUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  });

  // Fetch dashboard statistics
  const fetchStats = async () => {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in again as Admin.");
      }

      const response = await fetch(
        "https://learnsphere-production-a7d021e0.up.railway.app/api/admin/stats",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch statistics.");
      }

      setStats(data);
    } catch (err) {
      console.error("Admin statistics error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch registered students
  const fetchStudents = async () => {
    try {
      setStudentsLoading(true);
      setStudentsError("");

      const token = sessionStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in again as Admin.");
      }

      const response = await fetch(
        "https://learnsphere-production-a7d021e0.up.railway.app/api/admin/students",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch students.");
      }

      setStudents(data);
    } catch (err) {
      console.error("Fetch students error:", err);
      setStudentsError(err.message);
    } finally {
      setStudentsLoading(false);
    }
  };

  // Fetch registered instructors
  const fetchInstructors = async () => {
    try {
      setInstructorsLoading(true);
      setInstructorsError("");

      const token = sessionStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in again as Admin.");
      }

      const response = await fetch(
        "https://learnsphere-production-a7d021e0.up.railway.app/api/admin/instructors",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch instructors.");
      }

      setInstructors(data);
    } catch (err) {
      console.error("Fetch instructors error:", err);
      setInstructorsError(err.message);
    } finally {
      setInstructorsLoading(false);
    }
  };

  // Add a new instructor
  const handleAddInstructor = async (e) => {
    e.preventDefault();

    setAddInstructorMessage("");
    setAddInstructorError("");

    const { full_name, email, password, confirmPassword } = instructorForm;

    if (
      !full_name.trim() ||
      !email.trim() ||
      !password ||
      !confirmPassword
    ) {
      setAddInstructorError("Please fill in all fields.");
      return;
    }

    if (password.length < 8) {
      setAddInstructorError(
        "Password must contain at least 8 characters."
      );
      return;
    }

    if (password !== confirmPassword) {
      setAddInstructorError("Passwords do not match.");
      return;
    }

    try {
      setAddingInstructor(true);

      const token = sessionStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in again as Admin.");
      }

      const response = await fetch(
        "https://learnsphere-production-a7d021e0.up.railway.app/api/admin/instructors",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            full_name: full_name.trim(),
            email: email.trim(),
            password
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to add instructor.");
      }

      setAddInstructorMessage("Instructor added successfully!");

      setInstructorForm({
        full_name: "",
        email: "",
        password: "",
        confirmPassword: ""
      });

      await Promise.all([
        fetchInstructors(),
        fetchStats()
      ]);

      setTimeout(() => {
        setShowAddInstructor(false);
        setAddInstructorMessage("");
      }, 1200);

    } catch (err) {
      console.error("Add instructor error:", err);
      setAddInstructorError(err.message);
    } finally {
      setAddingInstructor(false);
    }
  };

  // Fetch all courses
  const fetchCourses = async () => {
    try {
      setCoursesLoading(true);
      setCoursesError("");

      const token = sessionStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in again as Admin.");
      }

      const response = await fetch(
        "https://learnsphere-production-a7d021e0.up.railway.app/api/admin/courses",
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

      setCourses(data);
    } catch (err) {
      console.error("Fetch courses error:", err);
      setCoursesError(err.message);
    } finally {
      setCoursesLoading(false);
    }
  };

  // Fetch reports and analytics
  const fetchReports = async () => {
    try {
      setReportsLoading(true);
      setReportsError("");

      const token = sessionStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in again as Admin.");
      }

      const response = await fetch(
        "https://learnsphere-production-a7d021e0.up.railway.app/api/admin/reports",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch reports.");
      }

      setReports(data);
    } catch (err) {
      console.error("Fetch reports error:", err);
      setReportsError(err.message);
    } finally {
      setReportsLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  // Open student management
  const openStudents = () => {
    setShowStudents(true);
    setShowInstructors(false);
    setShowCourses(false);
    setShowReports(false);
    setShowSettings(false);
    setSearch("");
    fetchStudents();
  };

  // Open instructor management
  const openInstructors = () => {
    setShowInstructors(true);
    setShowStudents(false);
    setShowCourses(false);
    setShowReports(false);
    setShowSettings(false);
    setSearch("");
    fetchInstructors();
  };

  // Open course management
  const openCourses = () => {
    setShowCourses(true);
    setShowStudents(false);
    setShowInstructors(false);
    setShowReports(false);
    setShowSettings(false);
    setSearch("");
    fetchCourses();
  };

  // Open reports and analytics
  const openReports = () => {
    setShowReports(true);
    setShowStudents(false);
    setShowInstructors(false);
    setShowCourses(false);
    setShowSettings(false);
    setSearch("");
    fetchReports();
  };

  // Open Settings
  const openSettings = () => {
    setShowSettings(true);
    setShowStudents(false);
    setShowInstructors(false);
    setShowCourses(false);
    setShowReports(false);
    setSearch("");
  };

  // Back to dashboard
  const backToDashboard = () => {
    setShowStudents(false);
    setShowInstructors(false);
    setShowCourses(false);
    setShowReports(false);
    setShowSettings(false);
    setSearch("");
  };

  // Logout
  const handleLogout = () => {
    sessionStorage.clear();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/", { replace: true });
  };

  // Open Add Instructor Modal
  const openAddInstructorModal = () => {
    setInstructorForm({
      full_name: "",
      email: "",
      password: "",
      confirmPassword: ""
    });

    setAddInstructorMessage("");
    setAddInstructorError("");
    setShowAddInstructor(true);
  };

  // Search students and sort by database ID
  const filteredStudents = students
    .filter((student) =>
      `${student.full_name} ${student.email} ${student.enrolled_courses || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )
    .sort((a, b) => Number(a.user_id) - Number(b.user_id));

  // Search instructors and sort by database ID
  const filteredInstructors = instructors
    .filter((instructor) =>
      `${instructor.full_name} ${instructor.email} ${instructor.assigned_courses || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )
    .sort((a, b) => Number(a.user_id) - Number(b.user_id));

  // Search courses
  const filteredCourses = courses.filter((course) =>
    `${course.course_name} ${course.description || ""} ${course.instructor_name || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const statCards = [
    {
      title: "Total Students",
      count: stats.totalStudents,
      icon: Users
    },
    {
      title: "Total Instructors",
      count: stats.totalInstructors,
      icon: UserRound
    },
    {
      title: "Total Courses",
      count: stats.totalCourses,
      icon: BookOpen
    },
    {
      title: "Active Users",
      count: stats.activeUsers,
      icon: Activity
    }
  ];

  const reportCards = [
    {
      title: "Total Assessments",
      value: reports.totalAssessments ?? 0,
      icon: ClipboardList,
      color: "#6366f1"
    },
    {
      title: "Submitted Attempts",
      value: reports.totalAttempts ?? 0,
      icon: Users,
      color: "#0d9488"
    },
    {
      title: "Average Score",
      value: `${reports.averageScore ?? 0}%`,
      icon: TrendingUp,
      color: "#2563eb"
    },
    {
      title: "Pass Percentage",
      value: `${reports.passPercentage ?? 0}%`,
      icon: Award,
      color: "#16a34a"
    }
  ];

  return (
    <div className="admin-dashboard">

      {/* Sidebar */}
      <aside className="admin-sidebar">

        <div className="admin-brand">
          <GraduationCap size={30} />
          <span>LearnSphere</span>
        </div>

        <nav className="admin-nav">

          <a
            href="#dashboard"
            className={
              !showStudents &&
              !showInstructors &&
              !showCourses &&
              !showReports &&
              !showSettings
                ? "active"
                : ""
            }
            onClick={(e) => {
              e.preventDefault();
              backToDashboard();
            }}
          >
            <LayoutDashboard size={19} />
            Dashboard
          </a>

          <a
            href="#students"
            className={showStudents ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              openStudents();
            }}
          >
            <Users size={19} />
            Manage Students
          </a>

          <a
            href="#instructors"
            className={showInstructors ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              openInstructors();
            }}
          >
            <UserRound size={19} />
            Manage Instructors
          </a>

          <a
            href="#courses"
            className={showCourses ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              openCourses();
            }}
          >
            <BookOpen size={19} />
            Manage Courses
          </a>

          <a
            href="#reports"
            className={showReports ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              openReports();
            }}
          >
            <BarChart3 size={19} />
            Reports & Analytics
          </a>

          <a
            href="#settings"
            className={showSettings ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              openSettings();
            }}
          >
            <Settings size={19} />
            Settings
          </a>

        </nav>

        <button
          type="button"
          className="admin-logout"
          onClick={handleLogout}
        >
          <LogOut size={19} />
          Logout
        </button>

      </aside>

      {/* Main Content */}
      <main className="admin-main">

        {/* Student Management */}
        {showStudents ? (

          <section className="admin-section">

            <button
              type="button"
              onClick={backToDashboard}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 16px",
                marginBottom: "20px",
                cursor: "pointer"
              }}
            >
              <ArrowLeft size={18} />
              Back to Dashboard
            </button>

            <header className="admin-header">
              <div>
                <h1>Student Management</h1>
                <p>View all registered students and their enrolled courses.</p>
              </div>

              <div className="admin-profile">
                <ShieldCheck size={23} />
                <span>Administrator</span>
              </div>
            </header>

            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "15px",
              flexWrap: "wrap",
              margin: "25px 0"
            }}>
              <h2>Total Students: {students.length}</h2>

              <div style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                border: "1px solid #ddd",
                borderRadius: "8px",
                padding: "10px 14px"
              }}>
                <Search size={18} />

                <input
                  type="text"
                  placeholder="Search students..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{
                    border: "none",
                    outline: "none",
                    minWidth: "180px"
                  }}
                />
              </div>
            </div>

            {studentsLoading && <p>Loading students...</p>}

            {studentsError && (
              <div style={{
                background: "#fee2e2",
                color: "#991b1b",
                padding: "14px",
                borderRadius: "8px"
              }}>
                {studentsError}

                <button type="button" onClick={fetchStudents}>
                  <RefreshCw size={15} /> Retry
                </button>
              </div>
            )}

            {!studentsLoading && !studentsError && (
              <div style={{
                background: "#ffffff",
                borderRadius: "12px",
                padding: "20px",
                overflowX: "auto"
              }}>
                <table style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  textAlign: "left"
                }}>
                  <thead>
                    <tr style={{ background: "#f1f5f9" }}>
                      <th style={{ padding: "14px" }}>S.No</th>
                      <th style={{ padding: "14px" }}>Student Name</th>
                      <th style={{ padding: "14px" }}>Email</th>
                      <th style={{ padding: "14px" }}>Enrolled Courses</th>
                      <th style={{ padding: "14px" }}>Registration Date</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredStudents.map((student, index) => (
                      <tr
                        key={student.user_id}
                        style={{ borderBottom: "1px solid #e2e8f0" }}
                      >
                        <td style={{ padding: "14px" }}>
                          {index + 1}
                        </td>

                        <td style={{ padding: "14px" }}>
                          {student.full_name}
                        </td>

                        <td style={{ padding: "14px" }}>
                          {student.email}
                        </td>

                        <td style={{ padding: "14px" }}>
                          {student.enrolled_courses || "Not enrolled"}
                        </td>

                        <td style={{ padding: "14px" }}>
                          {student.created_at
                            ? new Date(student.created_at).toLocaleDateString()
                            : "N/A"}
                        </td>
                      </tr>
                    ))}

                    {filteredStudents.length === 0 && (
                      <tr>
                        <td colSpan="5" style={{
                          padding: "25px",
                          textAlign: "center"
                        }}>
                          No students found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

          </section>

        ) : showInstructors ? (

          /* Instructor Management */
          <section className="admin-section">

            <button
              type="button"
              onClick={backToDashboard}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 16px",
                marginBottom: "20px",
                cursor: "pointer"
              }}
            >
              <ArrowLeft size={18} />
              Back to Dashboard
            </button>

            <header className="admin-header">
              <div>
                <h1>Instructor Management</h1>
                <p>View registered instructors and their assigned courses.</p>
              </div>

              <div className="admin-profile">
                <ShieldCheck size={23} />
                <span>Administrator</span>
              </div>
            </header>

            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "15px",
              flexWrap: "wrap",
              margin: "25px 0"
            }}>
              <div>
                <h2>Total Instructors: {instructors.length}</h2>

                <button
                  type="button"
                  onClick={openAddInstructorModal}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "11px 18px",
                    marginTop: "12px",
                    background: "#0f766e",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontWeight: "600"
                  }}
                >
                  <Plus size={18} />
                  Add Instructor
                </button>
              </div>

              <div style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                border: "1px solid #ddd",
                borderRadius: "8px",
                padding: "10px 14px"
              }}>
                <Search size={18} />

                <input
                  type="text"
                  placeholder="Search instructors..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{
                    border: "none",
                    outline: "none",
                    minWidth: "180px"
                  }}
                />
              </div>
            </div>

            {instructorsLoading && <p>Loading instructors...</p>}

            {instructorsError && (
              <div style={{
                background: "#fee2e2",
                color: "#991b1b",
                padding: "14px",
                borderRadius: "8px"
              }}>
                {instructorsError}

                <button type="button" onClick={fetchInstructors}>
                  <RefreshCw size={15} /> Retry
                </button>
              </div>
            )}

            {!instructorsLoading && !instructorsError && (
              <div style={{
                background: "#ffffff",
                borderRadius: "12px",
                padding: "20px",
                overflowX: "auto"
              }}>
                <table style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  textAlign: "left"
                }}>
                  <thead>
                    <tr style={{ background: "#f1f5f9" }}>
                      <th style={{ padding: "14px" }}>S.No</th>
                      <th style={{ padding: "14px" }}>Instructor Name</th>
                      <th style={{ padding: "14px" }}>Email</th>
                      <th style={{ padding: "14px" }}>Assigned Courses</th>
                      <th style={{ padding: "14px" }}>Registration Date</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredInstructors.map((instructor, index) => (
                      <tr
                        key={instructor.user_id}
                        style={{ borderBottom: "1px solid #e2e8f0" }}
                      >
                        <td style={{ padding: "14px" }}>
                          {index + 1}
                        </td>

                        <td style={{ padding: "14px" }}>
                          {instructor.full_name}
                        </td>

                        <td style={{ padding: "14px" }}>
                          {instructor.email}
                        </td>

                        <td style={{ padding: "14px" }}>
                          {instructor.assigned_courses || "No courses assigned"}
                        </td>

                        <td style={{ padding: "14px" }}>
                          {instructor.created_at
                            ? new Date(instructor.created_at).toLocaleDateString()
                            : "N/A"}
                        </td>
                      </tr>
                    ))}

                    {filteredInstructors.length === 0 && (
                      <tr>
                        <td colSpan="5" style={{
                          padding: "25px",
                          textAlign: "center"
                        }}>
                          No instructors found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

          </section>

        ) : showCourses ? (

          /* Course Management */
          <section className="admin-section">

            <button
              type="button"
              onClick={backToDashboard}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 16px",
                marginBottom: "20px",
                cursor: "pointer"
              }}
            >
              <ArrowLeft size={18} />
              Back to Dashboard
            </button>

            <header className="admin-header">
              <div>
                <h1>Course Management</h1>
                <p>View all available courses, instructors and student enrollments.</p>
              </div>

              <div className="admin-profile">
                <ShieldCheck size={23} />
                <span>Administrator</span>
              </div>
            </header>

            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "15px",
              flexWrap: "wrap",
              margin: "25px 0"
            }}>
              <h2>Total Courses: {courses.length}</h2>

              <div style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                border: "1px solid #ddd",
                borderRadius: "8px",
                padding: "10px 14px"
              }}>
                <Search size={18} />

                <input
                  type="text"
                  placeholder="Search courses..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{
                    border: "none",
                    outline: "none",
                    minWidth: "180px"
                  }}
                />
              </div>
            </div>

            {coursesLoading && <p>Loading courses...</p>}

            {coursesError && (
              <div style={{
                background: "#fee2e2",
                color: "#991b1b",
                padding: "14px",
                borderRadius: "8px"
              }}>
                {coursesError}

                <button type="button" onClick={fetchCourses}>
                  <RefreshCw size={15} /> Retry
                </button>
              </div>
            )}

            {!coursesLoading && !coursesError && (
              <div style={{
                background: "#ffffff",
                borderRadius: "12px",
                padding: "20px",
                overflowX: "auto"
              }}>
                <table style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  textAlign: "left"
                }}>
                  <thead>
                    <tr style={{ background: "#f1f5f9" }}>
                      <th style={{ padding: "14px" }}>ID</th>
                      <th style={{ padding: "14px" }}>Course Name</th>
                      <th style={{ padding: "14px" }}>Description</th>
                      <th style={{ padding: "14px" }}>Instructor</th>
                      <th style={{ padding: "14px" }}>Instructor Email</th>
                      <th style={{ padding: "14px" }}>Enrolled Students</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredCourses.map((course, index) => (
                      <tr
                        key={course.course_id}
                        style={{ borderBottom: "1px solid #e2e8f0" }}
                      >
                        <td style={{ padding: "14px" }}>{index + 1}</td>

                        <td style={{ padding: "14px", fontWeight: "600" }}>
                          {course.course_name}
                        </td>

                        <td style={{
                          padding: "14px",
                          minWidth: "200px"
                        }}>
                          {course.description || "No description"}
                        </td>

                        <td style={{ padding: "14px" }}>
                          {course.instructor_name || "Not assigned"}
                        </td>

                        <td style={{ padding: "14px" }}>
                          {course.instructor_email || "N/A"}
                        </td>

                        <td style={{ padding: "14px" }}>
                          {course.enrolled_students ?? 0}
                        </td>
                      </tr>
                    ))}

                    {filteredCourses.length === 0 && (
                      <tr>
                        <td colSpan="6" style={{
                          padding: "25px",
                          textAlign: "center"
                        }}>
                          No courses found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

          </section>

        ) : showReports ? (

          /* Reports and Analytics */
          <section className="admin-section">

            <button
              type="button"
              onClick={backToDashboard}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 16px",
                marginBottom: "20px",
                cursor: "pointer"
              }}
            >
              <ArrowLeft size={18} />
              Back to Dashboard
            </button>

            <header className="admin-header">
              <div>
                <h1>Reports & Analytics</h1>
                <p>
                  Monitor assessment activity and student performance
                  across LearnSphere.
                </p>
              </div>

              <div className="admin-profile">
                <ShieldCheck size={23} />
                <span>Administrator</span>
              </div>
            </header>

            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "15px",
              margin: "25px 0"
            }}>
              <div>
                <h2>Performance Overview</h2>
                <p>Live reports generated from the database.</p>
              </div>

              <button
                type="button"
                onClick={fetchReports}
                disabled={reportsLoading}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "10px 16px",
                  borderRadius: "8px",
                  border: "none",
                  cursor: "pointer"
                }}
              >
                <RefreshCw size={17} />
                Refresh Reports
              </button>
            </div>

            {reportsLoading && (
              <p>Loading reports and analytics...</p>
            )}

            {reportsError && (
              <div style={{
                background: "#fee2e2",
                color: "#991b1b",
                padding: "16px",
                borderRadius: "8px",
                marginBottom: "20px"
              }}>
                <p>{reportsError}</p>

                <button
                  type="button"
                  onClick={fetchReports}
                  style={{
                    marginTop: "10px",
                    cursor: "pointer"
                  }}
                >
                  <RefreshCw size={15} /> Try Again
                </button>
              </div>
            )}

            {!reportsLoading && !reportsError && (
              <>

                {/* Overall report cards */}
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                  gap: "20px",
                  marginBottom: "30px"
                }}>
                  {reportCards.map((item, index) => {
                    const Icon = item.icon;

                    return (
                      <div
                        key={index}
                        style={{
                          background: "#ffffff",
                          borderRadius: "12px",
                          padding: "22px",
                          boxShadow: "0 2px 10px rgba(0,0,0,0.05)"
                        }}
                      >
                        <div style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center"
                        }}>
                          <p style={{
                            color: "#64748b",
                            margin: 0
                          }}>
                            {item.title}
                          </p>

                          <Icon size={25} color={item.color} />
                        </div>

                        <h2 style={{
                          fontSize: "30px",
                          margin: "18px 0 0",
                          color: "#0f172a"
                        }}>
                          {item.value}
                        </h2>
                      </div>
                    );
                  })}
                </div>

                {/* Pass and attempt summary */}
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "20px",
                  marginBottom: "30px"
                }}>
                  <div style={{
                    background: "#ecfdf5",
                    border: "1px solid #a7f3d0",
                    borderRadius: "12px",
                    padding: "22px"
                  }}>
                    <div style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px"
                    }}>
                      <Award color="#059669" size={23} />
                      <h3 style={{ margin: 0 }}>Passed Attempts</h3>
                    </div>

                    <h2 style={{
                      fontSize: "28px",
                      color: "#047857"
                    }}>
                      {reports.totalPassed ?? 0}
                    </h2>

                    <p style={{ color: "#475569" }}>
                      Students meeting the passing marks.
                    </p>
                  </div>

                  <div style={{
                    background: "#eff6ff",
                    border: "1px solid #bfdbfe",
                    borderRadius: "12px",
                    padding: "22px"
                  }}>
                    <div style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px"
                    }}>
                      <Target color="#2563eb" size={23} />
                      <h3 style={{ margin: 0 }}>Overall Performance</h3>
                    </div>

                    <h2 style={{
                      fontSize: "28px",
                      color: "#1d4ed8"
                    }}>
                      {reports.averageScore ?? 0}%
                    </h2>

                    <p style={{ color: "#475569" }}>
                      Average percentage across submitted attempts.
                    </p>
                  </div>
                </div>

                {/* Course-wise analytics */}
                <div style={{
                  background: "#ffffff",
                  borderRadius: "12px",
                  padding: "22px",
                  overflowX: "auto"
                }}>
                  <h2>Course-wise Performance</h2>

                  <p style={{ color: "#64748b", marginBottom: "20px" }}>
                    Enrollment and assessment performance for each course.
                  </p>

                  <table style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    textAlign: "left",
                    minWidth: "850px"
                  }}>
                    <thead>
                      <tr style={{ background: "#f1f5f9" }}>
                        <th style={{ padding: "14px" }}>S.No</th>
                        <th style={{ padding: "14px" }}>Course Name</th>
                        <th style={{ padding: "14px" }}>Enrolled Students</th>
                        <th style={{ padding: "14px" }}>Assessments</th>
                        <th style={{ padding: "14px" }}>Attempts</th>
                        <th style={{ padding: "14px" }}>Average Score</th>
                        <th style={{ padding: "14px" }}>Pass %</th>
                      </tr>
                    </thead>

                    <tbody>
                      {(reports.courseReports || []).map((course, index) => (
                        <tr
                          key={course.course_id}
                          style={{
                            borderBottom: "1px solid #e2e8f0"
                          }}
                        >
                          <td style={{ padding: "14px" }}>
                            {index + 1}
                          </td>

                          <td style={{
                            padding: "14px",
                            fontWeight: "600"
                          }}>
                            {course.course_name}
                          </td>

                          <td style={{ padding: "14px" }}>
                            {course.enrolled_students ?? 0}
                          </td>

                          <td style={{ padding: "14px" }}>
                            {course.total_assessments ?? 0}
                          </td>

                          <td style={{ padding: "14px" }}>
                            {course.total_attempts ?? 0}
                          </td>

                          <td style={{ padding: "14px" }}>
                            {course.average_score ?? 0}%
                          </td>

                          <td style={{ padding: "14px" }}>
                            <span style={{
                              background: "#dcfce7",
                              color: "#166534",
                              padding: "5px 10px",
                              borderRadius: "20px",
                              fontWeight: "600"
                            }}>
                              {course.pass_percentage ?? 0}%
                            </span>
                          </td>
                        </tr>
                      ))}

                      {(!reports.courseReports ||
                        reports.courseReports.length === 0) && (
                        <tr>
                          <td
                            colSpan="7"
                            style={{
                              padding: "25px",
                              textAlign: "center"
                            }}
                          >
                            No course reports available.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <p style={{
                  color: "#64748b",
                  fontSize: "13px",
                  marginTop: "18px"
                }}>
                  Note: Performance calculations use submitted assessment
                  attempts only. Courses without submitted attempts display
                  zero performance.
                </p>

              </>
            )}

          </section>

        ) : showSettings ? (

          /* Settings Page */
          <section className="admin-section">

            <button
              type="button"
              onClick={backToDashboard}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 16px",
                marginBottom: "20px",
                cursor: "pointer"
              }}
            >
              <ArrowLeft size={18} />
              Back to Dashboard
            </button>

            <header className="admin-header">
              <div>
                <h1>Settings</h1>
                <p>
                  Manage your administrator account and platform information.
                </p>
              </div>

              <div className="admin-profile">
                <ShieldCheck size={23} />
                <span>Administrator</span>
              </div>
            </header>

            {/* Admin Profile */}
            <div style={{
              background: "#ffffff",
              padding: "25px",
              borderRadius: "12px",
              marginTop: "25px",
              boxShadow: "0 2px 10px rgba(0,0,0,0.05)"
            }}>
              <h2 style={{
                display: "flex",
                alignItems: "center",
                gap: "10px"
              }}>
                <UserRound size={22} />
                Admin Profile
              </h2>

              <p style={{ color: "#64748b" }}>
                Your administrator account information.
              </p>

              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "20px",
                marginTop: "20px"
              }}>
                <div>
                  <p style={{ color: "#64748b" }}>Full Name</p>
                  <h3>{adminUser.full_name || "Administrator"}</h3>
                </div>

                <div>
                  <p style={{ color: "#64748b" }}>Email Address</p>
                  <h3>{adminUser.email || "Not available"}</h3>
                </div>

                <div>
                  <p style={{ color: "#64748b" }}>Account Role</p>
                  <h3>Administrator</h3>
                </div>
              </div>
            </div>

            {/* Platform Information */}
            <div style={{
              background: "#ffffff",
              padding: "25px",
              borderRadius: "12px",
              marginTop: "25px",
              boxShadow: "0 2px 10px rgba(0,0,0,0.05)"
            }}>
              <h2 style={{
                display: "flex",
                alignItems: "center",
                gap: "10px"
              }}>
                <GraduationCap size={23} />
                Platform Information
              </h2>

              <p style={{ color: "#64748b" }}>
                Information about your learning management platform.
              </p>

              <div style={{ marginTop: "20px" }}>
                <p style={{ color: "#64748b" }}>Platform Name</p>
                <h3>LearnSphere</h3>

                <p style={{ color: "#64748b", marginTop: "18px" }}>
                  Tagline
                </p>
                <h3>LEARN. GROW. ACHIEVE.</h3>

                <p style={{ color: "#64748b", marginTop: "18px" }}>
                  Version
                </p>
                <h3>1.0.0</h3>
              </div>
            </div>

            {/* Account Settings */}
            <div style={{
              background: "#ffffff",
              padding: "25px",
              borderRadius: "12px",
              marginTop: "25px",
              boxShadow: "0 2px 10px rgba(0,0,0,0.05)"
            }}>
              <h2 style={{
                display: "flex",
                alignItems: "center",
                gap: "10px"
              }}>
                <ShieldCheck size={22} />
                Account Settings
              </h2>

              <p style={{ color: "#64748b" }}>
                Manage your administrator session.
              </p>

              <div style={{
                marginTop: "20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "15px",
                flexWrap: "wrap"
              }}>
                <div>
                  <h3>Logout from LearnSphere</h3>
                  <p style={{ color: "#64748b" }}>
                    Securely end your current administrator session.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  style={{
                    padding: "11px 20px",
                    background: "#dc2626",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px"
                  }}
                >
                  <LogOut size={17} />
                  Logout
                </button>
              </div>
            </div>

          </section>

        ) : (

          /* Main Admin Dashboard */
          <>

            <header className="admin-header">
              <div>
                <h1>Admin Dashboard</h1>
                <p>Manage and monitor your LearnSphere platform.</p>
              </div>

              <div className="admin-profile">
                <ShieldCheck size={23} />
                <span>Administrator</span>
              </div>
            </header>

            <section className="admin-welcome">
              <div>
                <h2>Welcome, Admin! 👋</h2>
                <p>
                  Here's an overview of your learning platform.
                  Manage users, courses and platform activities from here.
                </p>
              </div>
            </section>

            <section className="admin-stats">
              {statCards.map((item, index) => {
                const Icon = item.icon;

                return (
                  <div className="admin-stat-card" key={index}>
                    <div className="admin-stat-icon">
                      <Icon size={25} />
                    </div>

                    <p>{item.title}</p>

                    <h2>{loading ? "..." : item.count}</h2>
                  </div>
                );
              })}
            </section>

            {error && (
              <div style={{
                background: "#fee2e2",
                color: "#991b1b",
                padding: "14px",
                borderRadius: "8px",
                marginTop: "20px"
              }}>
                {error}

                <button
                  type="button"
                  onClick={fetchStats}
                  style={{ marginLeft: "12px", cursor: "pointer" }}
                >
                  <RefreshCw size={15} /> Retry
                </button>
              </div>
            )}

            <section className="admin-section">
              <h2>Platform Management</h2>

              <div className="admin-management-grid">

                <div className="admin-management-card" id="students">
                  <Users size={28} />
                  <h3>Student Management</h3>
                  <p>View and manage registered students.</p>

                  <button onClick={openStudents}>
                    <UserPlus size={17} /> Manage Students
                  </button>
                </div>

                <div className="admin-management-card" id="instructors">
                  <UserRound size={28} />
                  <h3>Instructor Management</h3>
                  <p>Manage instructor accounts and details.</p>

                  <button onClick={openInstructors}>
                    <UserPlus size={17} /> Manage Instructors
                  </button>
                </div>

                <div className="admin-management-card" id="courses">
                  <BookOpen size={28} />
                  <h3>Course Management</h3>
                  <p>View available courses, instructors and enrollments.</p>

                  <button onClick={openCourses}>
                    <BookOpen size={17} /> Manage Courses
                  </button>
                </div>

                <div className="admin-management-card" id="reports">
                  <BarChart3 size={28} />
                  <h3>Reports & Analytics</h3>
                  <p>Monitor platform performance and student assessments.</p>

                  <button onClick={openReports}>
                    <BarChart3 size={17} /> View Reports
                  </button>
                </div>

              </div>
            </section>

            <section className="admin-section">
              <h2>Recent Platform Activities</h2>

              <div className="admin-activity-list">
                <div className="admin-activity-item">
                  <div className="activity-icon">
                    <Activity size={19} />
                  </div>

                  <div className="activity-details">
                    <h3>Admin Dashboard</h3>
                    <p>Platform statistics are fetched from the database.</p>
                  </div>

                  <span>Live</span>
                </div>
              </div>
            </section>

          </>

        )}

      </main>

      {/* Add Instructor Modal */}
      {showAddInstructor && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !addingInstructor) {
              setShowAddInstructor(false);
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "20px",
            zIndex: 1000
          }}
        >
          <div
            style={{
              background: "#ffffff",
              width: "100%",
              maxWidth: "480px",
              padding: "30px",
              borderRadius: "16px",
              position: "relative",
              boxShadow: "0 15px 40px rgba(0,0,0,0.2)",
              maxHeight: "90vh",
              overflowY: "auto"
            }}
          >
            <button
              type="button"
              onClick={() => setShowAddInstructor(false)}
              disabled={addingInstructor}
              style={{
                position: "absolute",
                right: "18px",
                top: "18px",
                background: "none",
                border: "none",
                cursor: "pointer"
              }}
            >
              <X size={22} />
            </button>

            <div style={{ marginBottom: "22px" }}>
              <div
                style={{
                  background: "#ccfbf1",
                  color: "#0f766e",
                  width: "48px",
                  height: "48px",
                  borderRadius: "12px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: "15px"
                }}
              >
                <UserPlus size={25} />
              </div>

              <h2 style={{ margin: "0 0 8px" }}>
                Add New Instructor
              </h2>

              <p style={{ color: "#64748b", margin: 0 }}>
                Create an instructor account for LearnSphere.
              </p>
            </div>

            <form onSubmit={handleAddInstructor}>
              <div style={{ marginBottom: "16px" }}>
                <label htmlFor="instructor-name">Full Name</label>

                <input
                  id="instructor-name"
                  type="text"
                  value={instructorForm.full_name}
                  onChange={(e) =>
                    setInstructorForm({
                      ...instructorForm,
                      full_name: e.target.value
                    })
                  }
                  placeholder="Enter instructor name"
                  required
                  style={{
                    width: "100%",
                    padding: "12px",
                    marginTop: "7px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div style={{ marginBottom: "16px" }}>
                <label htmlFor="instructor-email">Email Address</label>

                <input
                  id="instructor-email"
                  type="email"
                  value={instructorForm.email}
                  onChange={(e) =>
                    setInstructorForm({
                      ...instructorForm,
                      email: e.target.value
                    })
                  }
                  placeholder="Enter email address"
                  required
                  style={{
                    width: "100%",
                    padding: "12px",
                    marginTop: "7px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div style={{ marginBottom: "16px" }}>
                <label htmlFor="instructor-password">Password</label>

                <input
                  id="instructor-password"
                  type="password"
                  value={instructorForm.password}
                  onChange={(e) =>
                    setInstructorForm({
                      ...instructorForm,
                      password: e.target.value
                    })
                  }
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  required
                  style={{
                    width: "100%",
                    padding: "12px",
                    marginTop: "7px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div style={{ marginBottom: "20px" }}>
                <label htmlFor="instructor-confirm-password">
                  Confirm Password
                </label>

                <input
                  id="instructor-confirm-password"
                  type="password"
                  value={instructorForm.confirmPassword}
                  onChange={(e) =>
                    setInstructorForm({
                      ...instructorForm,
                      confirmPassword: e.target.value
                    })
                  }
                  placeholder="Re-enter password"
                  required
                  style={{
                    width: "100%",
                    padding: "12px",
                    marginTop: "7px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              {addInstructorError && (
                <p
                  role="alert"
                  style={{
                    background: "#fee2e2",
                    color: "#991b1b",
                    padding: "11px",
                    borderRadius: "7px"
                  }}
                >
                  {addInstructorError}
                </p>
              )}

              {addInstructorMessage && (
                <p
                  role="status"
                  style={{
                    background: "#dcfce7",
                    color: "#166534",
                    padding: "11px",
                    borderRadius: "7px"
                  }}
                >
                  {addInstructorMessage}
                </p>
              )}

              <div style={{
                display: "flex",
                gap: "12px",
                marginTop: "20px"
              }}>
                <button
                  type="button"
                  onClick={() => setShowAddInstructor(false)}
                  disabled={addingInstructor}
                  style={{
                    flex: 1,
                    padding: "12px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    background: "#ffffff",
                    cursor: "pointer"
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={addingInstructor}
                  style={{
                    flex: 1,
                    padding: "12px",
                    border: "none",
                    borderRadius: "8px",
                    background: "#0f766e",
                    color: "#ffffff",
                    cursor: addingInstructor ? "not-allowed" : "pointer",
                    opacity: addingInstructor ? 0.7 : 1
                  }}
                >
                  {addingInstructor ? "Adding..." : "Create Instructor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default AdminDashboard;
