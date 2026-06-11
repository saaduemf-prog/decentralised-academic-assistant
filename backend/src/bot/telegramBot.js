import TelegramBot from "node-telegram-bot-api";

import { env } from "../config/env.js";
import {
  getRegisteredWallet,
  registerWallet
} from "./botState.js";

const WALLET_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;
const MAX_ANNOUNCEMENTS = 5;
const BACKEND_TIMEOUT_MS = 10000;
const FALLBACK_ANSWER = "I could not find verified academic information related to your question.";

const telegramOptions = {
  parse_mode: "HTML",
  disable_web_page_preview: true
};

function requireToken() {
  if (!env.TELEGRAM_BOT_TOKEN) {
    throw new Error("TELEGRAM_BOT_TOKEN is not configured. Add it to backend/.env.");
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function code(value) {
  return `<code>${escapeHtml(value)}</code>`;
}

function bold(value) {
  return `<b>${escapeHtml(value)}</b>`;
}

function shortenHash(value) {
  if (!value || typeof value !== "string") {
    return "N/A";
  }

  return value.length > 18 ? `${value.slice(0, 10)}...${value.slice(-6)}` : value;
}

function shortenAddress(value) {
  if (!value || typeof value !== "string") {
    return "N/A";
  }

  return value.length > 14 ? `${value.slice(0, 6)}...${value.slice(-4)}` : value;
}

function getUsername(message) {
  if (message.from?.username) {
    return `@${message.from.username}`;
  }

  return [message.from?.first_name, message.from?.last_name].filter(Boolean).join(" ") || "Unknown";
}

function normalizeBackendUrl(path) {
  return `${env.BACKEND_API_URL.replace(/\/$/, "")}${path}`;
}

function withTimeout() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), BACKEND_TIMEOUT_MS);

  return { controller, timeout };
}

async function parseBackendResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message = typeof payload === "object"
      ? payload.error || payload.message || "Backend request failed"
      : payload || "Backend request failed";
    throw new Error(message);
  }

  return payload;
}

async function backendGet(path) {
  const { controller, timeout } = withTimeout();

  try {
    const response = await fetch(normalizeBackendUrl(path), {
      signal: controller.signal
    });
    return await parseBackendResponse(response);
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Backend request timed out. Please make sure the backend is running.");
    }
    throw new Error(`Backend unavailable or returned an error: ${error.message}`);
  } finally {
    clearTimeout(timeout);
  }
}

async function backendPost(path, body) {
  const { controller, timeout } = withTimeout();

  try {
    const response = await fetch(normalizeBackendUrl(path), {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body),
      signal: controller.signal
    });

    return await parseBackendResponse(response);
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Backend request timed out. Please make sure the backend is running.");
    }
    throw new Error(`Backend unavailable or returned an error: ${error.message}`);
  } finally {
    clearTimeout(timeout);
  }
}

async function checkStudentWallet(walletAddress) {
  try {
    const response = await backendPost("/ai/ask", {
      walletAddress,
      question: "registration status"
    });

    return {
      backendOnline: true,
      isStudent: true,
      group: response.studentGroup || "Unknown",
      error: null
    };
  } catch (error) {
    const message = error.message || "";
    const lowerMessage = message.toLowerCase();
    const looksLikeAccessDenied = lowerMessage.includes("not a student")
      || lowerMessage.includes("student_role")
      || lowerMessage.includes("not registered as a student");
    const looksLikeBackendOffline = lowerMessage.includes("backend unavailable")
      || lowerMessage.includes("timed out")
      || lowerMessage.includes("fetch failed")
      || lowerMessage.includes("econnrefused");

    return {
      backendOnline: !looksLikeBackendOffline,
      isStudent: false,
      group: null,
      error: looksLikeAccessDenied
        ? "This wallet does not currently have STUDENT_ROLE on-chain."
        : message
    };
  }
}

function getCommandArgument(messageText, command) {
  return messageText.replace(new RegExp(`^${command}(?:@\\w+)?\\s*`, "i"), "").trim();
}

function isFallbackAnswer(answer) {
  return !answer || answer.trim().toLowerCase() === FALLBACK_ANSWER.toLowerCase();
}

