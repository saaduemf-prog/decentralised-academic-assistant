let currentAccount = "";

function hasEthereumProvider() {
  return typeof window !== "undefined" && window.ethereum !== undefined;
}

export async function connectWallet() {
  if (!hasEthereumProvider()) {
    throw new Error("MetaMask is not available in this browser.");
  }

  const accounts = await window.ethereum.request({
    method: "eth_requestAccounts"
  });

  currentAccount = accounts[0] || "";
  return currentAccount;
}

export async function getCurrentAccount() {
  if (!hasEthereumProvider()) {
    return "";
  }

  const accounts = await window.ethereum.request({
    method: "eth_accounts"
  });

  currentAccount = accounts[0] || "";
  return currentAccount;
}

export function showWalletAddress(element, address) {
  if (element === null) {
    return;
  }

  element.textContent = address ? shortenAddress(address) : "Not connected";
  element.title = address ? `${address} - click to copy wallet address` : "";
  element.classList.toggle("copyable", Boolean(address));
  element.dataset.copyValue = address || "";
}

export function shortenAddress(address) {
  if (!address) {
    return "Not connected";
  }

  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function onAccountChange(callback) {
  if (!hasEthereumProvider()) {
    return;
  }

  window.ethereum.on("accountsChanged", (accounts) => {
    currentAccount = accounts[0] || "";
    callback(currentAccount);
  });
}
