import { Router } from "express";

import { askAssistant, getAiStatus } from "../controllers/ai.controller.js";

const router = Router();

router.get("/", getAiStatus);
router.post("/ask", askAssistant);

export default router;
