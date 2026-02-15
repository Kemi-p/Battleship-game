import "./styles/main.scss";

import {
  gridSize,
  rowLetters,
  shipTypes,
  isShipAlreadyPlaced,
  canPlaceShip,
  createShip,
  generateRandomEnemyShips,
  areAllShipsPlaced,
  posToCoord,
  coordToPos,
} from "./modules/shipUtils.js";

import { createGrid, addBoardLabels } from "./modules/boardUI.js";

import {
  connect,
  authenticate,
  listPlayers,
  disconnect,
  sendInvite,
  acceptInvite,
  placeShips,
  shoot,
} from "./services/services.js";

import authView from "./views/auth.html?raw";
import lobbyView from "./views/lobby.html?raw";
import gameView from "./views/game.html?raw";

// Sound effects
const hitSound = new Audio("/sounds/hit.mp3");
const missSound = new Audio("/sounds/miss.mp3");
hitSound.volume = 0.5;
missSound.volume = 0.5;

// Game state
let selectedShipType = "carrier";
let selectedOrientation = "horizontal";
let playerShips = [];
let shotsFired = new Set();
let currentUsername = null;
let currentGameId = null;
let currentInviteId = null;
let statusMessageElem = null;
let gameMessageElem = null;
let isSinglePlayer = false;
let isMyTurn = false;
let opponentUsername = "Opponent";

// Helpers
function updateStatus(message) {
  const possibleEls = [
    document.getElementById("auth-status"),
    document.getElementById("lobby-status"),
    document.getElementById("statusMessage"),
  ];
  const el = possibleEls.find((e) => e !== null);
  if (el) {
    el.textContent = message;
  } else {
    console.log("[STATUS]", message);
  }
}

function loadView(viewName) {
  let html = "";
  if (viewName === "auth") html = authView;
  else if (viewName === "lobby") html = lobbyView;
  else if (viewName === "game") html = gameView;
  else {
    html = "<p>View not found</p>";
  }
  document.getElementById("app").innerHTML = html;
  attachViewListeners(viewName);
}

function attachViewListeners(view) {
  if (view === "auth") {
    const loginBtn = document.getElementById("auth-login-btn");
    if (loginBtn) loginBtn.addEventListener("click", handleLogin);

    const regBtn = document.getElementById("auth-register-btn");
    if (regBtn) regBtn.addEventListener("click", handleRegister);

    const skipBtn = document.getElementById("skip-auth");
    if (skipBtn) {
      skipBtn.addEventListener("click", () => {
        isSinglePlayer = true;
        loadView("game");
      });
    }
  }

  if (view === "lobby") {
    const refreshBtn = document.getElementById("refresh-players-btn");
    if (refreshBtn) {
      refreshBtn.addEventListener("click", () => {
        listPlayers();
        updateStatus("Refreshing players...");
        console.log("[Lobby] Manual refresh requested");
      });
    }

    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        disconnect();
        loadView("auth");
      });
    }

    const acceptBtn = document.getElementById("accept-invite-btn");
    if (acceptBtn) {
      acceptBtn.addEventListener("click", () => {
        if (currentInviteId) {
          acceptInvite(currentInviteId);
          const notif = document.getElementById("invite-notification");
          if (notif) notif.style.display = "none";
          updateStatus("Invite accepted — waiting for game start...");
          currentInviteId = null;
        }
      });
    }

    const declineBtn = document.getElementById("decline-invite-btn");
    if (declineBtn) {
      declineBtn.addEventListener("click", () => {
        const notif = document.getElementById("invite-notification");
        if (notif) notif.style.display = "none";
        updateStatus("Invite declined");
        currentInviteId = null;
      });
    }
  }

  if (view === "game") {
    //console.log('[DEBUG] Initializing game view');
    initializeGame();

    const readyBtn = document.getElementById("ready-btn");
    if (readyBtn) {
      readyBtn.addEventListener("click", () => {
        if (isSinglePlayer) return;

        if (!areAllShipsPlaced(playerShips)) {
          updateStatus("Place all ships first!");
          return;
        }

        const shipsToSend = playerShips.map((ship) => {
          const startPos = ship.positions[0];
          const isHorizontal = ship.positions.every(
            (p, i) =>
              i === 0 ||
              (p.row === startPos.row && p.column === startPos.column + i),
          );
          return {
            type: ship.type,
            start: posToCoord(startPos.row, startPos.column),
            orientation: isHorizontal ? "horizontal" : "vertical",
          };
        });

        placeShips(shipsToSend);
        updateStatus("Ships submitted — waiting for opponent...");

        const section = document.querySelector(".deployment-section");
        if (section) section.style.pointerEvents = "none";

        if (readyBtn) readyBtn.disabled = true;
      });
    }
  }
}

