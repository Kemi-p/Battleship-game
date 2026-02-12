
import './styles/main.scss';

import {
  gridSize,
  rowLetters,
  shipTypes,
  isShipAlreadyPlaced,
  canPlaceShip,
  createShip,
  generateRandomEnemyShips,
  areAllShipsPlaced
} from './modules/shipUtils.js';

import { createGrid, addBoardLabels } from './modules/boardUI.js';

import { connect, authenticate, listPlayers, disconnect } from './services/services.js';
// Helper to load view HTML
async function loadView(viewName) {
  const response = await fetch(`/src/views/${viewName}.html`);
  const html = await response.text();
  document.getElementById('app').innerHTML = html;

  // Re-attach event listeners after inserting HTML
  attachViewListeners(viewName);
}

// Call this after inserting HTML
function attachViewListeners(view) {
  if (view === 'auth') {
    document.getElementById('auth-login-btn')?.addEventListener('click', handleLogin);
    document.getElementById('auth-register-btn')?.addEventListener('click', handleRegister);
    document.getElementById('skip-auth')?.addEventListener('click', () => {
      // Go straight to single-player mode
      loadView('game');
      initializeSinglePlayerGame();
    });
  }

  if (view === 'lobby') {
    document.getElementById('refresh-players-btn')?.addEventListener('click', listPlayers);
    document.getElementById('logout-btn')?.addEventListener('click', () => {
      disconnect();
      loadView('auth');
    });
    // Attach accept/decline listeners, etc.
  }
}

// Example handlers
function handleLogin() {
  const user = document.getElementById('auth-username')?.value.trim();
  const pass = document.getElementById('auth-password')?.value;
  if (user && pass) authenticate(user, pass, false);
}

function handleRegister() {
  const user = document.getElementById('auth-username')?.value.trim();
  const pass = document.getElementById('auth-password')?.value;
  if (user && pass) authenticate(user, pass, true);
}

// Start with auth view
loadView('auth');

// ======== aDDING SOUND EFFECTS , delete if you dont like =====
const hitounds = new Audio('/sounds/hit.mp3');
const missounds = new Audio('/sounds/miss.mp3');

hitounds.volume = 0.5;
missounds.volume = 0.5;



//============= ends here my sista

const statusEl = document.getElementById('status');

connect((status) => {
  statusEl.textContent = status;
});

document.getElementById('connectBtn').onclick = () => connect();

document.getElementById('registerBtn').onclick = () => {
  const user = document.getElementById('username').value;
  const pass = document.getElementById('password').value;
  authenticate(user, pass, true);
};

document.getElementById('loginBtn').onclick = () => {
  const user = document.getElementById('username').value;
  const pass = document.getElementById('password').value;
  authenticate(user, pass, false);
};

document.getElementById('listPlayersBtn').onclick = listPlayers;
let selectedShipType = 'carrier';
let selectedOrientation = 'horizontal';
let playerShips = [];
let enemyShips = [];
let shotsFired = new Set();

const statusMessageElem = document.getElementById('statusMessage');
const gameMessageElem = document.getElementById('gameMessage');

// Helper to disable a ship in the dropdown after placing it
function disableShipInDropdown(shipType) {
  const select = document.getElementById('shipSelect');
  if (!select) return;

  for (const option of select.options) {
    if (option.value === shipType) {
      option.disabled = true;
      option.textContent = `${shipTypes[shipType].name} (placed)`;
      break;
    }
  }
}

// Helper to reset all player ships and UI
function resetPlayerShips() {
  const tiles = document.querySelectorAll('#playerGrid .tile');
  tiles.forEach(tile => {
    tile.className = 'tile'; // reset classes
  });

  playerShips = [];

  const select = document.getElementById('shipSelect');
  if (select) {
    for (const option of select.options) {
      const type = option.value;
      option.disabled = false;
      option.textContent = `${shipTypes[type].name} (${shipTypes[type].length} tiles)`;
    }
  }

  if (statusMessageElem) {
    statusMessageElem.textContent = 'Select a ship and orientation, then click on your board to place it.';
  }
}

