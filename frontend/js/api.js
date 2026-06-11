import { API_BASE_URL } from "./config.js";

async function parseResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message = typeof payload === "object"
      ? payload.error || payload.message || "Request failed"
      : payload || "Request failed";
    throw new Error(message);
  }

  return payload;
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, options);
  return parseResponse(response);
}

async function requestJson(path, data) {
  return request(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(data)
  });
}

export function getHealth() {
  return request("/health");
}

export function getAnnouncements(walletAddress) {
  const query = walletAddress ? `?walletAddress=${encodeURIComponent(walletAddress)}` : "";
  return request(`/announcements${query}`);
}

export function publishAnnouncement(data) {
  return requestJson("/announcements", data);
}

export function getAnnouncement(id) {
  return request(`/announcements/${encodeURIComponent(id)}`);
}

export function verifyAnnouncement(id) {
  return request(`/announcements/${encodeURIComponent(id)}/verify`, {
    method: "POST"
  });
}

export function uploadDocument(formData) {
  return request("/documents/upload", {
    method: "POST",
    body: formData
  });
}

export function verifyDocument(formData) {
  return request("/documents/verify", {
    method: "POST",
    body: formData
  });
}

export function getDocuments(walletAddress) {
  const query = walletAddress ? `?walletAddress=${encodeURIComponent(walletAddress)}` : "";
  return request(`/documents${query}`);
}

export function askAI(data) {
  return requestJson("/ai/ask", data);
}

export function acknowledgeAnnouncement(announcementId, data) {
  return requestJson(`/acknowledgments/${encodeURIComponent(announcementId)}`, data);
}

export function getAcknowledgment(announcementId, studentAddress) {
  return request(
    `/acknowledgments/${encodeURIComponent(announcementId)}/${encodeURIComponent(studentAddress)}`
  );
}

export function getAcknowledgmentStatuses(announcementId) {
  return request(`/acknowledgments/${encodeURIComponent(announcementId)}`);
}