// Auth handlers
function handleLogin() {
  const username = document.getElementById("auth-username")?.value.trim();
  const password = document.getElementById("auth-password")?.value;
  if (!username || !password)
    return updateStatus("Username and password required");
  updateStatus("Logging in...");
  authenticate(username, password, false);
}

function handleRegister() {
  const username = document.getElementById("auth-username")?.value.trim();
  const password = document.getElementById("auth-password")?.value;
  if (!username || !password)
    return updateStatus("Username and password required");
  updateStatus("Registering...");
  authenticate(username, password, true);
}

function initializeGame() {
  createGrid("playerGrid");
  createGrid("enemyGrid");
  addBoardLabels();

  if (isSinglePlayer) {
    // enemyShips = generateRandomEnemyShips();  // uncomment if you want offline mode
    const readyBtn = document.getElementById("ready-btn");
    if (readyBtn) readyBtn.style.display = "none";
    isMyTurn = true;
  }

  setupPlayerBoardEvents();
  setupEnemyBoardEvents();

  const shipSelect = document.getElementById("shipSelect");
  if (shipSelect)
    shipSelect.addEventListener(
      "change",
      (e) => (selectedShipType = e.target.value),
    );

  const orientSelect = document.getElementById("orientationSelect");
  if (orientSelect)
    orientSelect.addEventListener(
      "change",
      (e) => (selectedOrientation = e.target.value),
    );

  const resetBtn = document.getElementById("resetButton");
  if (resetBtn) resetBtn.addEventListener("click", resetPlayerShips);

  const randomBtn = document.getElementById("fireRandomBtn");
  if (randomBtn) randomBtn.addEventListener("click", fireRandomShot);

  statusMessageElem = document.getElementById("statusMessage");
  gameMessageElem = document.getElementById("gameMessage");

  if (statusMessageElem) {
    statusMessageElem.textContent =
      "Select ship type & orientation, click on your board to place.";
  }
}

function resetPlayerShips() {
  document
    .querySelectorAll("#playerGrid .tile")
    .forEach((tile) => (tile.className = "tile"));
  playerShips = [];

  const select = document.getElementById("shipSelect");
  if (select) {
    Array.from(select.options).forEach((opt) => {
      const type = opt.value;
      opt.disabled = false;
      opt.textContent = `${shipTypes[type].name} (${shipTypes[type].length} tiles)`;
    });
  }

  if (statusMessageElem) {
    statusMessageElem.textContent =
      "Select ship & orientation, click your board to place.";
  }
}

function setupPlayerBoardEvents() {
  document.querySelectorAll("#playerGrid .tile").forEach((tile) => {
    tile.addEventListener("click", () => {
      const row = parseInt(tile.dataset.row);
      const col = parseInt(tile.dataset.column);

      if (isShipAlreadyPlaced(selectedShipType, playerShips)) {
        if (statusMessageElem)
          statusMessageElem.textContent = `${shipTypes[selectedShipType].name} already placed!`;
        return;
      }

      const horizontal = selectedOrientation === "horizontal";

      if (canPlaceShip(row, col, selectedShipType, horizontal, playerShips)) {
        const ship = createShip(row, col, selectedShipType, horizontal);
        playerShips.push(ship);

        ship.positions.forEach((pos) => {
          const t = document.querySelector(
            `#playerGrid .tile[data-row="${pos.row}"][data-column="${pos.column}"]`,
          );
          if (t) t.classList.add(selectedShipType);
        });

        disableShipInDropdown(selectedShipType);
        if (statusMessageElem)
          statusMessageElem.textContent = `${shipTypes[selectedShipType].name} placed!`;
      } else {
        if (statusMessageElem)
          statusMessageElem.textContent =
            "Cannot place — out of bounds or overlap.";
      }
    });
  });
}

