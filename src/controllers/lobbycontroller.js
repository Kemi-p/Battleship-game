import {
  listPlayers,
  disconnect,
  sendInvite,
  acceptInvite,
} from "../services/services.js";

import { loadView } from "./viewcontroller.js";
import { initGameController } from "./gamecontroller.js";

let currentInviteId = null;
let currentUsername = null;

/* ─────────────────────────────────────────────── */
/* INIT */
/* ─────────────────────────────────────────────── */

export function initLobbyController(username) {
  console.log("🎯 Lobby controller init called with:", username);
  
  currentUsername = username;
  
  console.log("🎯 Current username set to:", currentUsername);
  
  if (!currentUsername) {
    console.error("❌ CRITICAL: No username available in lobby!");
    updateStatus("ERROR: Username not set. Please try logging in again.");
    return;
  }
  
  // Update UI with username
  const userDisplay = document.getElementById("current-user");
  if (userDisplay) {
    userDisplay.textContent = currentUsername;
  }

  attachLobbyUIListeners();
  attachServerListeners();

  // Auto refresh player list on load
  listPlayers();
  
  console.log("✅ Lobby initialized for user:", currentUsername);
}

/* ─────────────────────────────────────────────── */
/* UI LISTENERS */
/* ─────────────────────────────────────────────── */

function attachLobbyUIListeners() {
  const refreshBtn = document.getElementById("refresh-players-btn");
  if (refreshBtn) {
    refreshBtn.addEventListener("click", handleRefreshPlayers);
  }

  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", handleLogout);
  }

  const acceptBtn = document.getElementById("accept-invite-btn");
  if (acceptBtn) {
    acceptBtn.addEventListener("click", handleAcceptInvite);
  }

  const declineBtn = document.getElementById("decline-invite-btn");
  if (declineBtn) {
    declineBtn.addEventListener("click", handleDeclineInvite);
  }
  
  // Debug button
  const debugBtn = document.getElementById("debug-start-game");
  if (debugBtn) {
    debugBtn.addEventListener("click", () => {
      console.log("🐛 Debug: Forcing game view load");
      loadView("game");
      initGameController();
    });
  }
}

/* ─────────────────────────────────────────────── */
/* UI HANDLERS */
/* ─────────────────────────────────────────────── */

function handleRefreshPlayers() {
  listPlayers();
  updateStatus("Refreshing players...");
}

function handleLogout() {
  disconnect();
  currentUsername = null;
  loadView("auth");
}

function handleAcceptInvite() {
  if (!currentInviteId) {
    updateStatus("No invite to accept");
    return;
  }

  console.log("✅ Accepting invite:", currentInviteId);
  acceptInvite(currentInviteId);

  const notif = document.getElementById("invite-notification");
  if (notif) {
    notif.style.display = "none";
  }
  
  updateStatus("Invite accepted — waiting for game start...");
  currentInviteId = null;
}

function handleDeclineInvite() {
  const notif = document.getElementById("invite-notification");
  if (notif) {
    notif.style.display = "none";
  }
  
  updateStatus("Invite declined");
  currentInviteId = null;
}

/* ─────────────────────────────────────────────── */
/* SERVER EVENT LISTENERS */
/* ─────────────────────────────────────────────── */

function attachServerListeners() {
  console.log("🎯 Attaching server listeners in lobby");
  
  // Remove any existing listeners first to avoid duplicates
  window.removeEventListener("player-list-updated", handlePlayerListUpdated);
  window.removeEventListener("invite-received", handleInviteReceived);
  window.removeEventListener("game-start", handleGameStart);
  window.removeEventListener("invite-sent", handleInviteSent);
  
  // Add listeners
  window.addEventListener("player-list-updated", handlePlayerListUpdated);
  window.addEventListener("invite-received", handleInviteReceived);
  window.addEventListener("game-start", handleGameStart);
  window.addEventListener("invite-sent", handleInviteSent);
  
  console.log("✅ Server listeners attached");
}

/* ─────────────────────────────────────────────── */
/* SERVER HANDLERS */
/* ─────────────────────────────────────────────── */

function handlePlayerListUpdated(event) {
  const players = event.detail || [];
  
  console.log("👥 Player list received:", players);
  console.log("🎯 Current username:", currentUsername);

  const listContainer = document.getElementById("player-list");
  if (!listContainer) {
    console.error("❌ Missing #player-list");
    return;
  }

  listContainer.innerHTML = "";

  const otherPlayers = players.filter(
    (p) => p.username && p.username !== currentUsername
  );
  
  console.log("👥 Other players:", otherPlayers);

  if (otherPlayers.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.textContent = "No other players online right now";
    emptyItem.style.color = "#ff9999";
    listContainer.appendChild(emptyItem);
    return;
  }

  otherPlayers.forEach((player) => {
    const item = document.createElement("li");
    item.textContent = player.username;
    item.style.cursor = "pointer";
    item.style.padding = "0.8rem 1rem";
    item.style.borderBottom = "1px solid #ffb3d9";

    item.addEventListener("click", () => {
      const confirmed = confirm(`Send invite to ${player.username}?`);

      if (confirmed) {
        sendInvite(player.username);
        updateStatus(`Invite sent to ${player.username}...`);
      }
    });

    listContainer.appendChild(item);
  });
}

function handleInviteReceived(event) {
  const { from, inviteId } = event.detail;
  
  console.log("📨 Invite received from:", from, "ID:", inviteId);

  const box = document.getElementById("invite-notification");
  const fromText = document.getElementById("invite-from");

  if (!box || !fromText) {
    console.error("❌ Missing invite notification elements");
    return;
  }

  fromText.textContent = from;
  box.style.display = "block";

  currentInviteId = inviteId;
  updateStatus(`${from} wants to play!`);
}

function handleInviteSent(event) {
  console.log("📤 Invite sent successfully:", event.detail);
  updateStatus("Invite sent! Waiting for response...");
}

function handleGameStart(event) {
  console.log("🎮 GAME START EVENT RECEIVED!");
  console.log("🎮 Game data:", event.detail);
  
  // Update status to show game is starting
  const gameStatus = document.getElementById("game-status");
  if (gameStatus) {
    gameStatus.textContent = "Game starting!";
    gameStatus.style.display = "block";
  }
  
  updateStatus("Starting game...");
  
  // Give a brief moment for user to see the message
  setTimeout(() => {
    console.log("🎮 Transitioning to game view...");
    loadView("game");
    
    // Pass game data to controller if needed
    setTimeout(() => {
      initGameController(event.detail);
    }, 100);
  }, 1000);
}

/* ─────────────────────────────────────────────── */
/* STATUS HELPER */
/* ─────────────────────────────────────────────── */

function updateStatus(message) {
  const statusEl =
    document.getElementById("lobby-status") ||
    document.getElementById("auth-status") ||
    document.getElementById("statusMessage");

  if (statusEl) {
    statusEl.textContent = message;
  }
  
  console.log("📢 Status:", message);
}