export function updateStatus(message) {
  const statusEl =
    document.getElementById("auth-status") ||
    document.getElementById("lobby-status") ||
    document.getElementById("statusMessage");

  if (statusEl) {
    statusEl.textContent = message;
  } else {
    console.log("[STATUS]", message);
  }
}
