
import { useEffect, useState } from "react";
import {
  Users,
  Search,
  Mail,
  BookOpen,
  FileText,
  TrendingUp,
  ArrowLeft,
  GraduationCap
} from "lucide-react";

function StudentsPage({ onBack }) {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = sessionStorage.getItem("token");

  const fetchStudents = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        "https://learnsphere-production-a7d021e0.up.railway.app/api/instructor/students",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch students.");
      }

      setStudents(data.students || []);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const filteredStudents = students.filter((student) =>
    (student.full_name || "").toLowerCase().includes(search.toLowerCase()) ||
    (student.email || "").toLowerCase().includes(search.toLowerCase()) ||
    (student.course_names || "").toLowerCase().includes(search.toLowerCase())
  );

  const styles = {
    page: {
      padding: "30px",
      color: "#0F172A",
      fontFamily: "Arial, sans-serif"
    },
    card: {
      background: "white",
      border: "1px solid #E2E8F0",
      borderRadius: "12px",
      padding: "20px",
      marginBottom: "20px"
    },
    input: {
      width: "100%",
      padding: "12px",
      border: "1px solid #CBD5E1",
      borderRadius: "8px",
      boxSizing: "border-box",
      fontSize: "14px"
    }
  };

  return (
    <div style={styles.page}>

      {/* Header */}
      <div style={{ marginBottom: "25px" }}>

        <button
          onClick={onBack}
          style={{
            border: "none",
            background: "transparent",
            cursor: "pointer",
            color: "#64748B",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            marginBottom: "12px"
          }}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <h1 style={{ margin: 0, fontSize: "28px" }}>
          Students
        </h1>

        <p style={{ color: "#64748B", marginTop: "8px" }}>
          View your enrolled students and track their performance.
        </p>

      </div>

      {/* Total Students */}
      <div style={styles.card}>
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "12px"
        }}>
          <Users color="#14B8A6" size={28} />

          <div>
            <p style={{ margin: 0, color: "#64748B" }}>
              Total Students
            </p>

            <h2 style={{ margin: "5px 0 0" }}>
              {students.length}
            </h2>
          </div>
        </div>
      </div>

      {/* Search */}
      <div style={{
        ...styles.card,
        display: "flex",
        alignItems: "center",
        gap: "10px"
      }}>
        <Search color="#64748B" size={20} />

        <input
          style={styles.input}
          type="text"
          placeholder="Search by student name, email or course..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Student List */}
      <h2 style={{ fontSize: "20px", marginBottom: "15px" }}>
        Student List
      </h2>

      {loading ? (
        <p>Loading students...</p>
      ) : error ? (
        <div style={{
          ...styles.card,
          color: "#B91C1C"
        }}>
          {error}
          <button
            onClick={fetchStudents}
            style={{
              display: "block",
              marginTop: "12px",
              padding: "9px 15px",
              background: "#14B8A6",
              color: "white",
              border: "none",
              borderRadius: "7px",
              cursor: "pointer"
            }}
          >
            Retry
          </button>
        </div>
      ) : filteredStudents.length === 0 ? (
        <div style={{
          ...styles.card,
          textAlign: "center",
          color: "#64748B",
          padding: "40px"
        }}>
          <GraduationCap size={40} />

          <h3>
            {students.length === 0
              ? "No enrolled students yet"
              : "No students found"}
          </h3>

          <p>
            {students.length === 0
              ? "Students will appear here when they register and enroll in your courses."
              : "Try searching with a different name, email or course."}
          </p>
        </div>
      ) : (
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "18px"
        }}>

          {filteredStudents.map((student) => (
            <div
              key={student.user_id}
              style={{
                ...styles.card,
                marginBottom: 0
              }}
            >

              {/* Student Details */}
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                marginBottom: "18px"
              }}>

                <div style={{
                  width: "45px",
                  height: "45px",
                  borderRadius: "50%",
                  background: "#CCFBF1",
                  color: "#0F766E",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "18px",
                  fontWeight: "bold"
                }}>
                  {(student.full_name || "S").charAt(0).toUpperCase()}
                </div>

                <div>
                  <h3 style={{ margin: 0, fontSize: "17px" }}>
                    {student.full_name}
                  </h3>

                  <p style={{
                    margin: "5px 0 0",
                    color: "#64748B",
                    fontSize: "13px"
                  }}>
                    <Mail
                      size={13}
                      style={{
                        verticalAlign: "middle",
                        marginRight: "5px"
                      }}
                    />
                    {student.email}
                  </p>
                </div>

              </div>

              <hr style={{
                border: 0,
                borderTop: "1px solid #E2E8F0"
              }} />

              {/* Enrolled Courses */}
              <p style={{ color: "#64748B", fontSize: "13px" }}>
                <BookOpen
                  size={15}
                  style={{
                    verticalAlign: "middle",
                    marginRight: "6px"
                  }}
                />
                Enrolled Courses
              </p>

              <p style={{ fontWeight: "600", fontSize: "14px" }}>
                {student.course_names || "No courses"}
              </p>

              {/* Performance */}
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "10px",
                marginTop: "20px"
              }}>

                <div>
                  <FileText size={18} color="#64748B" />

                  <p style={{
                    margin: "5px 0",
                    fontWeight: "bold"
                  }}>
                    {student.completed_assessments || 0}
                  </p>

                  <small style={{ color: "#64748B" }}>
                    Assessments
                  </small>
                </div>

                <div>
                  <TrendingUp size={18} color="#14B8A6" />

                  <p style={{
                    margin: "5px 0",
                    fontWeight: "bold"
                  }}>
                    {Number(student.average_percentage || 0).toFixed(1)}%
                  </p>

                  <small style={{ color: "#64748B" }}>
                    Average Score
                  </small>
                </div>

              </div>

            </div>
          ))}

        </div>
      )}

    </div>
  );
}

export default StudentsPage;