function disableShipInDropdown(shipType) {
  const select = document.getElementById("shipSelect");
  if (!select) return;
  for (const option of select.options) {
    if (option.value === shipType) {
      option.disabled = true;
      option.textContent = `${shipTypes[shipType].name} (placed)`;
      break;
    }
  }
}

function setupEnemyBoardEvents() {
  document.querySelectorAll("#enemyGrid .tile").forEach((tile) => {
    tile.addEventListener("click", () => {
      if (!isMyTurn && !isSinglePlayer) {
        if (gameMessageElem) gameMessageElem.textContent = "Not your turn yet.";
        return;
      }

      const row = parseInt(tile.dataset.row);
      const col = parseInt(tile.dataset.column);
      const key = `${row}-${col}`;
      if (shotsFired.has(key)) return;
      shotsFired.add(key);

      const coord = posToCoord(row, col);
      shoot(coord);
      if (gameMessageElem) gameMessageElem.textContent = `Fired at ${coord}...`;
    });
  });
}

function fireRandomShot() {
  if (shotsFired.size >= gridSize * gridSize) {
    if (gameMessageElem) gameMessageElem.textContent = "No valid targets left!";
    return;
  }
  let attempts = 0;
  while (attempts < 300) {
    const r = Math.floor(Math.random() * gridSize);
    const c = Math.floor(Math.random() * gridSize);
    const key = `${r}-${c}`;
    if (!shotsFired.has(key)) {
      const tile = document.querySelector(
        `#enemyGrid .tile[data-row="${r}"][data-column="${c}"]`,
      );
      if (tile) tile.click();
      return;
    }
    attempts++;
  }
  if (gameMessageElem)
    gameMessageElem.textContent = "Could not find valid target";
}

// ───────────────────────────────────────────────
// Event listeners from server

window.addEventListener("auth-success", (event) => {
  currentUsername = event.detail;
  loadView("lobby");

  const userDisplay = document.getElementById("current-user");
  if (userDisplay) userDisplay.textContent = currentUsername;

  // Wait until lobby DOM is fully painted + attached
  setTimeout(() => {
    console.log("[Lobby] Automatically refreshing player list");
    listPlayers();
  }, 300); // ← was 400, 300 is usually fine
});

window.addEventListener("player-list-updated", (event) => {
  const players = event.detail || [];
  console.log("[PLAYER LIST RECEIVED]", players);

  const listContainer = document.getElementById("player-list");
  if (!listContainer) {
    console.error("Cannot find #player-list element!");
    return;
  }

  listContainer.innerHTML = "";

  // Filter out ourselves and any invalid entries
  const otherPlayers = players.filter(
    (p) => p?.username && p.username !== currentUsername,
  );

  if (otherPlayers.length === 0) {
    listContainer.innerHTML =
      '<li style="color:#ff9999;">No other players online right now </li>';

    // Removed the problematic line that caused the syntax error:
    // document.querySelector('#online-count')?.textContent = '1 player online'; // you

    // If you still have an #online-count element and want to show something:
    // document.querySelector('#online-count')?.textContent = '1 player online (only you)';
    // ↑ but commented out for now — uncomment only if you have that element

    return;
  }

  // Optional: update online count if you have an element with id="online-count"
  // const countEl = document.querySelector('#online-count');
  // if (countEl) {
  //   countEl.textContent = `${players.length} players online`;
  // }

  otherPlayers.forEach((p) => {
    const item = document.createElement("li");
    item.textContent = p.username;
    item.style.cursor = "pointer";
    item.style.padding = "0.8rem 1rem";
    item.style.borderBottom = "1px solid #ffb3d9";
    item.style.transition = "background 0.2s";

    item.addEventListener("mouseenter", () => {
      item.style.background = "rgba(255, 179, 217, 0.15)";
    });
    item.addEventListener("mouseleave", () => {
      item.style.background = "";
    });

    item.addEventListener("click", () => {
      if (confirm(`Send invite to ${p.username}?`)) {
        sendInvite(p.username);
        updateStatus(`Invite sent to ${p.username}...`);
      }
    });

    listContainer.appendChild(item);
  });
});
window.addEventListener("invite-received", (event) => {
  const { from, inviteId } = event.detail;
  const box = document.getElementById("invite-notification");
  if (box) {
    document.getElementById("invite-from").textContent = from;
    box.style.display = "block";
    currentInviteId = inviteId;
  }
});

