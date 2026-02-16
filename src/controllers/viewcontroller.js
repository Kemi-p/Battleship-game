import authView from "../views/auth.html?raw";
import lobbyView from "../views/lobby.html?raw";
import gameView from "../views/game.html?raw";

import { initAuthController } from "./authcontroller.js";
import { initLobbyController } from "./lobbycontroller.js";
import { initGameController } from "./gamecontroller.js";

export function loadView(viewName, ...args) { // ✅ Accept additional arguments
  let html = "";

  if (viewName === "auth") html = authView;
  else if (viewName === "lobby") html = lobbyView;
  else if (viewName === "game") html = gameView;

  document.getElementById("app").innerHTML = html;

  // Move to the correct controller
  if (viewName === "auth") initAuthController();
  if (viewName === "lobby") initLobbyController(...args); // ✅ Pass args to lobby
  if (viewName === "game") initGameController(...args); // ✅ Pass args to game
}