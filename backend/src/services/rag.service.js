import path from "node:path";

import { readJson } from "./storage.service.js";

const ANNOUNCEMENTS_FILE = path.resolve(process.cwd(), "src/data/announcements.json");
const DOCUMENTS_FILE = path.resolve(process.cwd(), "src/data/documents.json");
const FALLBACK_ANSWER = "I could not find verified academic information related to your question.";

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "how",
  "i",
  "in",
  "is",
  "it",
  "me",
  "of",
  "on",
  "or",
  "please",
  "the",
  "to",
  "what",
  "when",
  "where",
  "which",
  "who",
  "will"
]);

function normalizeToken(token) {
  const lowerToken = token.toLowerCase();

  if (lowerToken.length > 3 && lowerToken.endsWith("s")) {
    return lowerToken.slice(0, -1);
  }

  return lowerToken;
}

export function tokenize(text) {
  return String(text)
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .map(normalizeToken)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

function isAccessible(targetGroup, studentGroup) {
  return targetGroup === studentGroup || targetGroup === "all";
}

function announcementToRecord(announcement) {
  return {
    type: "announcement",
    id: announcement.id,
    category: announcement.category,
    targetGroup: announcement.targetGroup,
    text: [
      announcement.content,
      announcement.category,
      announcement.targetGroup
    ].join(" "),
    raw: announcement
  };
}

function documentToRecord(document) {
  return {
    type: "document",
    id: document.id,
    fileName: document.fileName,
    originalName: document.originalName,
    targetGroup: document.targetGroup,
    text: [
      document.fileName,
      document.originalName,
      document.targetGroup,
      document.fileHash
    ].join(" "),
    raw: document
  };
}

export function scoreRecord(question, record) {
  const questionTokens = tokenize(question);
  const recordTokens = new Set(tokenize(record.text));

  if (questionTokens.length === 0) {
    return 0;
  }

  return questionTokens.reduce((score, token) => {
    return recordTokens.has(token) ? score + 1 : score;
  }, 0);
}

export async function getAccessibleKnowledge(studentGroup) {
  const [announcements, documents] = await Promise.all([
    readJson(ANNOUNCEMENTS_FILE),
    readJson(DOCUMENTS_FILE)
  ]);

  const accessibleAnnouncements = announcements
    .filter((announcement) => isAccessible(announcement.targetGroup, studentGroup))
    .map(announcementToRecord);

  const accessibleDocuments = documents
    .filter((document) => isAccessible(document.targetGroup, studentGroup))
    .map(documentToRecord);

  return [...accessibleAnnouncements, ...accessibleDocuments];
}

export async function retrieveRelevantContext(question, studentGroup) {
  const accessibleKnowledge = await getAccessibleKnowledge(studentGroup);

  return accessibleKnowledge
    .map((record) => ({
      ...record,
      score: scoreRecord(question, record)
    }))
    .filter((record) => record.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 3);
}

function answerFromAnnouncement(record) {
  return `Based on verified announcement #${record.id}: ${record.raw.content}`;
}

function answerFromDocument(record) {
  return [
    `I found a verified document for your question: ${record.raw.originalName}.`,
    `Document hash: ${record.raw.fileHash}.`
  ].join(" ");
}

export function generateAnswer(_question, retrievedContext) {
  if (retrievedContext.length === 0) {
    return FALLBACK_ANSWER;
  }

  return retrievedContext.map((record) => {
    return record.type === "announcement"
      ? answerFromAnnouncement(record)
      : answerFromDocument(record);
  }).join("\n");
}

export function buildSources(retrievedContext) {
  return retrievedContext.map((record) => {
    if (record.type === "announcement") {
      return {
        type: "announcement",
        id: record.id,
        category: record.category,
        targetGroup: record.targetGroup
      };
    }

    return {
      type: "document",
      id: record.id,
      fileName: record.fileName,
      originalName: record.originalName,
      targetGroup: record.targetGroup
    };
  });
}