window.addEventListener("game-start", (e) => {
  const msg = e.detail;
  loadView("game");
  isMyTurn = false;
  opponentUsername = msg.opponent || "Opponent";

  // ... title update ...

  updateStatus("Game started — place your ships!");
  if (gameMessageElem) {
    gameMessageElem.textContent = "Place all your ships and click Ready";
  }

  // Make sure enemy board looks non-interactive
  d; //ocument.querySelector('#enemyGrid')?.classList.add('disabled', 'waiting');
});

window.addEventListener("shot-result", (e) => {
  const msg = e.detail;
  const { row, column } = coordToPos(msg.coordinate);
  const tile = document.querySelector(
    `#enemyGrid .tile[data-row="${row}"][data-column="${column}"]`,
  );
  if (tile) tile.classList.add(msg.hit ? "hit" : "miss");

  if (gameMessageElem) {
    gameMessageElem.textContent = `${msg.coordinate}: ${msg.hit ? "HIT" : "MISS"}${msg.sunk ? ` — ${msg.sunk} sunk!` : ""}`;
  }
  if (msg.hit) hitSound.play();
  else missSound.play();
});

window.addEventListener("shot-fired", (e) => {
  const msg = e.detail;
  const { row, column } = coordToPos(msg.coordinate);
  const tile = document.querySelector(
    `#playerGrid .tile[data-row="${row}"][data-column="${column}"]`,
  );
  if (tile) {
    tile.classList.add("incoming");
    setTimeout(() => tile.classList.remove("incoming"), 1500);
  }
  updateStatus(`Opponent fired at ${msg.coordinate}`);
});

window.addEventListener("turn-change", (e) => {
  const msg = e.detail;
  isMyTurn = msg.currentTurn === currentUsername;
  if (gameMessageElem) {
    gameMessageElem.textContent = isMyTurn
      ? "Your turn — select target"
      : `Waiting for ${opponentUsername}`;
  }
});

window.addEventListener("ship-sunk", (e) => {
  const msg = e.detail;
  if (gameMessageElem)
    gameMessageElem.textContent += ` | ${msg.shipType} sunk!`;
});

window.addEventListener("game-over", (e) => {
  const msg = e.detail;
  if (gameMessageElem)
    gameMessageElem.textContent = `GAME OVER — Winner: ${msg.winner} (${msg.reason})`;
  document
    .querySelectorAll(".board")
    .forEach((b) => (b.style.pointerEvents = "none"));
});

window.addEventListener("opponent-disconnected", (e) => {
  updateStatus(
    `Opponent disconnected — waiting ${e.detail.timeout / 1000}s for reconnect...`,
  );
});

window.addEventListener("opponent-reconnected", () => {
  updateStatus("Opponent reconnected — game continues");
});

// Start the app
connect(updateStatus)
  .then(() => {
    console.log("[DEBUG] Connection established, loading auth view");
    loadView("auth");
  })
  .catch((err) => {
    console.error("[ERROR] Connection failed:", err);
    document.getElementById("app").innerHTML =
      `<p style="color:red;padding:3rem;">Cannot connect to server<br>${err.message}</p>`;
  });
