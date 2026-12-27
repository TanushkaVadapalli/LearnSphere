
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Eye, EyeOff, BookOpen, GraduationCap } from "lucide-react";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!email || !password) {
      setMessage("Please enter your email and password.");
      return;
    }

    try {
      setIsLoading(true);

      const response = await fetch(
        "https://learnsphere-production-a7d021e0.up.railway.app/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email,
            password,
            role: role.toLowerCase()
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Login failed. Please try again.");
        return;
      }

      // Store authentication details
      sessionStorage.setItem("token", data.token);
      sessionStorage.setItem("user", JSON.stringify(data.user));

      // Navigate according to the verified database role
      if (data.user.role === "student") {
        navigate("/student-dashboard");
      } else if (data.user.role === "instructor") {
        navigate("/instructor-dashboard");
      } else if (data.user.role === "admin") {
        navigate("/admin-dashboard");
      }

    } catch (error) {
      console.error("Login error:", error);
      setMessage("Unable to connect to the server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container">

      <div className="login-left">
        <div className="brand">
          <div className="brand-icon">
            <GraduationCap size={30} />
          </div>
          <span>LearnSphere</span>
        </div>

        <div className="welcome-content">
          <span className="welcome-tag">
            LEARN. GROW. ACHIEVE.
          </span>

          <h1>
            Your learning journey
            <br />
            starts <span>here.</span>
          </h1>

          <p>
            Discover smarter learning with personalized
            assessments, AI-powered insights and
            performance analytics.
          </p>

          <div className="feature-item">
            <BookOpen size={20} />
            <span>Smart learning and assessments</span>
          </div>

          <div className="feature-item">
            <GraduationCap size={20} />
            <span>Track your academic progress</span>
          </div>
        </div>

        <p className="left-footer">
          © 2026 LearnSphere. All rights reserved.
        </p>
      </div>

      <div className="login-right">
        <div className="login-card">

          <div className="mobile-brand">
            <GraduationCap size={30} />
            <span>LearnSphere</span>
          </div>

          <div className="login-heading">
            <h2>Welcome back!</h2>
            <p>Sign in to continue your learning journey.</p>
          </div>

          <form onSubmit={handleLogin}>

            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Password</label>

              <div className="password-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label>Login As</label>

              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="" disabled>Select Role</option>
                <option value="Student">Student</option>
                <option value="Instructor">Instructor</option>
                <option value="Admin">Admin</option>
              </select>
            </div>

            <div className="login-options">
              <label className="remember-label">
                <input type="checkbox" />
                Remember me
              </label>

              <a href="#forgot">Forgot password?</a>
            </div>

            {message && (
              <p style={{ color: "red", marginBottom: "12px" }}>
                {message}
              </p>
            )}

            <button
              type="submit"
              className="login-button"
              disabled={isLoading}
            >
              {isLoading ? "Signing In..." : "Sign In"}
            </button>

          </form>

          <p>
            Don't have an account?
            <Link to="/register"> Register</Link>
          </p>

        </div>
      </div>

    </div>
  );
}

export default Login;
