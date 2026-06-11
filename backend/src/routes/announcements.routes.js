import { Router } from "express";

import {
  createAnnouncement,
  getAnnouncementById,
  getAnnouncements,
  verifyAnnouncement
} from "../controllers/announcements.controller.js";

const router = Router();

router.post("/", createAnnouncement);
router.get("/", getAnnouncements);
router.get("/:id", getAnnouncementById);
router.post("/:id/verify", verifyAnnouncement);

export default router;
