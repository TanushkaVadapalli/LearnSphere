
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./ManageMaterials.css";

function ManageMaterials() {
  const { courseId } = useParams();
  const navigate = useNavigate();

  const user = JSON.parse(sessionStorage.getItem("user") || "null");
  const token = sessionStorage.getItem("token");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);

  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!user || user.role !== "instructor" || !token) {
      navigate("/", { replace: true });
    }
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!file) {
      setMessage("Please select a PDF file.");
      return;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("file", file);

    try {
      setUploading(true);
      setMessage("");

      const response = await fetch(
        `https://learnsphere-production-a7d021e0.up.railway.app/api/instructor/courses/${courseId}/materials`,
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
        throw new Error(data.message || "Upload failed.");
      }

      setMessage("Learning material uploaded successfully!");
      setTitle("");
      setDescription("");
      setFile(null);
      e.target.reset();

    } catch (error) {
      setMessage(error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="materials-page">
      <button
        className="back-button"
        onClick={() => navigate("/instructor-dashboard")}
      >
        ← Back to Dashboard
      </button>

      <div className="materials-container">
        <h1>Manage Learning Materials</h1>
        <p>Upload PDF learning resources for your students.</p>

        <form onSubmit={handleUpload} className="materials-form">
          <label>Material Title</label>
          <input
            type="text"
            placeholder="Enter material title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <label>Description</label>
          <textarea
            placeholder="Enter material description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <label>Upload PDF</label>
          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={(e) => setFile(e.target.files[0] || null)}
            required
          />

          <button type="submit" disabled={uploading}>
            {uploading ? "Uploading..." : "Upload Material"}
          </button>

          {message && <p className="materials-message">{message}</p>}
        </form>
      </div>
    </div>
  );
}

export default ManageMaterials;
