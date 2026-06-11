import crypto from "node:crypto";

export function hashText(text) {
  return `0x${crypto.createHash("sha256").update(text, "utf8").digest("hex")}`;
}

export function hashBuffer(buffer) {
  return `0x${crypto.createHash("sha256").update(buffer).digest("hex")}`;
}
