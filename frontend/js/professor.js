import {
  getAcknowledgmentStatuses,
  getAnnouncements,
  getDocuments,
  publishAnnouncement,
  uploadDocument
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
  announcements: []
};

const elements = {
  connectWalletButton: document.querySelector("#connectWalletButton"),
  topbarWalletStatus: document.querySelector("#topbarWalletStatus"),
  walletAddress: document.querySelector("#walletAddress"),
  professorRole: document.querySelector("#professorRole"),
  walletStatus: document.querySelector("#walletStatus"),
  publishAnnouncementForm: document.querySelector("#publishAnnouncementForm"),
  announcementContent: document.querySelector("#announcementContent"),
  announcementCategory: document.querySelector("#announcementCategory"),
  announcementTargetGroup: document.querySelector("#announcementTargetGroup"),
  publishStatus: document.querySelector("#publishStatus"),
  uploadDocumentForm: document.querySelector("#uploadDocumentForm"),
  documentTargetGroup: document.querySelector("#documentTargetGroup"),
  documentFile: document.querySelector("#documentFile"),
  uploadStatus: document.querySelector("#uploadStatus"),
  refreshRecordsButton: document.querySelector("#refreshRecordsButton"),
  announcementsList: document.querySelector("#announcementsList"),
  documentsList: document.querySelector("#documentsList"),
  ackAnnouncementSelect: document.querySelector("#ackAnnouncementSelect"),
  loadAcknowledgmentsButton: document.querySelector("#loadAcknowledgmentsButton"),
  ackStatus: document.querySelector("#ackStatus"),
  acknowledgmentsList: document.querySelector("#acknowledgmentsList")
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

function renderProfessorRoleState(address) {
  if (elements.professorRole === null) {
    return;
  }

  const account = getDemoAccount(address);

  if (!address) {
    elements.professorRole.textContent = "Not connected";
    elements.professorRole.className = "role-badge muted";
    return;
  }

  if (account?.role === "PROFESSOR") {
    elements.professorRole.textContent = "Professor";
    elements.professorRole.className = "role-badge professor";
    setStatus(elements.walletStatus, "Professor wallet connected.", "success");
    return;
  }

  elements.professorRole.textContent = account?.role ? account.role : "Unknown demo role";
  elements.professorRole.className = "role-badge warning";
  setStatus(elements.walletStatus, "This is not the seeded professor wallet. Publishing may be rejected by the backend.", "warning");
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

function renderAnnouncements(announcements) {
  if (announcements.length === 0) {
    elements.announcementsList.innerHTML = '<p class="empty-state">No announcements yet.</p>';
    elements.ackAnnouncementSelect.innerHTML = '<option value="">No announcements</option>';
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
        <div><dt>On-chain</dt><dd>${escapeHtml(announcement.onChainAnnouncementId ?? "N/A")}</dd></div>
        <div><dt>Hash</dt><dd class="hash-value" title="${escapeHtml(announcement.contentHash || "")}">${escapeHtml(shorten(announcement.contentHash))}</dd></div>
        <div><dt>Transaction</dt><dd class="hash-value" title="${escapeHtml(announcement.transactionHash || "")}">${escapeHtml(shorten(announcement.transactionHash))}</dd></div>
      </dl>
    </article>
  `).join("");

  elements.ackAnnouncementSelect.innerHTML = announcements.map((announcement) => {
    return `<option value="${escapeHtml(announcement.id)}">#${escapeHtml(announcement.id)} ${escapeHtml(announcement.category)} (${escapeHtml(announcement.targetGroup)})</option>`;
  }).join("");
}

function renderDocuments(documents) {
  if (documents.length === 0) {
    elements.documentsList.innerHTML = '<p class="empty-state">No documents yet.</p>';
    return;
  }

  elements.documentsList.innerHTML = documents.map((document) => `
    <article class="record-card">
      <div class="record-header">
        <div class="record-title">
          <span class="badge badge-violet">Document #${escapeHtml(document.id)}</span>
          <strong>${escapeHtml(document.originalName)}</strong>
          <div class="record-badges">
            <span class="badge badge-blue">${escapeHtml(document.targetGroup)}</span>
            <span class="badge badge-green">Registered</span>
          </div>
        </div>
      </div>
      <dl class="compact-details">
        <div><dt>ID</dt><dd>${escapeHtml(document.id)}</dd></div>
        <div><dt>On-chain</dt><dd>${escapeHtml(document.onChainDocumentId ?? "N/A")}</dd></div>
        <div><dt>Hash</dt><dd class="hash-value" title="${escapeHtml(document.fileHash || "")}">${escapeHtml(shorten(document.fileHash))}</dd></div>
        <div><dt>Transaction</dt><dd class="hash-value" title="${escapeHtml(document.transactionHash || "")}">${escapeHtml(shorten(document.transactionHash))}</dd></div>
      </dl>
    </article>
  `).join("");
}

async function loadRecords() {
  try {
    const [announcementsResponse, documentsResponse] = await Promise.all([
      getAnnouncements(),
      getDocuments()
    ]);

    state.announcements = announcementsResponse.announcements || [];
    renderAnnouncements(state.announcements);
    renderDocuments(documentsResponse.documents || []);
  } catch (error) {
    elements.announcementsList.innerHTML = "";
    elements.documentsList.innerHTML = "";
    setStatus(elements.ackStatus, error.message, "error");
  }
}

async function handlePublishAnnouncement(event) {
  event.preventDefault();
  const submitButton = elements.publishAnnouncementForm.querySelector('button[type="submit"]');

  try {
    requireWallet();

    const content = elements.announcementContent.value.trim();

    if (!content) {
      throw new Error("Announcement content is required.");
    }

    setButtonLoading(submitButton, true, "Publishing...");
    setStatus(elements.publishStatus, "Publishing announcement...");
    const response = await publishAnnouncement({
      publisherAddress: state.walletAddress,
      content,
      category: elements.announcementCategory.value,
      targetGroup: elements.announcementTargetGroup.value
    });

    setStatus(
      elements.publishStatus,
      `Published announcement #${response.localAnnouncementId}. Transaction: ${shorten(response.transactionHash)}`,
      "success"
    );
    elements.publishAnnouncementForm.reset();
    await loadRecords();
  } catch (error) {
    setStatus(elements.publishStatus, error.message, "error");
  } finally {
    setButtonLoading(submitButton, false);
  }
}

async function handleUploadDocument(event) {
  event.preventDefault();
  const submitButton = elements.uploadDocumentForm.querySelector('button[type="submit"]');

  try {
    requireWallet();

    const file = elements.documentFile.files[0];

    if (file === undefined) {
      throw new Error("Choose a document first.");
    }

    const formData = new FormData();
    formData.append("uploaderAddress", state.walletAddress);
    formData.append("targetGroup", elements.documentTargetGroup.value);
    formData.append("file", file);

    setButtonLoading(submitButton, true, "Registering...");
    setStatus(elements.uploadStatus, "Uploading and registering document...");
    const response = await uploadDocument(formData);
    setStatus(
      elements.uploadStatus,
      `Registered document #${response.localDocumentId}. Hash: ${shorten(response.fileHash)}`,
      "success"
    );
    elements.uploadDocumentForm.reset();
    await loadRecords();
  } catch (error) {
    setStatus(elements.uploadStatus, error.message, "error");
  } finally {
    setButtonLoading(submitButton, false);
  }
}

async function loadAcknowledgments() {
  try {
    const announcementId = elements.ackAnnouncementSelect.value;

    if (!announcementId) {
      throw new Error("Select an announcement first.");
    }

    setStatus(elements.ackStatus, "Loading acknowledgment status...");
    const response = await getAcknowledgmentStatuses(announcementId);
    const rows = response.acknowledgments.map((item) => `
      <tr>
        <td>${escapeHtml(item.studentAddress)}</td>
        <td>${escapeHtml(item.group)}</td>
        <td><span class="${item.hasAcknowledged ? "status-pill success" : "status-pill muted-pill"}">${item.hasAcknowledged ? "Acknowledged" : "Not acknowledged"}</span></td>
        <td>${escapeHtml(item.timestampIso || "-")}</td>
      </tr>
    `).join("");

    elements.acknowledgmentsList.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Student</th>
            <th>Group</th>
            <th>Acknowledged</th>
            <th>Timestamp</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
    setStatus(elements.ackStatus, "Acknowledgment status loaded.", "success");
  } catch (error) {
    elements.acknowledgmentsList.innerHTML = "";
    setStatus(elements.ackStatus, error.message, "error");
  }
}

async function initializeWalletFromBrowser() {
  const account = await getCurrentAccount();

  if (account) {
    state.walletAddress = account;
    showWalletAddress(elements.walletAddress, account);
    updateWalletChip(account);
    renderProfessorRoleState(account);
  }

  await loadRecords();
}

elements.connectWalletButton.addEventListener("click", async () => {
  try {
    setStatus(elements.walletStatus, "Connecting wallet...");
    state.walletAddress = await connectWallet();
    showWalletAddress(elements.walletAddress, state.walletAddress);
    updateWalletChip(state.walletAddress);
    renderProfessorRoleState(state.walletAddress);
  } catch (error) {
    setStatus(elements.walletStatus, error.message, "error");
  }
});

elements.publishAnnouncementForm.addEventListener("submit", handlePublishAnnouncement);
elements.uploadDocumentForm.addEventListener("submit", handleUploadDocument);
elements.refreshRecordsButton.addEventListener("click", loadRecords);
elements.loadAcknowledgmentsButton.addEventListener("click", loadAcknowledgments);

onAccountChange((account) => {
  state.walletAddress = account;
  showWalletAddress(elements.walletAddress, account);
  updateWalletChip(account);
  renderProfessorRoleState(account);
});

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

initializeWalletFromBrowser();
updateWalletChip("");
renderProfessorRoleState("");
