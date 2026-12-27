
import { useEffect, useState } from "react";
import { X, Check, Pencil, Trash2, Save, RefreshCw } from "lucide-react";

function PendingQuestions({ token, onClose }) {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const [editForm, setEditForm] = useState({
    topic: "",
    difficulty: "easy",
    question_text: "",
    option_a: "",
    option_b: "",
    option_c: "",
    option_d: "",
    correct_option: "A",
    explanation: ""
  });

  const API = "https://learnsphere-production-a7d021e0.up.railway.app/api/instructor/assessments";

  // Fetch pending questions
  const fetchPendingQuestions = async () => {
    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(
        `${API}/pending-questions`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load pending questions.");
      }

      setQuestions(data);

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingQuestions();
  }, []);

  // Start editing a question
  const startEditing = (question) => {
    setEditingId(question.question_id);

    setEditForm({
      topic: question.topic || "",
      difficulty: question.difficulty || "easy",
      question_text: question.question_text || "",
      option_a: question.option_a || "",
      option_b: question.option_b || "",
      option_c: question.option_c || "",
      option_d: question.option_d || "",
      correct_option: question.correct_option || "A",
      explanation: question.explanation || ""
    });

    setMessage("");
  };

  // Update edit form
  const handleEditChange = (event) => {
    const { name, value } = event.target;

    setEditForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Save edited question
  const saveQuestion = async (questionId) => {
    try {
      setSaving(true);
      setMessage("");

      const response = await fetch(
        `${API}/questions/${questionId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(editForm)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update question.");
      }

      setEditingId(null);
      setMessage("Question updated successfully!");
      await fetchPendingQuestions();

    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  };

  // Approve or reject a question
  const updateQuestionStatus = async (questionId, status) => {
    const action = status === "approved" ? "approve" : "reject";

    if (!window.confirm(`Are you sure you want to ${action} this question?`)) {
      return;
    }

    try {
      setMessage("");

      const response = await fetch(
        `${API}/questions/${questionId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            approval_status: status
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Unable to ${action} question.`);
      }

      setMessage(data.message);
      setEditingId(null);
      await fetchPendingQuestions();

    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <div className="course-modal-overlay">
      <div className="course-modal pending-review-modal">

        <div className="course-modal-header">
          <div>
            <h2>Review AI Questions</h2>
            <p className="materials-course-name">
              Review, edit, approve or reject generated MCQs
            </p>
          </div>

          <button
            type="button"
            className="course-modal-close"
            onClick={onClose}
          >
            <X />
          </button>
        </div>

        <div className="pending-review-toolbar">
          <strong>
            Pending Questions: {questions.length}
          </strong>

          <button
            type="button"
            className="pending-refresh-btn"
            onClick={fetchPendingQuestions}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {message && (
          <p className="course-form-message">{message}</p>
        )}

        {loading ? (
          <p>Loading pending questions...</p>
        ) : questions.length === 0 ? (
          <div className="pending-empty">
            <Check size={35} />
            <h3>No Pending Questions</h3>
            <p>
              All generated questions have been reviewed.
              Generate more questions using Gemini AI.
            </p>
          </div>
        ) : (
          <div className="pending-question-list">

            {questions.map((question, index) => (
              <div
                className="pending-question-card"
                key={question.question_id}
              >
                {editingId === question.question_id ? (
                  <div className="pending-edit-form">

                    <h3>Edit Question {index + 1}</h3>

                    <label>Topic</label>
                    <input
                      name="topic"
                      value={editForm.topic}
                      onChange={handleEditChange}
                    />

                    <label>Difficulty</label>
                    <select
                      name="difficulty"
                      value={editForm.difficulty}
                      onChange={handleEditChange}
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>

                    <label>Question</label>
                    <textarea
                      name="question_text"
                      value={editForm.question_text}
                      onChange={handleEditChange}
                      rows="3"
                    />

                    {["a", "b", "c", "d"].map((option) => (
                      <div key={option}>
                        <label>
                          Option {option.toUpperCase()}
                        </label>
                        <input
                          name={`option_${option}`}
                          value={editForm[`option_${option}`]}
                          onChange={handleEditChange}
                        />
                      </div>
                    ))}

                    <label>Correct Answer</label>
                    <select
                      name="correct_option"
                      value={editForm.correct_option}
                      onChange={handleEditChange}
                    >
                      <option value="A">Option A</option>
                      <option value="B">Option B</option>
                      <option value="C">Option C</option>
                      <option value="D">Option D</option>
                    </select>

                    <label>Explanation</label>
                    <textarea
                      name="explanation"
                      value={editForm.explanation}
                      onChange={handleEditChange}
                      rows="2"
                    />

                    <div className="pending-action-buttons">
                      <button
                        type="button"
                        className="pending-save-btn"
                        onClick={() => saveQuestion(question.question_id)}
                        disabled={saving}
                      >
                        <Save size={16} />
                        {saving ? "Saving..." : "Save Changes"}
                      </button>

                      <button
                        type="button"
                        className="pending-cancel-btn"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                    </div>

                  </div>
                ) : (
                  <>
                    <div className="pending-question-heading">
                      <div>
                        <span className="pending-number">
                          Question {index + 1}
                        </span>
                        <h3>{question.question_text}</h3>
                      </div>

                      <span className="pending-status">
                        Pending
                      </span>
                    </div>

                    <p className="pending-meta">
                      Assessment: {question.assessment_title} |
                      Topic: {question.topic} |
                      Difficulty: {question.difficulty}
                    </p>

                    <div className="pending-options">
                      <p>A. {question.option_a}</p>
                      <p>B. {question.option_b}</p>
                      <p>C. {question.option_c}</p>
                      <p>D. {question.option_d}</p>
                    </div>

                    <p className="pending-answer">
                      Correct Answer: {question.correct_option}
                    </p>

                    {question.explanation && (
                      <p className="pending-explanation">
                        Explanation: {question.explanation}
                      </p>
                    )}

                    <div className="pending-action-buttons">

                      <button
                        type="button"
                        className="pending-edit-btn"
                        onClick={() => startEditing(question)}
                      >
                        <Pencil size={16} />
                        Edit
                      </button>

                      <button
                        type="button"
                        className="pending-approve-btn"
                        onClick={() =>
                          updateQuestionStatus(
                            question.question_id,
                            "approved"
                          )
                        }
                      >
                        <Check size={16} />
                        Approve
                      </button>

                      <button
                        type="button"
                        className="pending-reject-btn"
                        onClick={() =>
                          updateQuestionStatus(
                            question.question_id,
                            "rejected"
                          )
                        }
                      >
                        <Trash2 size={16} />
                        Reject
                      </button>

                    </div>
                  </>
                )}
              </div>
            ))}

          </div>
        )}

        <div className="course-modal-actions">
          <button
            type="button"
            className="course-cancel-btn"
            onClick={onClose}
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}

export default PendingQuestions;
