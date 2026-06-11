import path from "node:path";

import { readJson, writeJson } from "../services/storage.service.js";

const TELEGRAM_USERS_FILE = path.resolve(process.cwd(), "src/data/telegram-users.json");

function getTelegramId(user) {
  return user.telegramId ?? user.telegramUserId;
}

function normalizeUser(user) {
  const now = new Date().toISOString();

  return {
    telegramId: getTelegramId(user),
    username: user.username || "",
    walletAddress: String(user.walletAddress || "").toLowerCase(),
    registeredAt: user.registeredAt || now,
    updatedAt: user.updatedAt || user.registeredAt || now
  };
}

export async function getTelegramUsers() {
  const users = await readJson(TELEGRAM_USERS_FILE);

  if (!Array.isArray(users)) {
    throw new Error("telegram-users.json must contain a JSON array.");
  }

  return users.map(normalizeUser);
}

export async function getRegisteredWallet(telegramId) {
  const users = await getTelegramUsers();
  const user = users.find((item) => {
    return String(item.telegramId) === String(telegramId);
  });

  return user || null;
}

export async function registerWallet({ telegramId, telegramUserId, username, walletAddress }) {
  const users = await getTelegramUsers();
  const now = new Date().toISOString();
  const normalizedTelegramId = telegramId ?? telegramUserId;
  const normalizedWalletAddress = walletAddress.toLowerCase();
  const existingUserIndex = users.findIndex((item) => {
    return String(item.telegramId) === String(normalizedTelegramId);
  });

  const previousRecord = existingUserIndex === -1 ? null : users[existingUserIndex];
  const record = {
    telegramId: normalizedTelegramId,
    username: username || "",
    walletAddress: normalizedWalletAddress,
    registeredAt: previousRecord?.registeredAt || now,
    updatedAt: now
  };

  if (existingUserIndex === -1) {
    users.push(record);
  } else {
    users[existingUserIndex] = record;
  }

  await writeJson(TELEGRAM_USERS_FILE, users);

  return record;
}
