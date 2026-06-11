import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  getUserGroup,
  isProfessor,
  registerDocumentOnChain,
  verifyDocumentOnChain
} from "../services/blockchain.service.js";
import { hashBuffer } from "../services/hash.service.js";
import { readJson, writeJson } from "../services/storage.service.js";

const DOCUMENTS_FILE = path.resolve(process.cwd(), "src/data/documents.json");
const DOCUMENT_UPLOAD_DIR = path.resolve(process.cwd(), "src/uploads/documents");

function getNextLocalId(documents) {
  return documents.reduce((maxId, document) => {
    return Math.max(maxId, Number(document.id || 0));
  }, 0) + 1;
}

function isRelevantForGroup(document, group) {
  return document.targetGroup === group || document.targetGroup === "all";
}

function sanitizeFileName(fileName) {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
}

function normalizeHash(hash) {
  return hash.toLowerCase();
}

function validateUploadBody(body, file) {
  const missingFields = [];

  if (typeof body.uploaderAddress !== "string" || body.uploaderAddress.trim() === "") {
    missingFields.push("uploaderAddress");
  }

  if (typeof body.targetGroup !== "string" || body.targetGroup.trim() === "") {
    missingFields.push("targetGroup");
  }

  if (file === undefined) {
    missingFields.push("file");
  }

  if (missingFields.length > 0) {
    return `Missing required field(s): ${missingFields.join(", ")}`;
  }

  return null;
}

export async function uploadDocument(req, res) {
  try {
    const validationError = validateUploadBody(req.body, req.file);

    if (validationError !== null) {
      return res.status(400).json({ success: false, error: validationError });
    }

    const uploaderAddress = req.body.uploaderAddress.trim();
    const targetGroup = req.body.targetGroup.trim();
    const originalName = req.file.originalname;

    if (!(await isProfessor(uploaderAddress))) {
      return res.status(403).json({
        success: false,
        error: "uploaderAddress is not a professor"
      });
    }

    const fileHash = hashBuffer(req.file.buffer);
    const onChainResult = await registerDocumentOnChain({
      fileHash,
      fileName: originalName,
      targetGroup,
      expectedUploaderAddress: uploaderAddress
    });

    const documents = await readJson(DOCUMENTS_FILE);
    const localId = getNextLocalId(documents);
    const fileName = `document-${localId}-${Date.now()}-${sanitizeFileName(originalName)}`;
    const absoluteFilePath = path.join(DOCUMENT_UPLOAD_DIR, fileName);
    const relativeFilePath = path.relative(process.cwd(), absoluteFilePath);

    await mkdir(DOCUMENT_UPLOAD_DIR, { recursive: true });
    await writeFile(absoluteFilePath, req.file.buffer);

    const document = {
      id: localId,
      onChainDocumentId: onChainResult.onChainDocumentId,
      fileName,
      originalName,
      filePath: relativeFilePath,
      fileHash,
      targetGroup,
      uploaderAddress,
      signerAddress: onChainResult.signerAddress,
      transactionHash: onChainResult.transactionHash,
      createdAt: new Date().toISOString()
    };

    documents.push(document);
    await writeJson(DOCUMENTS_FILE, documents);

    return res.status(201).json({
      success: true,
      localDocumentId: localId,
      onChainDocumentId: onChainResult.onChainDocumentId,
      fileHash,
      transactionHash: onChainResult.transactionHash,
      document
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

export async function getDocuments(req, res) {
  try {
    const documents = await readJson(DOCUMENTS_FILE);
    const { walletAddress, group } = req.query;

    if (typeof walletAddress === "string" && walletAddress.trim() !== "") {
      const userGroup = await getUserGroup(walletAddress.trim());

      return res.json({
        success: true,
        group: userGroup,
        documents: documents.filter((document) => {
          return isRelevantForGroup(document, userGroup);
        })
      });
    }

    if (typeof group === "string" && group.trim() !== "") {
      const requestedGroup = group.trim();

      return res.json({
        success: true,
        group: requestedGroup,
        documents: documents.filter((document) => {
          return isRelevantForGroup(document, requestedGroup);
        })
      });
    }

    return res.json({
      success: true,
      documents
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

export async function getDocumentById(req, res) {
  try {
    const localId = Number(req.params.id);
    const documents = await readJson(DOCUMENTS_FILE);
    const document = documents.find((item) => Number(item.id) === localId);

    if (document === undefined) {
      return res.status(404).json({
        success: false,
        error: "Document not found"
      });
    }

    return res.json({
      success: true,
      document
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

export async function verifyDocument(req, res) {
  try {
    if (req.file === undefined) {
      return res.status(400).json({
        success: false,
        error: "Missing required field(s): file"
      });
    }

    const fileHash = hashBuffer(req.file.buffer);
    const onChainHashMatches = await verifyDocumentOnChain(fileHash);
    const documents = await readJson(DOCUMENTS_FILE);
    const matchingDocument = documents.find((document) => {
      return normalizeHash(document.fileHash) === normalizeHash(fileHash);
    }) || null;

    return res.json({
      success: true,
      fileHash,
      onChainHashMatches,
      verified: onChainHashMatches,
      matchingDocument
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

export async function getDocumentByHash(req, res) {
  try {
    const requestedHash = normalizeHash(req.params.hash);
    const documents = await readJson(DOCUMENTS_FILE);
    const document = documents.find((item) => {
      return normalizeHash(item.fileHash) === requestedHash;
    });

    if (document === undefined) {
      return res.status(404).json({
        success: false,
        error: "Document not found"
      });
    }

    return res.json({
      success: true,
      document
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}
