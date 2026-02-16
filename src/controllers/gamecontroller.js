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
let shipsSubmitted = false;
let statusMessageElem = null;
let gameMessageElem = null;


function initializeGame() {
  console.log("Initializing game...");
  
  // Wait for custom elements to be defined before creating grids
  customElements.whenDefined('battle-board').then(() => {
    console.log("Battle board component ready");
    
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
    console.error("Error waiting for battle-board:", err);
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

  const readyBtn = document.getElementById("ready-btn");
  if (readyBtn) {
    readyBtn.addEventListener("click", submitShips);
  }

  const randomBtn = document.getElementById("fireRandomBtn");
  if (randomBtn) {
    randomBtn.addEventListener("click", fireRandomShot);
  }

  statusMessageElem = document.getElementById("statusMessage");
  gameMessageElem = document.getElementById("gameMessage");

  if (statusMessageElem) {
    statusMessageElem.textContent =
      "Place all 5 ships, then click 'Ready — Submit Ships' to start the game.";
  }
  
  console.log("Game initialization complete");
}


function resetPlayerShips() {
  if (shipsSubmitted) {
    if (statusMessageElem) {
      statusMessageElem.textContent = "Ships already submitted! Cannot reset.";
    }
    return;
  }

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
      "Ships reset! Place all 5 ships, then click 'Ready — Submit Ships'.";
  }
  
  console.log("Ships reset");
}

function submitShips() {
  console.log("Attempting to submit ships...");
  
  if (shipsSubmitted) {
    if (statusMessageElem) {
      statusMessageElem.textContent = "Ships already submitted!";
    }
    return;
  }

  // Check if all ships are placed
  if (!areAllShipsPlaced(playerShips)) {
    if (statusMessageElem) {
      statusMessageElem.textContent = "Place all 5 ships before submitting!";
    }
    console.log("Not all ships placed. Current ships:", playerShips.length);
    return;
  }

  // Convert ships to server format and send each one
  console.log("Submitting ships:", playerShips);
  
  playerShips.forEach(ship => {
    const startPos = ship.positions[0];
    const coordinate = posToCoord(startPos.row, startPos.column);
    const orientation = ship.positions.length > 1 && 
                       ship.positions[1].column > ship.positions[0].column 
                       ? "horizontal" 
                       : "vertical";
    
    console.log(`Placing ${ship.type} at ${coordinate} ${orientation}`);
    placeShip(ship.type, coordinate, orientation);
  });

  shipsSubmitted = true;
  
  if (statusMessageElem) {
    statusMessageElem.textContent = "Ships submitted! Waiting for opponent...";
  }

  // Disable placement UI
  const deploymentSection = document.querySelector('.deployment-section');
  if (deploymentSection) {
    const controls = deploymentSection.querySelectorAll('button, select');
    controls.forEach(control => {
      if (control.id !== 'ready-btn') {
        control.disabled = true;
      }
    });
  }

  const readyBtn = document.getElementById("ready-btn");
  if (readyBtn) {
    readyBtn.disabled = true;
    readyBtn.textContent = "Ships Submitted!";
  }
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
          if (shipsSubmitted) {
            if (statusMessageElem) {
              statusMessageElem.textContent = "Ships already submitted! Cannot modify.";
            }
            return;
          }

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
            
            // Check if all ships are placed
            if (areAllShipsPlaced(playerShips)) {
              if (statusMessageElem) {
                statusMessageElem.textContent = "All ships placed! Click 'Ready — Submit Ships' to start.";
              }
            } else {
              if (statusMessageElem) {
                statusMessageElem.textContent = `${shipTypes[selectedShipType].name} placed! ${5 - playerShips.length} ships remaining.`;
              }
            }
          } else {
            if (statusMessageElem)
              statusMessageElem.textContent =
                "Cannot place — out of bounds or overlap.";
          }
        });
        tileCount++;
      });
      
      console.log(`Added event listeners to ${tileCount} player tiles`);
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
          if (!shipsSubmitted) {
            if (gameMessageElem) {
              gameMessageElem.textContent = "Submit your ships first!";
            }
            return;
          }

          if (!isMyTurn) {
            if (gameMessageElem) {
              gameMessageElem.textContent = "Not your turn yet.";
            }
            return;
          }

          const row = parseInt(tile.dataset.row);
          const col = parseInt(tile.dataset.column);
          const key = `${row}-${col}`;
          
          if (shotsFired.has(key)) {
            if (gameMessageElem) {
              gameMessageElem.textContent = "Already fired at this location!";
            }
            return;
          }
          
          shotsFired.add(key);

          const coord = posToCoord(row, col);
          shoot(coord);
          if (gameMessageElem) {
            gameMessageElem.textContent = `Fired at ${coord}... waiting for result`;
          }
        });
        tileCount++;
      });
      
      console.log(`Added event listeners to ${tileCount} enemy tiles`);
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
      opt.textContent = `${shipTypes[shipType].name} - Placed`;
    }
  });
}