// Handle clicking on player board (placing ships)
function setupPlayerBoardEvents(playerTiles) {
  playerTiles.forEach(tile => {
    tile.addEventListener('click', () => {
      const row = parseInt(tile.dataset.row);
      const col = parseInt(tile.dataset.column);

      if (isShipAlreadyPlaced(selectedShipType, playerShips)) {
        statusMessageElem.textContent = `${shipTypes[selectedShipType].name} is already placed!`;
        return;
      }

      const isHorizontal = selectedOrientation === 'horizontal';

      if (canPlaceShip(row, col, selectedShipType, isHorizontal, playerShips)) {
        const newShip = createShip(row, col, selectedShipType, isHorizontal);
        playerShips.push(newShip);

        // Apply UI classes
        newShip.positions.forEach(pos => {
          const selector = `#playerGrid .tile[data-row="${pos.row}"][data-column="${pos.column}"]`;
          const tileElem = document.querySelector(selector);
          if (tileElem) {
            tileElem.classList.add(selectedShipType);
          }
        });

        disableShipInDropdown(selectedShipType);
        statusMessageElem.textContent = `${shipTypes[selectedShipType].name} placed successfully!`;
      } else {
        statusMessageElem.textContent = 'Cannot place here – out of bounds or overlaps with another ship.';
      }
    });
  });
}

// Handle clicking on enemy board (firing shots)
function setupEnemyBoardEvents(enemyTiles) {
  enemyTiles.forEach(tile => {
    tile.addEventListener('click', () => {

      if (!areAllShipsPlaced(playerShips)) {
        gameMessageElem.textContent = 'You must place all your ships before firing!';
        statusMessageElem.textContent = 'Deploy your fleet first.';
      
        document.querySelector('.deployment-section')?.classList.add('highlight-warning');
        setTimeout(() => {
          document.querySelector('.deployment-section')?.classList.remove('highlight-warning');
        }, 2000);
        return;
      }

      const row = parseInt(tile.dataset.row);
      const col = parseInt(tile.dataset.column);
      const key = `${row}-${col}`;

      if (shotsFired.has(key)) {
        return; 
      }

      shotsFired.add(key);

      const selector = `#enemyGrid .tile[data-row="${row}"][data-column="${col}"]`;
      const tileElem = document.querySelector(selector);
      if (!tileElem) return;

      let isHit = false;

      for (const ship of playerShips) {
        if (ship.positions.some(pos => pos.row === row && pos.column === col)) {
          isHit = true;
          tileElem.classList.add('hit');
          gameMessageElem.textContent = `Yasss !! You hit enemy ship ${shipTypes[ship.type].name} at ${rowLetters[row]}${col + 1}!`;
          break;
        }
      }

      if (!isHit) {
        tileElem.classList.add('miss');
        gameMessageElem.textContent = 'Miss';
      }
    });
  });
}


function initializeGame() {
  const playerTiles = createGrid('playerGrid');
  const enemyTiles = createGrid('enemyGrid');
  addBoardLabels();

  // Place enemy ships at start
  enemyShips = generateRandomEnemyShips();

  // Set up click handlers
  if (playerTiles) {
    setupPlayerBoardEvents(playerTiles);
  }
  if (enemyTiles) {
    setupEnemyBoardEvents(enemyTiles);
  }

  // Ship selection dropdown
  const shipSelect = document.getElementById('shipSelect');
  if (shipSelect) {
    shipSelect.addEventListener('change', e => {
      selectedShipType = e.target.value;
    });
  }

  // Orientation selection
  const orientationSelect = document.getElementById('orientationSelect');
  if (orientationSelect) {
    orientationSelect.addEventListener('change', e => {
      selectedOrientation = e.target.value;
    });
  }

  // Reset button
  const resetButton = document.getElementById('resetButton');
  if (resetButton) {
    resetButton.addEventListener('click', resetPlayerShips);
  }

  // Fire randomly button 
  const fireRandomBtn = document.getElementById('fireRandomBtn');
  if (fireRandomBtn) {
    fireRandomBtn.addEventListener('click', () => {

      if (!areAllShipsPlaced(playerShips)) {
    gameMessageElem.textContent = 'Place all ships first before firing randomly!';
    return;
  }


      let attempts = 0;
      while (attempts < 500) {
        const row = Math.floor(Math.random() * gridSize);
        const col = Math.floor(Math.random() * gridSize);
        const key = `${row}-${col}`;
        if (!shotsFired.has(key)) {
          // Simulate click on that tile
          const tile = document.querySelector(`#enemyGrid .tile[data-row="${row}"][data-column="${col}"]`);
          if (tile) tile.click();
          break;
        }
        attempts++;
      }
      if (attempts >= 500) {
        gameMessageElem.textContent = 'No valid targets left!';
      }
    });
  }

  // Optional: initial status
  if (statusMessageElem) {
    statusMessageElem.textContent = 'Select a ship and orientation, then click on your board to place it.';
  }
}

// Start the game when page loads
initializeGame();