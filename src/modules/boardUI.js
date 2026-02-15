

import { gridSize, columnLetters, rowNumbers } from './shipUtils.js';

export function createGrid(containerId) {
  console.log(`Creating grid in container: ${containerId}`);
  const container = document.getElementById(containerId);
  if (!container) return null;

  container.innerHTML = '';

  const tiles = [];
  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      const tile = document.createElement('div');
      tile.classList.add('tile');
      tile.dataset.row = row;       
      tile.dataset.column = col;    
      container.appendChild(tile);
      tiles.push(tile);
    }
  }
  return tiles;
}

export function addBoardLabels() {

  document.querySelectorAll('.top-numbers').forEach(container => {
    container.innerHTML = '';
    columnLetters.forEach(letter => {
      const span = document.createElement('span');
      span.textContent = letter;
      container.appendChild(span);
    });
  });

  
  document.querySelectorAll('.side-letters').forEach(container => {
    container.innerHTML = '';
    rowNumbers.forEach(number => {
      const span = document.createElement('span');
      span.textContent = number;
      container.appendChild(span);
    });
  });
}