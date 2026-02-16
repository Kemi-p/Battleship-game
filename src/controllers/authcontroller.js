import { authenticate } from "../services/services.js";
import { loadView } from "./viewcontroller.js";
import { updateStatus } from "../utils/status.js";
import { initLobbyController } from "./lobbycontroller.js";

let authListenerAttached = false; // ✅ Prevent duplicate listeners

export function initAuthController() {
  console.log("🎯 Auth controller initialized");
  
  const loginBtn = document.getElementById("auth-login-btn");
  const regBtn = document.getElementById("auth-register-btn");

  if (!loginBtn) throw new Error("Missing #auth-login-btn");
  if (!regBtn) throw new Error("Missing #auth-register-btn");

  loginBtn.addEventListener("click", handleLogin);
  regBtn.addEventListener("click", handleRegister);
  
  // Only attach auth listener once
  if (!authListenerAttached) {
    setupAuthListener();
    authListenerAttached = true;
  }
}

function setupAuthListener() {
  console.log("🎯 Setting up auth-success listener");
  
  window.addEventListener("auth-success", (event) => {
    console.log("🎯 Auth success event received!");
    console.log("🎯 Event detail (username):", event.detail);
    
    const username = event.detail;
    
    if (!username) {
      console.error("❌ Auth success but no username in event.detail");
      updateStatus("Login succeeded but username missing");
      return;
    }
    
    console.log("✅ Loading lobby for user:", username);
    
    // Load view first
    loadView("lobby");
    
    // Then init controller with username
    initLobbyController(username);
  });
  
  window.addEventListener("auth-error", (event) => {
    console.log("❌ Auth error event received:", event.detail);
    updateStatus(event.detail || "Authentication failed");
  });
}

function handleLogin() {
  const usernameInput = document.getElementById("auth-username");
  const passwordInput = document.getElementById("auth-password");

  if (!usernameInput || !passwordInput) {
    throw new Error("Missing auth input fields");
  }

  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  if (!username || !password) {
    updateStatus("Username and password required");
    return;
  }

  console.log("🔐 Attempting login for:", username);
  updateStatus("Logging in...");
  authenticate(username, password, false);
}

function handleRegister() {
  const usernameInput = document.getElementById("auth-username");
  const passwordInput = document.getElementById("auth-password");

  if (!usernameInput || !passwordInput) {
    throw new Error("Missing auth input fields");
  }

  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  if (!username || !password) {
    updateStatus("Username and password required");
    return;
  }

  console.log("📝 Attempting register for:", username);
  updateStatus("Registering...");
  authenticate(username, password, true);
}