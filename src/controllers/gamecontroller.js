import {
  gridSize,
  shipTypes,
  isShipAlreadyPlaced,
  canPlaceShip,
  createShip,
  posToCoord,
  coordToPos,
  areAllShipsPlaced
} from "../modules/shipUtils.js";

import { createGrid, addBoardLabels } from "../modules/boardUI.js";
import { fireShot, placeShip } from "../services/services.js";

let selectedShipType = "carrier";
let selectedOrientation = "horizontal";
let playerShips = [];
let shotsFired = new Set();
let isMyTurn = false;
let statusMessageElem = null;
let gameMessageElem = null;


function initializeGame() {
  console.log("🎮 Initializing game...");
  
  // Wait for custom elements to be defined before creating grids
  customElements.whenDefined('battle-board').then(() => {
    console.log("✅ Battle board component ready");
    
    // Give the DOM a moment to render
    setTimeout(() => {
      console.log("Creating grids...");
      createGrid("playerGrid");
      createGrid("enemyGrid");
      addBoardLabels();
      
      console.log("Setting up board events...");
      setupPlayerBoardEvents();
      setupEnemyBoardEvents();
    }, 100);
  }).catch(err => {
    console.error("❌ Error waiting for battle-board:", err);
  });

  // Setup UI controls (these are in regular DOM)
  const shipSelect = document.getElementById("shipSelect");
  if (shipSelect) {
    shipSelect.addEventListener(
      "change",
      (e) => {
        selectedShipType = e.target.value;
        console.log("Ship type changed to:", selectedShipType);
      }
    );
  }

  const orientSelect = document.getElementById("orientationSelect");
  if (orientSelect) {
    orientSelect.addEventListener(
      "change",
      (e) => {
        selectedOrientation = e.target.value;
        console.log("Orientation changed to:", selectedOrientation);
      }
    );
  }

  const resetBtn = document.getElementById("resetButton");
  if (resetBtn) {
    resetBtn.addEventListener("click", resetPlayerShips);
  }

  const randomBtn = document.getElementById("fireRandomBtn");
  if (randomBtn) {
    randomBtn.addEventListener("click", fireRandomShot);
  }

  statusMessageElem = document.getElementById("statusMessage");
  gameMessageElem = document.getElementById("gameMessage");

  if (statusMessageElem) {
    statusMessageElem.textContent =
      "Select ship type & orientation, click on your board to place.";
  }
  
  console.log("✅ Game initialization complete");
}


function resetPlayerShips() {
  console.log("Resetting player ships...");
  
  // Find player grid in shadow DOM
  const boards = document.querySelectorAll('battle-board');
  for (const board of boards) {
    const playerGrid = board.shadowRoot?.getElementById('playerGrid');
    if (playerGrid) {
      playerGrid.querySelectorAll('.tile').forEach((tile) => {
        tile.className = 'tile';
      });
      break;
    }
  }
  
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
  
  console.log("✅ Ships reset");
}

function setupPlayerBoardEvents() {
  console.log("Setting up player board events...");
  
  // Find player grid tiles in shadow DOM
  const boards = document.querySelectorAll('battle-board');
  let tileCount = 0;
  
  for (const board of boards) {
    const playerGrid = board.shadowRoot?.getElementById('playerGrid');
    if (playerGrid) {
      const tiles = playerGrid.querySelectorAll('.tile');
      
      tiles.forEach((tile) => {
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
              const t = playerGrid.querySelector(
                `.tile[data-row="${pos.row}"][data-column="${pos.column}"]`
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
        tileCount++;
      });
      
      console.log(`✅ Added event listeners to ${tileCount} player tiles`);
      break;
    }
  }
}

function setupEnemyBoardEvents() {
  console.log("Setting up enemy board events...");
  
  // Find enemy grid tiles in shadow DOM
  const boards = document.querySelectorAll('battle-board');
  let tileCount = 0;
  
  for (const board of boards) {
    const enemyGrid = board.shadowRoot?.getElementById('enemyGrid');
    if (enemyGrid) {
      const tiles = enemyGrid.querySelectorAll('.tile');
      
      tiles.forEach((tile) => {
        tile.addEventListener("click", () => {
          if (!isMyTurn) {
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
        tileCount++;
      });
      
      console.log(`✅ Added event listeners to ${tileCount} enemy tiles`);
      break;
    }
  }
}

function disableShipInDropdown(shipType) {
  const select = document.getElementById("shipSelect");
  if (!select) return;

  Array.from(select.options).forEach((opt) => {
    if (opt.value === shipType) {
      opt.disabled = true;
      opt.textContent = `${shipTypes[shipType].name} ✓ Placed`;
    }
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
      // Find the tile in shadow DOM
      const boards = document.querySelectorAll('battle-board');
      for (const board of boards) {
        const enemyGrid = board.shadowRoot?.getElementById('enemyGrid');
        if (enemyGrid) {
          const tile = enemyGrid.querySelector(
            `.tile[data-row="${r}"][data-column="${c}"]`
          );
          if (tile) {
            tile.click();
            return;
          }
        }
      }
    }
    attempts++;
  }
  
  if (gameMessageElem)
    gameMessageElem.textContent = "Could not find valid target";
}

function shoot(coordinate) {
  console.log("Shooting at:", coordinate);
  fireShot(coordinate);
}

// Event listeners for server responses
window.addEventListener("shot-result", (e) => {
  const msg = e.detail;
  const { row, column } = coordToPos(msg.coordinate);
  
  console.log("Shot result:", msg);
  
  // Find enemy grid in shadow DOM
  const boards = document.querySelectorAll('battle-board');
  for (const board of boards) {
    const enemyGrid = board.shadowRoot?.getElementById('enemyGrid');
    if (enemyGrid) {
      const tile = enemyGrid.querySelector(
        `.tile[data-row="${row}"][data-column="${column}"]`
      );
      if (tile) {
        tile.classList.add(msg.hit ? "hit" : "miss");
      }
      break;
    }
  }

  if (gameMessageElem) {
    gameMessageElem.textContent = `${msg.coordinate}: ${msg.hit ? "HIT" : "MISS"}${msg.sunk ? ` — ${msg.sunk} sunk!` : ""}`;
  }
});

window.addEventListener("shot-fired", (e) => {
  const msg = e.detail;
  const { row, column } = coordToPos(msg.coordinate);
  
  console.log("Opponent shot at:", msg.coordinate);
  
  // Find player grid in shadow DOM
  const boards = document.querySelectorAll('battle-board');
  for (const board of boards) {
    const playerGrid = board.shadowRoot?.getElementById('playerGrid');
    if (playerGrid) {
      const tile = playerGrid.querySelector(
        `.tile[data-row="${row}"][data-column="${column}"]`
      );
      if (tile) {
        tile.classList.add("incoming");
        setTimeout(() => tile.classList.remove("incoming"), 1500);
      }
      break;
    }
  }
  
  if (statusMessageElem) {
    statusMessageElem.textContent = `Opponent fired at ${msg.coordinate}`;
  }
});


export function initGameController(gameData) {
  console.log("🎮 Game controller initialized with data:", gameData);
  initializeGame();
}