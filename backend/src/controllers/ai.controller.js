import {
  getUserGroup,
  isStudent
} from "../services/blockchain.service.js";
import {
  buildSources,
  generateAnswer,
  retrieveRelevantContext
} from "../services/rag.service.js";

export function getAiStatus(_req, res) {
  res.json({ message: "AI route works" });
}

function validateAskBody(body) {
  const missingFields = [];

  if (typeof body.walletAddress !== "string" || body.walletAddress.trim() === "") {
    missingFields.push("walletAddress");
  }

  if (typeof body.question !== "string" || body.question.trim() === "") {
    missingFields.push("question");
  }

  if (missingFields.length > 0) {
    return `Missing required field(s): ${missingFields.join(", ")}`;
  }

  return null;
}

export async function askAssistant(req, res) {
  try {
    const validationError = validateAskBody(req.body);

    if (validationError !== null) {
      return res.status(400).json({
        success: false,
        error: validationError
      });
    }

    const walletAddress = req.body.walletAddress.trim();
    const question = req.body.question.trim();

    if (!(await isStudent(walletAddress))) {
      return res.status(403).json({
        success: false,
        error: "walletAddress is not a student"
      });
    }

    const studentGroup = await getUserGroup(walletAddress);
    const retrievedContext = await retrieveRelevantContext(question, studentGroup);
    const answer = generateAnswer(question, retrievedContext);
    const sources = buildSources(retrievedContext);

    return res.json({
      success: true,
      question,
      studentGroup,
      answer,
      sources
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}
