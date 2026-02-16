import { gridSize, columnLetters, rowNumbers } from "./shipUtils.js";

export function createGrid(containerId) {
  console.log(`Creating grid in container: ${containerId}`);
  
  // First try regular DOM
  let container = document.getElementById(containerId);
  
  // If not found, look in shadow DOM of battle-board elements
  if (!container) {
    console.log(`Not found in regular DOM, checking shadow DOM...`);
    const boards = document.querySelectorAll('battle-board');
    for (const board of boards) {
      if (board.shadowRoot) {
        const shadowContainer = board.shadowRoot.getElementById(containerId);
        if (shadowContainer) {
          container = shadowContainer;
          console.log(`✅ Found ${containerId} in shadow DOM`);
          break;
        }
      }
    }
  }
  
  if (!container) {
    console.error(`❌ Could not find container: ${containerId}`);
    return null;
  }

  container.innerHTML = "";

  const tiles = [];
  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      const tile = document.createElement("div");
      tile.classList.add("tile");
      tile.dataset.row = row;
      tile.dataset.column = col;
      container.appendChild(tile);
      tiles.push(tile);
    }
  }
  
  console.log(`✅ Created ${tiles.length} tiles in ${containerId}`);
  return tiles;
}

export function addBoardLabels() {
  console.log("Adding board labels...");
  
  // Find all battle-board elements
  const boards = document.querySelectorAll('battle-board');
  
  if (boards.length === 0) {
    console.error("❌ No battle-board elements found!");
    return;
  }
  
  console.log(`Found ${boards.length} battle-board elements`);
  
  boards.forEach((board, index) => {
    const shadowRoot = board.shadowRoot;
    
    if (!shadowRoot) {
      console.error(`❌ No shadow root for board ${index}`);
      return;
    }
    
    // Add column letters (A, B, C, ...)
    const topNumbers = shadowRoot.querySelector('.top-numbers');
    if (topNumbers) {
      topNumbers.innerHTML = "";
      columnLetters.forEach((letter) => {
        const span = document.createElement("span");
        span.textContent = letter;
        topNumbers.appendChild(span);
      });
      console.log(`✅ Added column labels to board ${index}`);
    } else {
      console.error(`❌ No .top-numbers found in board ${index}`);
    }
    
    // Add row numbers (1, 2, 3, ...)
    const sideLetters = shadowRoot.querySelector('.side-letters');
    if (sideLetters) {
      sideLetters.innerHTML = "";
      rowNumbers.forEach((number) => {
        const span = document.createElement("span");
        span.textContent = number;
        sideLetters.appendChild(span);
      });
      console.log(`✅ Added row labels to board ${index}`);
    } else {
      console.error(`❌ No .side-letters found in board ${index}`);
    }
  });
  
  console.log("✅ All labels added");
}