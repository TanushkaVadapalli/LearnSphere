
const express = require("express");
const router = express.Router();

const db = require("../db");
const verifyToken = require("../middleware/authMiddleware");

router.post("/generate", verifyToken, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({
        message: "Only instructors can generate questions."
      });
    }

    const {
      assessment_id,
      topic,
      difficulty,
      number_of_questions
    } = req.body;

    const count = Number(number_of_questions);
    const assessmentId = Number(assessment_id);

    if (
      !Number.isInteger(assessmentId) ||
      assessmentId <= 0 ||
      typeof topic !== "string" ||
      !topic.trim() ||
      topic.trim().length > 150 ||
      !["easy", "medium", "hard"].includes(difficulty) ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > 10
    ) {
      return res.status(400).json({
        message: "Please provide valid assessment, topic, difficulty and question count."
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        message: "Gemini API key is missing."
      });
    }

    // Verify assessment ownership
    const [assessments] = await db.query(
      `SELECT assessment_id, course_id
       FROM assessments
       WHERE assessment_id = ? AND instructor_id = ?`,
      [assessmentId, req.user.userId]
    );

    if (assessments.length === 0) {
      return res.status(404).json({
        message: "Assessment not found or access denied."
      });
    }

    const courseId = assessments[0].course_id;

    // Initialize Gemini
    const { GoogleGenAI } = await import("@google/genai");

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });

    // JSON structure for generated questions
    const questionSchema = {
      type: "array",
      items: {
        type: "object",
        properties: {
          question_text: { type: "string" },
          option_a: { type: "string" },
          option_b: { type: "string" },
          option_c: { type: "string" },
          option_d: { type: "string" },
          correct_option: {
            type: "string",
            enum: ["A", "B", "C", "D"]
          },
          explanation: { type: "string" }
        },
        required: [
          "question_text",
          "option_a",
          "option_b",
          "option_c",
          "option_d",
          "correct_option",
          "explanation"
        ]
      }
    };

    const prompt = `
      Generate exactly ${count} multiple-choice questions.

      Topic: ${topic.trim()}
      Difficulty: ${difficulty}

      Requirements:
      - Create educational and technically accurate questions.
      - Every question must have four different options.
      - Only one option must be correct.
      - Provide a short explanation.
      - Avoid duplicate questions.
      - Return only JSON matching the required schema.
    `;

    // Try a lightweight model first, then use a fallback.
    const models = [
      "gemini-3.5-flash-lite",
      "gemini-3.7-flash"
    ];

    let generatedQuestions = null;
    let selectedModel = "";

    for (const model of models) {
      try {
        console.log(`Trying Gemini model: ${model}`);

        const response = await ai.interactions.create({
          model,
          input: prompt,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: questionSchema
          },
          store: false
        });

        generatedQuestions = JSON.parse(response.output_text);
        selectedModel = model;

        console.log(`Questions generated using ${model}`);
        break;

      } catch (error) {
        const statusCode =
          error.statusCode ||
          error.status ||
          error.response?.status;

        const errorMessage = String(error.message || "");

        const temporaryError =
          [429, 500, 502, 503, 504].includes(Number(statusCode)) ||
          /service_unavailable|high demand|overloaded|503|429/i.test(errorMessage);

        console.error(
          `Gemini model ${model} failed:`,
          errorMessage
        );

        if (!temporaryError) {
          throw error;
        }

        console.log("Temporary Gemini issue. Trying fallback model...");
      }
    }

    if (!Array.isArray(generatedQuestions)) {
      return res.status(503).json({
        message:
          "Gemini is temporarily unavailable on both models. Please try again later."
      });
    }

    if (generatedQuestions.length !== count) {
      throw new Error("Unexpected number of generated questions.");
    }

    // Validate generated questions
    for (const question of generatedQuestions) {
      const fields = [
        question.question_text,
        question.option_a,
        question.option_b,
        question.option_c,
        question.option_d,
        question.explanation
      ];

      if (
        fields.some(
          value => typeof value !== "string" || !value.trim()
        ) ||
        !["A", "B", "C", "D"].includes(question.correct_option)
      ) {
        throw new Error("Gemini returned an invalid question.");
      }

      const options = [
        question.option_a.trim(),
        question.option_b.trim(),
        question.option_c.trim(),
        question.option_d.trim()
      ];

      if (new Set(options).size !== 4) {
        throw new Error("Gemini returned duplicate options.");
      }
    }

    // Save generated questions as pending approval
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      for (const question of generatedQuestions) {
        await connection.query(
          `INSERT INTO questions (
            assessment_id,
            course_id,
            topic,
            difficulty,
            question_text,
            option_a,
            option_b,
            option_c,
            option_d,
            correct_option,
            explanation,
            approval_status
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
          [
            assessmentId,
            courseId,
            topic.trim(),
            difficulty,
            question.question_text.trim(),
            question.option_a.trim(),
            question.option_b.trim(),
            question.option_c.trim(),
            question.option_d.trim(),
            question.correct_option,
            question.explanation.trim()
          ]
        );
      }

      await connection.commit();

    } catch (error) {
      await connection.rollback();
      throw error;

    } finally {
      connection.release();
    }

    // Return generated questions to the frontend
    return res.status(201).json({
      message: "AI questions generated successfully!",
      count: generatedQuestions.length,
      model: selectedModel,
      approval_status: "pending",
      questions: generatedQuestions
    });

  } catch (error) {
    console.error("AI Question Generation Error:", error);

    return res.status(500).json({
      message: "Unable to generate AI questions.",
      error: error.message
    });
  }
});

module.exports = router;
