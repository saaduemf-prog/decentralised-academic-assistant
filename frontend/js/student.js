import {
  acknowledgeAnnouncement,
  askAI,
  getAcknowledgment,
  getAnnouncements,
  verifyDocument
} from "./api.js";
import { DEMO_ACCOUNTS } from "./config.js";
import {
  connectWallet,
  getCurrentAccount,
  onAccountChange,
  showWalletAddress
} from "./wallet.js";

const state = {
  walletAddress: "",
  studentGroup: "",
  walletRole: ""
};

const elements = {
  connectWalletButton: document.querySelector("#connectWalletButton"),
  topbarWalletStatus: document.querySelector("#topbarWalletStatus"),
  walletAddress: document.querySelector("#walletAddress"),
  walletStatus: document.querySelector("#walletStatus"),
  studentGroup: document.querySelector("#studentGroup"),
  refreshAnnouncementsButton: document.querySelector("#refreshAnnouncementsButton"),
  announcementsStatus: document.querySelector("#announcementsStatus"),
  announcementsList: document.querySelector("#announcementsList"),
  aiForm: document.querySelector("#aiForm"),
  questionInput: document.querySelector("#questionInput"),
  aiStatus: document.querySelector("#aiStatus"),
  aiAnswer: document.querySelector("#aiAnswer"),
  verifyDocumentForm: document.querySelector("#verifyDocumentForm"),
  verifyDocumentFile: document.querySelector("#verifyDocumentFile"),
  documentVerifyStatus: document.querySelector("#documentVerifyStatus"),
  documentVerifyResult: document.querySelector("#documentVerifyResult")
};

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function setStatus(element, message, type = "") {
  element.textContent = message;
  element.className = `status ${type}`.trim();
}

function updateWalletChip(address) {
  if (elements.topbarWalletStatus === null) {
    return;
  }

  elements.topbarWalletStatus.textContent = address ? `Connected ${shorten(address, 6, 4)}` : "Wallet disconnected";
  elements.topbarWalletStatus.className = `wallet-chip ${address ? "connected" : ""}`.trim();
}

function shorten(value, start = 10, end = 8) {
  if (value === null || value === undefined || value === "") {
    return "N/A";
  }

  const text = String(value);

  if (text.length <= start + end + 3) {
    return text;
  }

  return `${text.slice(0, start)}...${text.slice(-end)}`;
}

function getDemoAccount(address) {
  if (!address) {
    return null;
  }

  return DEMO_ACCOUNTS.find((account) => {
    return account.walletAddress.toLowerCase() === address.toLowerCase();
  }) || null;
}

function isConnectedStudent() {
  return state.walletRole === "STUDENT";
}

function setStudentActionsEnabled(isEnabled) {
  elements.refreshAnnouncementsButton.disabled = !isEnabled;
  elements.aiForm.querySelectorAll("textarea, button").forEach((element) => {
    element.disabled = !isEnabled;
  });
}

function renderStudentRoleState(address) {
  const account = getDemoAccount(address);

  state.walletRole = account?.role || "OUTSIDER";
  state.studentGroup = account?.role === "STUDENT" ? account.group : "";

  if (!address) {
    elements.studentGroup.textContent = "Not connected";
    elements.studentGroup.className = "role-badge muted";
    setStatus(elements.walletStatus, "Connect a Student MF1 or Student MF2 wallet.", "");
    setStudentActionsEnabled(false);
    return;
  }

  if (account?.role === "STUDENT") {
    elements.studentGroup.textContent = account.group;
    elements.studentGroup.className = "role-badge student";
    setStatus(elements.walletStatus, `Student wallet connected. Group ${account.group}.`, "success");
    setStudentActionsEnabled(true);
    return;
  }

  elements.studentGroup.textContent = "Not a student";
  elements.studentGroup.className = "role-badge warning";
  setStatus(
    elements.walletStatus,
    "This wallet is not registered as a student. Please connect a Student MF1 or Student MF2 wallet.",
    "warning"
  );
  setStudentActionsEnabled(false);
}

function setButtonLoading(button, isLoading, loadingText) {
  if (button === null) {
    return;
  }

  if (isLoading) {
    button.dataset.defaultText = button.textContent;
    button.textContent = loadingText;
    button.disabled = true;
    return;
  }

  button.textContent = button.dataset.defaultText || button.textContent;
  button.disabled = false;
}

function requireWallet() {
  if (!state.walletAddress) {
    throw new Error("Connect your wallet first.");
  }
}

function requireStudentWallet() {
  requireWallet();

  if (!isConnectedStudent()) {
    throw new Error("This wallet is not registered as a student. Please connect a Student MF1 or Student MF2 wallet.");
  }
}

