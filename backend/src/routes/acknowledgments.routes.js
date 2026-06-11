import { Router } from "express";

import {
  acknowledgeAnnouncement,
  getAcknowledgmentsForAnnouncement,
  getStudentAcknowledgmentStatus
} from "../controllers/acknowledgments.controller.js";

const router = Router();

router.post("/:announcementId", acknowledgeAnnouncement);
router.get("/:announcementId/:studentAddress", getStudentAcknowledgmentStatus);
router.get("/:announcementId", getAcknowledgmentsForAnnouncement);

export default router;
