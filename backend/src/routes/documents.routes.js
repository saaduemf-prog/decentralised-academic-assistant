import { Router } from "express";
import multer from "multer";

import {
  getDocumentByHash,
  getDocumentById,
  getDocuments,
  uploadDocument,
  verifyDocument
} from "../controllers/documents.controller.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post("/upload", upload.single("file"), uploadDocument);
router.post("/verify", upload.single("file"), verifyDocument);
router.get("/hash/:hash", getDocumentByHash);
router.get("/:id", getDocumentById);
router.get("/", getDocuments);

export default router;