async function loadAnnouncements() {
  try {
    requireStudentWallet();
    setStatus(elements.announcementsStatus, "Loading announcements...");

    const response = await getAnnouncements(state.walletAddress);
    state.studentGroup = response.group || state.studentGroup;
    elements.studentGroup.textContent = state.studentGroup;
    elements.studentGroup.className = "role-badge student";
    renderAnnouncements(response.announcements || []);
    setStatus(elements.announcementsStatus, "Announcements loaded.", "success");
  } catch (error) {
    elements.announcementsList.innerHTML = "";
    setStatus(elements.announcementsStatus, error.message, "error");
  }
}

function renderAnnouncements(announcements) {
  if (announcements.length === 0) {
    elements.announcementsList.innerHTML = '<p class="empty-state">No verified announcements are available for this wallet yet.</p>';
    return;
  }

  elements.announcementsList.innerHTML = announcements.map((announcement) => `
    <article class="record-card">
      <div class="record-header">
        <div class="record-title">
          <span class="badge badge-violet">Announcement #${escapeHtml(announcement.id)}</span>
          <div class="record-badges">
            <span class="badge badge-blue">${escapeHtml(announcement.category)}</span>
            <span class="badge badge-violet">${escapeHtml(announcement.targetGroup)}</span>
          </div>
        </div>
        <span class="status-pill info">On-chain ${escapeHtml(announcement.onChainAnnouncementId ?? "N/A")}</span>
      </div>
      <p class="record-content">${escapeHtml(announcement.content)}</p>
      <dl class="compact-details">
        <div><dt>On-chain ID</dt><dd>${escapeHtml(announcement.onChainAnnouncementId ?? "N/A")}</dd></div>
        <div><dt>Content hash</dt><dd class="hash-value" title="${escapeHtml(announcement.contentHash || "")}">${escapeHtml(shorten(announcement.contentHash))}</dd></div>
        <div><dt>Transaction</dt><dd class="hash-value" title="${escapeHtml(announcement.transactionHash || "")}">${escapeHtml(shorten(announcement.transactionHash))}</dd></div>
      </dl>
      <div class="inline-actions">
        <button class="btn btn-primary" type="button" data-action="acknowledge" data-id="${escapeHtml(announcement.id)}">Acknowledge</button>
        <button class="btn btn-secondary button-secondary" type="button" data-action="status" data-id="${escapeHtml(announcement.id)}">Check Status</button>
      </div>
      <p class="status" data-status-for="${escapeHtml(announcement.id)}"></p>
    </article>
  `).join("");
}

async function handleAnnouncementAction(event) {
  const button = event.target.closest("button[data-action]");

  if (button === null) {
    return;
  }

  const action = button.dataset.action;
  const announcementId = button.dataset.id;
  const statusElement = document.querySelector(`[data-status-for="${CSS.escape(announcementId)}"]`);

  try {
    requireStudentWallet();
    button.disabled = true;

    if (action === "acknowledge") {
      setStatus(statusElement, "Submitting acknowledgment...");
      const response = await acknowledgeAnnouncement(announcementId, {
        studentAddress: state.walletAddress
      });
      setStatus(
        statusElement,
        `Acknowledged at ${response.timestampIso || "confirmed on-chain"}.`,
        "success"
      );
    }

    if (action === "status") {
      setStatus(statusElement, "Checking status...");
      const response = await getAcknowledgment(announcementId, state.walletAddress);
      const message = response.hasAcknowledged
        ? `Acknowledged at ${response.timestampIso}.`
        : "Not acknowledged yet.";
      setStatus(statusElement, message, response.hasAcknowledged ? "success" : "");
    }
  } catch (error) {
    setStatus(statusElement, error.message, "error");
  } finally {
    button.disabled = false;
  }
}

