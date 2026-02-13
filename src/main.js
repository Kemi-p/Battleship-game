// src/main.js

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
import authView from './views/auth.html?raw';
import lobbyView from './views/lobby.html?raw';
import gameView from './views/game.html?raw';

// Sound effects
const hitSound = new Audio('/sounds/hit.mp3');
const missSound = new Audio('/sounds/miss.mp3');
hitSound.volume = 0.5;
missSound.volume = 0.5;

// Game state globals
let selectedShipType = 'carrier';
let selectedOrientation = 'horizontal';
let playerShips = [];
let enemyShips = [];
let shotsFired = new Set();
let currentUsername = null;          // ← FIXED: declare it here
let statusMessageElem = null;
let gameMessageElem = null;

// Status update helper – finds the right element in current view
function updateStatus(message) {
  const possibleStatusEls = [
    document.getElementById('auth-status'),
    document.getElementById('lobby-status'),
    document.getElementById('statusMessage')
  ];

  const statusEl = possibleStatusEls.find(el => el !== null);
  if (statusEl) {
    statusEl.textContent = message;
  } else {
    console.log('[Status]', message);
  }
}

// Load a view from partial HTML
function loadView(viewName) {
  let html = '';
  if (viewName === 'auth') html = authView;
  else if (viewName === 'lobby') html = lobbyView;
  else if (viewName === 'game') html = gameView;
  else {
    document.getElementById('app').innerHTML = '<p>View not found</p>';
    return;
  }

  document.getElementById('app').innerHTML = html;
  attachViewListeners(viewName);
}

// Attach event listeners depending on which view was loaded
function attachViewListeners(view) {
  if (view === 'auth') {
    document.getElementById('auth-login-btn')?.addEventListener('click', handleLogin);
    document.getElementById('auth-register-btn')?.addEventListener('click', handleRegister);
    document.getElementById('skip-auth')?.addEventListener('click', () => {
      loadView('game');
    });
  }

  if (view === 'lobby') {
    document.getElementById('refresh-players-btn')?.addEventListener('click', listPlayers);
    document.getElementById('logout-btn')?.addEventListener('click', () => {
      disconnect();
      loadView('auth');
    });
  }

  if (view === 'game') {
    initializeGame(); // Only here – when DOM elements exist
  }
}

// Auth button handlers
function handleLogin() {
  const user = document.getElementById('auth-username')?.value.trim();
  const pass = document.getElementById('auth-password')?.value;
  if (!user || !pass) return updateStatus('Please enter username and password');
  
  updateStatus('Logging in...');
  authenticate(user, pass, false);
}

function handleRegister() {
  const user = document.getElementById('auth-username')?.value.trim();
  const pass = document.getElementById('auth-password')?.value;
  if (!user || !pass) return updateStatus('Please enter username and password');
  
  updateStatus('Registering...');
  authenticate(user, pass, true);
}

// Full game initialization
function initializeGame() {
  const playerTiles = createGrid('playerGrid');
  const enemyTiles = createGrid('enemyGrid');
  addBoardLabels();

  enemyShips = generateRandomEnemyShips();

  if (playerTiles) setupPlayerBoardEvents(playerTiles);
  if (enemyTiles) setupEnemyBoardEvents(enemyTiles);

  const shipSelect = document.getElementById('shipSelect');
  if (shipSelect) {
    shipSelect.addEventListener('change', e => {
      selectedShipType = e.target.value;
    });
  }

  const orientationSelect = document.getElementById('orientationSelect');
  if (orientationSelect) {
    orientationSelect.addEventListener('change', e => {
      selectedOrientation = e.target.value;
    });
  }

  document.getElementById('resetButton')?.addEventListener('click', resetPlayerShips);

  document.getElementById('fireRandomBtn')?.addEventListener('click', () => {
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

  statusMessageElem = document.getElementById('statusMessage');
  gameMessageElem = document.getElementById('gameMessage');

  if (statusMessageElem) {
    statusMessageElem.textContent = 'Select a ship and orientation, then click on your board to place it.';
  }
}

// ───────────────────────────────────────────────
// Your helper functions (unchanged)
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

function resetPlayerShips() {
  const tiles = document.querySelectorAll('#playerGrid .tile');
  tiles.forEach(tile => {
    tile.className = 'tile';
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

        newShip.positions.forEach(pos => {
          const selector = `#playerGrid .tile[data-row="${pos.row}"][data-column="${pos.column}"]`;
          const tileElem = document.querySelector(selector);
          if (tileElem) tileElem.classList.add(selectedShipType);
        });

        disableShipInDropdown(selectedShipType);
        statusMessageElem.textContent = `${shipTypes[selectedShipType].name} placed successfully!`;
      } else {
        statusMessageElem.textContent = 'Cannot place here – out of bounds or overlaps with another ship.';
      }
    });
  });
}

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

      if (shotsFired.has(key)) return;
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

// ───────────────────────────────────────────────
// Listen for successful authentication
window.addEventListener('auth-success', (event) => {
  const username = event.detail;
  currentUsername = username;

  loadView('lobby').then(() => {
    const currentUserEl = document.getElementById('current-user');
    if (currentUserEl) {
      currentUserEl.textContent = username;
      console.log('Welcome message updated:', username);
    } else {
      console.error('current-user element not found after loading lobby view');
    }

    listPlayers(); // auto-refresh
  }).catch(err => {
    console.error('Failed to load lobby view:', err);
  });
});

window.addEventListener('player-list-updated', (event) => {
  const players = event.detail || [];

  const listEl = document.getElementById('player-list');
  if (!listEl) {
    console.warn('player-list element not found');
    return;
  }

  listEl.innerHTML = ''; // clear old list

  if (players.length === 0) {
    listEl.innerHTML = '<li>No other players online right now</li>';
    return;
  }

  players.forEach(player => {
    if (player.username === currentUsername) return; // skip yourself

    const li = document.createElement('li');
    li.textContent = player.username;

    // Click to send invite
    li.style.cursor = 'pointer';
    li.style.padding = '0.8rem';
    li.style.borderBottom = '1px solid #ffb3d9';

    li.addEventListener('click', () => {
      if (confirm(`Send invite to ${player.username}?`)) {
        sendInvite(player.username);
        updateStatus(`Invite sent to ${player.username}`);
      }
    });

    listEl.appendChild(li);
  });
});

// ───────────────────────────────────────────────
// Start the application
connect(updateStatus)
  .then(() => {
    loadView('auth');
  })
  .catch(err => {
    console.error('WebSocket connection failed:', err);
    document.getElementById('app').innerHTML = `
      <p style="color: red; text-align: center; padding: 3rem;">
        Cannot connect to the game server.<br>
        <small>${err.message}</small><br><br>
        <button onclick="location.reload()">Try again</button>
      </p>
    `;
  });