function fireRandomShot() {
  if (!shipsSubmitted) {
    if (gameMessageElem) {
      gameMessageElem.textContent = "Submit your ships first!";
    }
    return;
  }

  if (!isMyTurn) {
    if (gameMessageElem) {
      gameMessageElem.textContent = "Not your turn yet.";
    }
    return;
  }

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
  isMyTurn = false; // Set to false immediately after firing
}

// Event listeners for server responses

window.addEventListener("ship-placed", (e) => {
  console.log("Ship placement confirmed:", e.detail);
});

window.addEventListener("all-ships-placed", (e) => {
  console.log("All ships placed event received");
  if (statusMessageElem) {
    statusMessageElem.textContent = "All ships placed! Game starting soon...";
  }
});

window.addEventListener("game-ready", (e) => {
  console.log("Game ready! Both players have placed ships.");
  if (statusMessageElem) {
    statusMessageElem.textContent = "Game ready! Waiting for first turn...";
  }
});

window.addEventListener("turn-change", (e) => {
  const msg = e.detail;
  console.log("Turn change:", msg);
  
  isMyTurn = msg.isYourTurn || msg.yourTurn || false;
  
  if (isMyTurn) {
    if (gameMessageElem) {
      gameMessageElem.textContent = "YOUR TURN! Click on enemy board to fire.";
      gameMessageElem.style.color = "#2ecc71";
      gameMessageElem.style.fontWeight = "bold";
    }
    if (statusMessageElem) {
      statusMessageElem.textContent = "Your turn to attack!";
    }
  } else {
    if (gameMessageElem) {
      gameMessageElem.textContent = "Opponent's turn... waiting...";
      gameMessageElem.style.color = "#e74c3c";
    }
    if (statusMessageElem) {
      statusMessageElem.textContent = "Waiting for opponent...";
    }
  }
});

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
    let message = `${msg.coordinate}: ${msg.hit ? "HIT!" : "MISS"}`;
    if (msg.sunk) {
      message += ` — ${msg.sunk} SUNK!`;
    }
    gameMessageElem.textContent = message;
    gameMessageElem.style.color = msg.hit ? "#2ecc71" : "#95a5a6";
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
        setTimeout(() => {
          tile.classList.remove("incoming");
          // Add hit or miss based on whether there's a ship there
          const hasShip = tile.classList.contains('carrier') ||
                         tile.classList.contains('battleship') ||
                         tile.classList.contains('cruiser') ||
                         tile.classList.contains('submarine') ||
                         tile.classList.contains('destroyer');
          
          if (hasShip) {
            tile.classList.add("hit");
          } else {
            tile.classList.add("miss");
          }
        }, 1500);
      }
      break;
    }
  }
  
  if (gameMessageElem) {
    gameMessageElem.textContent = `Opponent fired at ${msg.coordinate}!`;
    gameMessageElem.style.color = "#e74c3c";
  }
});

window.addEventListener("game-over", (e) => {
  const msg = e.detail;
  console.log("Game over:", msg);
  
  const winner = msg.winner;
  const youWon = msg.youWon || msg.won;
  
  if (gameMessageElem) {
    if (youWon) {
      gameMessageElem.textContent = "YOU WON! Congratulations!";
      gameMessageElem.style.color = "#2ecc71";
      gameMessageElem.style.fontSize = "24px";
    } else {
      gameMessageElem.textContent = "Game Over. You lost.";
      gameMessageElem.style.color = "#e74c3c";
      gameMessageElem.style.fontSize = "24px";
    }
  }
  
  if (statusMessageElem) {
    statusMessageElem.textContent = `Game finished! Winner: ${winner}`;
  }
  
  isMyTurn = false;
});


export function initGameController(gameData) {
  console.log("Game controller initialized with data:", gameData);
  initializeGame();
}