async function handleAskAI(event) {
  event.preventDefault();
  const submitButton = elements.aiForm.querySelector('button[type="submit"]');

  try {
    requireStudentWallet();

    const question = elements.questionInput.value.trim();

    if (!question) {
      throw new Error("Enter a question first.");
    }

    setButtonLoading(submitButton, true, "Searching...");
    setStatus(elements.aiStatus, "Searching verified academic information...");
    elements.aiAnswer.innerHTML = "";

    const response = await askAI({
      walletAddress: state.walletAddress,
      question
    });

    const hasSources = response.sources.length > 0;
    const sources = !hasSources
      ? '<p class="muted">No sources returned.</p>'
      : `<ul class="source-list">${response.sources.map((source) => `
          <li>${escapeHtml(source.type)} #${escapeHtml(source.id)} (${escapeHtml(source.targetGroup)})</li>
        `).join("")}</ul>`;

    elements.aiAnswer.innerHTML = `
      <div class="chat-thread">
        <div class="chat-bubble question">
          <span class="chat-label">Question</span>
          <p>${escapeHtml(response.question)}</p>
        </div>
        <div class="chat-bubble ${hasSources ? "answer" : "warning"}">
          <span class="chat-label">Answer</span>
          <p>${escapeHtml(response.answer).replaceAll("\n", "<br>")}</p>
        </div>
        <div>
          <span class="chat-label">Sources</span>
          ${sources}
        </div>
      </div>
    `;
    setStatus(
      elements.aiStatus,
      hasSources ? "Answer generated from accessible records." : "No matching verified source was found.",
      hasSources ? "success" : "warning"
    );
  } catch (error) {
    setStatus(elements.aiStatus, error.message, "error");
  } finally {
    setButtonLoading(submitButton, false);
  }
}

async function handleVerifyDocument(event) {
  event.preventDefault();
  const submitButton = elements.verifyDocumentForm.querySelector('button[type="submit"]');

  try {
    const file = elements.verifyDocumentFile.files[0];

    if (file === undefined) {
      throw new Error("Choose a file to verify.");
    }

    const formData = new FormData();
    formData.append("file", file);
    setButtonLoading(submitButton, true, "Verifying...");
    setStatus(elements.documentVerifyStatus, "Verifying document hash...");
    elements.documentVerifyResult.innerHTML = "";

    const response = await verifyDocument(formData);
    const matchingDocument = response.matchingDocument;

    elements.documentVerifyResult.innerHTML = `
      <dl class="details-list">
        <div><dt>Verified</dt><dd><span class="${response.verified ? "verification-valid" : "verification-invalid"}">${response.verified ? "Valid" : "Invalid"}</span></dd></div>
        <div><dt>Hash</dt><dd class="hash-value" title="${escapeHtml(response.fileHash)}">${escapeHtml(shorten(response.fileHash))}</dd></div>
        <div><dt>Match</dt><dd>${matchingDocument ? escapeHtml(matchingDocument.originalName) : "No local metadata match"}</dd></div>
      </dl>
    `;
    setStatus(
      elements.documentVerifyStatus,
      response.verified ? "Document hash exists on-chain." : "Document hash was not found on-chain.",
      response.verified ? "success" : "error"
    );
  } catch (error) {
    setStatus(elements.documentVerifyStatus, error.message, "error");
  } finally {
    setButtonLoading(submitButton, false);
  }
}

document.addEventListener("click", async (event) => {
  const copyTarget = event.target.closest("[data-copy-value]");

  if (copyTarget === null || !copyTarget.dataset.copyValue) {
    return;
  }

  try {
    await navigator.clipboard.writeText(copyTarget.dataset.copyValue);
    setStatus(elements.walletStatus, "Wallet address copied.", "success");
  } catch (_error) {
    setStatus(elements.walletStatus, "Could not copy wallet address.", "error");
  }
});

async function initializeWalletFromBrowser() {
  const account = await getCurrentAccount();

  if (account) {
    state.walletAddress = account;
    showWalletAddress(elements.walletAddress, account);
    updateWalletChip(account);
    renderStudentRoleState(account);
    if (isConnectedStudent()) {
      await loadAnnouncements();
    }
  }
}

elements.connectWalletButton.addEventListener("click", async () => {
  try {
    setStatus(elements.walletStatus, "Connecting wallet...");
    state.walletAddress = await connectWallet();
    showWalletAddress(elements.walletAddress, state.walletAddress);
    updateWalletChip(state.walletAddress);
    renderStudentRoleState(state.walletAddress);
    if (isConnectedStudent()) {
      await loadAnnouncements();
    }
  } catch (error) {
    setStatus(elements.walletStatus, error.message, "error");
  }
});

elements.refreshAnnouncementsButton.addEventListener("click", loadAnnouncements);
elements.announcementsList.addEventListener("click", handleAnnouncementAction);
elements.aiForm.addEventListener("submit", handleAskAI);
elements.verifyDocumentForm.addEventListener("submit", handleVerifyDocument);

onAccountChange(async (account) => {
  state.walletAddress = account;
  showWalletAddress(elements.walletAddress, account);
  updateWalletChip(account);
  renderStudentRoleState(account);
  elements.announcementsList.innerHTML = "";

  if (account && isConnectedStudent()) {
    await loadAnnouncements();
  }
});

initializeWalletFromBrowser();
updateWalletChip("");
renderStudentRoleState("");
