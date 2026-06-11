import { getHealth } from "./api.js";
import { DEMO_ACCOUNTS } from "./config.js";
import {
  connectWallet,
  getCurrentAccount,
  onAccountChange,
  showWalletAddress
} from "./wallet.js";

const state = {
  walletAddress: ""
};

const elements = {
  connectWalletButton: document.querySelector("#connectWalletButton"),
  topbarWalletStatus: document.querySelector("#topbarWalletStatus"),
  walletAddress: document.querySelector("#walletAddress"),
  adminRole: document.querySelector("#adminRole"),
  walletStatus: document.querySelector("#walletStatus"),
  checkBackendButton: document.querySelector("#checkBackendButton"),
  backendStatus: document.querySelector("#backendStatus"),
  demoAccountsTable: document.querySelector("#demoAccountsTable")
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

function shorten(value, start = 6, end = 4) {
  if (!value) {
    return "Not connected";
  }

  return `${value.slice(0, start)}...${value.slice(-end)}`;
}

function updateWalletChip(address) {
  if (elements.topbarWalletStatus === null) {
    return;
  }

  elements.topbarWalletStatus.textContent = address ? `Connected ${shorten(address)}` : "Wallet disconnected";
  elements.topbarWalletStatus.className = `wallet-chip ${address ? "connected" : ""}`.trim();
}

function getDemoAccount(address) {
  if (!address) {
    return null;
  }

  return DEMO_ACCOUNTS.find((account) => {
    return account.walletAddress.toLowerCase() === address.toLowerCase();
  }) || null;
}

function renderAdminRoleState(address) {
  if (elements.adminRole === null) {
    return;
  }

  const account = getDemoAccount(address);

  if (!address) {
    elements.adminRole.textContent = "Not connected";
    elements.adminRole.className = "role-badge muted";
    return;
  }

  elements.adminRole.textContent = account
    ? `${account.role}${account.group && account.group !== "NONE" ? ` / ${account.group}` : ""}`
    : "Unknown demo role";
  elements.adminRole.className = account?.role === "ADMIN"
    ? "role-badge admin"
    : account?.role === "PROFESSOR"
      ? "role-badge professor"
      : account?.role === "STUDENT"
        ? "role-badge student"
        : "role-badge warning";
}

function renderDemoAccounts() {
  const rows = DEMO_ACCOUNTS.map((account) => `
    <tr>
      <td>${escapeHtml(account.label)}</td>
      <td class="mono">${escapeHtml(account.walletAddress)}</td>
      <td><span class="badge ${account.role === "STUDENT" ? "badge-blue" : account.role === "PROFESSOR" ? "badge-violet" : "badge-green"}">${escapeHtml(account.role)}</span></td>
      <td><span class="badge badge-violet">${escapeHtml(account.group)}</span></td>
    </tr>
  `).join("");

  elements.demoAccountsTable.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Account</th>
          <th>Wallet</th>
          <th>Role</th>
          <th>Group</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

async function checkBackend() {
  try {
    setStatus(elements.backendStatus, "Checking backend...");
    const response = await getHealth();
    setStatus(elements.backendStatus, response.message, "success");
  } catch (error) {
    setStatus(elements.backendStatus, error.message, "error");
  }
}

async function initializeWalletFromBrowser() {
  const account = await getCurrentAccount();

  if (account) {
    state.walletAddress = account;
    showWalletAddress(elements.walletAddress, account);
    updateWalletChip(account);
    renderAdminRoleState(account);
    setStatus(elements.walletStatus, "Wallet connected.", "success");
  }
}

elements.connectWalletButton.addEventListener("click", async () => {
  try {
    setStatus(elements.walletStatus, "Connecting wallet...");
    state.walletAddress = await connectWallet();
    showWalletAddress(elements.walletAddress, state.walletAddress);
    updateWalletChip(state.walletAddress);
    renderAdminRoleState(state.walletAddress);
    setStatus(elements.walletStatus, "Wallet connected.", "success");
  } catch (error) {
    setStatus(elements.walletStatus, error.message, "error");
  }
});

elements.checkBackendButton.addEventListener("click", checkBackend);

onAccountChange((account) => {
  state.walletAddress = account;
  showWalletAddress(elements.walletAddress, account);
  updateWalletChip(account);
  renderAdminRoleState(account);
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

renderDemoAccounts();
initializeWalletFromBrowser();
updateWalletChip("");
renderAdminRoleState("");