function formatStartMessage() {
  return [
    `${bold("Welcome to Decentralised Academic Assistant")}`,
    "",
    "This optional Telegram bot lets students ask questions about verified academic records.",
    "",
    "• It uses the same backend as the web app.",
    "• Blockchain verifies announcements, documents, and acknowledgments.",
    "• AI answers only from records visible to your student group.",
    "• Your wallet must be registered before you can use student features.",
    "",
    `${bold("Start here")}`,
    `${code("/register_wallet 0xYourWalletAddress")}`
  ].join("\n");
}

function formatHelpMessage() {
  return [
    `${bold("Available Commands")}`,
    "",
    "🚀 /start",
    "Start the bot",
    "",
    "🔐 /register_wallet 0x...",
    "Link your Telegram account to your blockchain wallet",
    "",
    "👤 /me",
    "Show your registered wallet",
    "",
    "🤖 /ask your question",
    "Ask the AI assistant about verified academic information",
    "",
    "📌 /ask_exam",
    "Ask the demo exam question automatically",
    "",
    "📣 /announcements",
    "Show announcements visible to your wallet group",
    "",
    "🆕 /latest",
    "Shortcut for /announcements",
    "",
    "📄 /verify_document",
    "Document verification is available in the web interface",
    "",
    "❔ /help",
    "Show this help menu"
  ].join("\n");
}

function formatRegisterMessage({ user, wasUpdate, studentStatus }) {
  const lines = [
    wasUpdate ? `${bold("Wallet updated successfully.")}` : `${bold("Wallet registered successfully.")}`,
    "",
    `Wallet: ${code(shortenAddress(user.walletAddress))}`,
    `Full wallet: ${code(user.walletAddress)}`
  ];

  if (!studentStatus.backendOnline) {
    lines.push(
      "",
      "⚠️ Backend status could not be checked right now.",
      "You can still try /ask when the backend is online."
    );
  } else if (studentStatus.isStudent) {
    lines.push(
      "",
      "✅ Student role confirmed on-chain.",
      `Group: ${code(studentStatus.group || "Unknown")}`,
      "",
      "You can now use /ask and /announcements."
    );
  } else {
    lines.push(
      "",
      "⚠️ This wallet is registered, but it does not currently have STUDENT_ROLE on-chain.",
      "AI access may be rejected by the backend."
    );
  }

  return lines.join("\n");
}

function formatMeMessage({ user, studentStatus }) {
  const lines = [
    `${bold("Your Telegram Wallet Link")}`,
    "",
    `Telegram: ${escapeHtml(user.username || "Unknown")}`,
    `Wallet: ${code(shortenAddress(user.walletAddress))}`,
    `Full wallet: ${code(user.walletAddress)}`
  ];

  if (!studentStatus.backendOnline) {
    lines.push("", "⚠️ Backend status is currently unavailable.");
  } else if (studentStatus.isStudent) {
    lines.push(
      "",
      "✅ Student status: confirmed",
      `Group: ${code(studentStatus.group || "Unknown")}`
    );
  } else {
    lines.push("", "⚠️ Student status: not confirmed on-chain");
  }

  lines.push("", `Try: ${code("/ask When is the exam?")}`);
  return lines.join("\n");
}

function formatSource(source) {
  const type = source.type || "source";
  const lines = [];

  if (type === "announcement") {
    lines.push(`• Announcement #${escapeHtml(source.id || "N/A")}`);
    if (source.category) lines.push(`  Category: ${escapeHtml(source.category)}`);
    if (source.targetGroup) lines.push(`  Group: ${escapeHtml(source.targetGroup)}`);
    return lines.join("\n");
  }

  if (type === "document") {
    lines.push(`• Document #${escapeHtml(source.id || "N/A")}`);
    if (source.originalName || source.fileName) {
      lines.push(`  File: ${escapeHtml(source.originalName || source.fileName)}`);
    }
    return lines.join("\n");
  }

  return `• ${escapeHtml(type)} #${escapeHtml(source.id || "N/A")}`;
}

