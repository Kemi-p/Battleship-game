import "./styles/main.scss";
import { loadView } from "./controllers/viewcontroller.js";
import { initAuthController } from "./controllers/authcontroller.js";
import { initLobbyController } from "./controllers/lobbycontroller.js";
import { initGameController } from "./controllers/gamecontroller.js";
import "./components/BattleBoard.js"



export let currentUsername = null;

// Boot app
document.addEventListener("DOMContentLoaded", () => {
  loadView("auth");
  initAuthController();
});

function updateStatus(message) {
  const el =
    document.getElementById("auth-status") ||
    document.getElementById("lobby-status") ||
    document.getElementById("statusMessage");

  if (el) el.textContent = message;
}