function formatAnswerResponse(question, response) {
  const answer = response.answer || FALLBACK_ANSWER;

  if (isFallbackAnswer(answer)) {
    return [
      `${bold("AI Assistant Answer")}`,
      "",
      `${bold("Question:")}`,
      escapeHtml(question),
      "",
      "⚠️ No verified academic information was found for this question."
    ].join("\n");
  }

  const lines = [
    `${bold("AI Assistant Answer")}`,
    "",
    `${bold("Question:")}`,
    escapeHtml(question),
    "",
    `${bold("Answer:")}`,
    escapeHtml(answer)
  ];

  const sources = Array.isArray(response.sources) ? response.sources : [];
  if (sources.length > 0) {
    lines.push("", `${bold("Sources:")}`, sources.map(formatSource).join("\n"));
  }

  if (response.studentGroup) {
    lines.push("", `Group used: ${code(response.studentGroup)}`);
  }

  return lines.join("\n");
}

function formatAnnouncement(announcement, index) {
  const lines = [
    `${bold(`Announcement #${announcement.id || index + 1}`)}`,
    `Category: ${code(announcement.category || "N/A")}`,
    `Group: ${code(announcement.targetGroup || "N/A")}`,
    "",
    escapeHtml(announcement.content || "No content"),
    "",
    `Hash: ${code(shortenHash(announcement.contentHash || announcement.hash))}`
  ];

  if (announcement.transactionHash) {
    lines.push(`Transaction: ${code(shortenHash(announcement.transactionHash))}`);
  }

  return lines.join("\n");
}

function formatBackendError(error) {
  const message = error.message || "Unknown error";
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes("not a student")
    || lowerMessage.includes("student_role")
    || lowerMessage.includes("not registered as a student")) {
    return "⛔ Access denied. Your wallet is not registered as a student on-chain.";
  }

  if (lowerMessage.includes("backend unavailable")
    || lowerMessage.includes("timed out")
    || lowerMessage.includes("fetch failed")
    || lowerMessage.includes("econnrefused")) {
    return "⚠️ Backend is offline or unreachable. Start the backend, then try again.";
  }

  return `⚠️ ${escapeHtml(message)}`;
}

async function sendMessage(bot, chatId, text) {
  await bot.sendMessage(chatId, text, telegramOptions);
}

async function getRegisteredUserOrReply(bot, message) {
  const registeredUser = await getRegisteredWallet(message.from.id);

  if (registeredUser === null) {
    await sendMessage(
      bot,
      message.chat.id,
      [
        "No wallet is registered for this Telegram account.",
        "",
        `Start with: ${code("/register_wallet 0xYourWalletAddress")}`
      ].join("\n")
    );
    return null;
  }

  return registeredUser;
}

async function handleRegisterWallet(bot, message) {
  const rawWalletAddress = getCommandArgument(message.text || "", "/register_wallet");

  if (!WALLET_ADDRESS_PATTERN.test(rawWalletAddress)) {
    await sendMessage(
      bot,
      message.chat.id,
      [
        "Invalid wallet address format.",
        "",
        "A wallet must start with 0x and contain exactly 42 characters.",
        `Example: ${code("/register_wallet 0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc")}`
      ].join("\n")
    );
    return;
  }

  const walletAddress = rawWalletAddress.toLowerCase();
  const existingUser = await getRegisteredWallet(message.from.id);
  const user = await registerWallet({
    telegramId: message.from.id,
    username: getUsername(message),
    walletAddress
  });
  const studentStatus = await checkStudentWallet(walletAddress);

  await sendMessage(
    bot,
    message.chat.id,
    formatRegisterMessage({
      user,
      wasUpdate: existingUser !== null,
      studentStatus
    })
  );
}

async function handleMe(bot, message) {
  const user = await getRegisteredUserOrReply(bot, message);

  if (user === null) {
    return;
  }

  const studentStatus = await checkStudentWallet(user.walletAddress);
  await sendMessage(bot, message.chat.id, formatMeMessage({ user, studentStatus }));
}

async function handleAsk(bot, message, question) {
  if (!question) {
    await sendMessage(
      bot,
      message.chat.id,
      [
        "Please write your question after /ask.",
        `Example: ${code("/ask When is the blockchain exam?")}`
      ].join("\n")
    );
    return;
  }

  const user = await getRegisteredUserOrReply(bot, message);

  if (user === null) {
    return;
  }

  try {
    const response = await backendPost("/ai/ask", {
      walletAddress: user.walletAddress,
      question
    });

    await sendMessage(bot, message.chat.id, formatAnswerResponse(question, response));
  } catch (error) {
    await sendMessage(bot, message.chat.id, formatBackendError(error));
  }
}

async function handleAnnouncements(bot, message) {
  const user = await getRegisteredUserOrReply(bot, message);

  if (user === null) {
    return;
  }

  try {
    const studentStatus = await checkStudentWallet(user.walletAddress);

    if (!studentStatus.backendOnline) {
      await sendMessage(bot, message.chat.id, "⚠️ Backend is offline or unreachable. Start the backend, then try again.");
      return;
    }

    if (!studentStatus.isStudent) {
      await sendMessage(bot, message.chat.id, "⛔ Access denied. Your wallet is not registered as a student on-chain.");
      return;
    }

    const response = await backendGet(`/announcements?walletAddress=${encodeURIComponent(user.walletAddress)}`);
    const announcements = Array.isArray(response.announcements)
      ? response.announcements.slice(-MAX_ANNOUNCEMENTS).reverse()
      : [];

    if (announcements.length === 0) {
      await sendMessage(bot, message.chat.id, "No announcements are currently available for your group.");
      return;
    }

    await sendMessage(
      bot,
      message.chat.id,
      [
        `${bold("Visible Announcements")}`,
        "",
        announcements.map(formatAnnouncement).join("\n\n")
      ].join("\n")
    );
  } catch (error) {
    await sendMessage(bot, message.chat.id, formatBackendError(error));
  }
}

async function handleVerifyDocument(bot, message) {
  await sendMessage(
    bot,
    message.chat.id,
    [
      `${bold("Document Verification")}`,
      "",
      "Document verification is available in the web interface for this MVP.",
      "Open the student dashboard and use the Verify Document panel."
    ].join("\n")
  );
}

function registerHandlers(bot) {
  bot.onText(/^\/start(?:@\w+)?$/i, async (message) => {
    await sendMessage(bot, message.chat.id, formatStartMessage());
  });

  bot.onText(/^\/help(?:@\w+)?$/i, async (message) => {
    await sendMessage(bot, message.chat.id, formatHelpMessage());
  });

  bot.onText(/^\/register_wallet(?:@\w+)?(?:\s+.+)?$/i, async (message) => {
    await handleRegisterWallet(bot, message);
  });

  bot.onText(/^\/me(?:@\w+)?$/i, async (message) => {
    await handleMe(bot, message);
  });

  bot.onText(/^\/ask(?:@\w+)?(?:\s+[\s\S]+)?$/i, async (message) => {
    await handleAsk(bot, message, getCommandArgument(message.text || "", "/ask"));
  });

  bot.onText(/^\/ask_exam(?:@\w+)?$/i, async (message) => {
    await handleAsk(bot, message, "When is the exam?");
  });

  bot.onText(/^\/announcements(?:@\w+)?$/i, async (message) => {
    await handleAnnouncements(bot, message);
  });

  bot.onText(/^\/latest(?:@\w+)?$/i, async (message) => {
    await handleAnnouncements(bot, message);
  });

  bot.onText(/^\/verify_document(?:@\w+)?$/i, async (message) => {
    await handleVerifyDocument(bot, message);
  });

  bot.on("message", async (message) => {
    const text = (message.text || "").trim();

    if (!text) {
      return;
    }

    if (text.startsWith("/")) {
      const knownCommand = /^\/(?:start|help|register_wallet|me|ask|ask_exam|announcements|latest|verify_document)(?:@\w+)?(?:\s|$)/i.test(text);
      if (!knownCommand) {
        await sendMessage(bot, message.chat.id, "I did not recognize this command. Use /help to see available commands.");
      }
      return;
    }

    await handleAsk(bot, message, text);
  });

  bot.on("polling_error", (error) => {
    console.error(`Telegram polling error: ${error.message}`);
  });

  bot.on("webhook_error", (error) => {
    console.error(`Telegram webhook error: ${error.message}`);
  });
}

function main() {
  requireToken();

  const bot = new TelegramBot(env.TELEGRAM_BOT_TOKEN, {
    polling: true
  });

  registerHandlers(bot);
  console.log("Telegram bot is running.");
  console.log(`Backend API URL: ${env.BACKEND_API_URL}`);
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
