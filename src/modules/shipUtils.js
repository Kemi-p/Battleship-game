//constants plus the pure functions (putting slides to prac. need to understand them better)

export const gridSize = 12;

export const rowLetters = [
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
  "H",
  "I",
  "J",
  "K",
  "L",
];

export const columnLetters = rowLetters;

export const rowNumbers = [];

for (let i = 0; i < gridSize; i++) {
  const number = i + 1;
  rowNumbers.push(number);
}

export const shipTypes = {
  carrier: { length: 5, name: "Carrier" },
  battleship: { length: 4, name: "Battleship" },
  cruiser: { length: 3, name: "Cruiser" },
  submarine: { length: 3, name: "Submarine" },
  destroyer: { length: 2, name: "Destroyer" },
};

export function isShipAlreadyPlaced(shipType, playerShips) {
  for (let i = 0; i < playerShips.length; i++) {
    if (playerShips[i].type === shipType) {
      return true;
    }
  }
  return false;

  // Arrow function version
  // return playerShips.some(ship => ship.type === shipType);
}

/**
 * Checks if it's possible to place a ship at this position without going out of bounds or overlapping.
 * Pure version — no DOM access.
 * @param {number} startRow
 * @param {number} startCol
 * @param {string} shipType
 * @param {boolean} isHorizontal
 * @param {Array} playerShips - current placed ships to check for overlap
 * @returns {boolean}
 */
export function canPlaceShip(
  startRow,
  startCol,
  shipType,
  isHorizontal,
  playerShips,
) {
  const length = shipTypes[shipType].length;

  // Out of bounds check
  if (isHorizontal && startCol + length > gridSize) return false;
  if (!isHorizontal && startRow + length > gridSize) return false;

  // Overlap check
  for (let i = 0; i < length; i++) {
    const row = isHorizontal ? startRow : startRow + i;
    const col = isHorizontal ? startCol + i : startCol;

    // Check against every existing ship
    for (const ship of playerShips) {
      for (const pos of ship.positions) {
        if (pos.row === row && pos.column === col) {
          return false;
        }
      }
    }
  }

  return true;
}

export function createShip(startRow, startCol, shipType, isHorizontal) {
  const length = shipTypes[shipType].length;
  const positions = [];

  for (let i = 0; i < length; i++) {
    const row = isHorizontal ? startRow : startRow + i;
    const col = isHorizontal ? startCol + i : startCol;
    positions.push({ row, column: col });
  }

  return {
    type: shipType,
    positions,
  };
}

export function generateRandomEnemyShips() {
  const enemyShips = [];

  Object.keys(shipTypes).forEach((type) => {
    const length = shipTypes[type].length;
    let placed = false;

    while (!placed) {
      const isHorizontal = Math.random() > 0.5;
      const startRow = Math.floor(Math.random() * gridSize);
      const startCol = Math.floor(Math.random() * gridSize);

      let valid = true;
      const positions = [];

      for (let i = 0; i < length; i++) {
        const row = isHorizontal ? startRow : startRow + i;
        const col = isHorizontal ? startCol + i : startCol;

        if (row >= gridSize || col >= gridSize) {
          valid = false;
          break;
        }

        const overlap = enemyShips.some((ship) =>
          ship.positions.some((pos) => pos.row === row && pos.column === col),
        );

        if (overlap) {
          valid = false;
          break;
        }

        positions.push({ row, column: col });
      }

      if (valid) {
        enemyShips.push({ type, positions });
        placed = true;
      }
    }
  });

  return enemyShips;
}

export function areAllShipsPlaced(playerShips) {
  // Check if we have exactly one ship of each type
  const placedTypes = new Set(playerShips.map((ship) => ship.type));
  const requiredTypes = Object.keys(shipTypes); // ['carrier', 'battleship', ...]

  return requiredTypes.every((type) => placedTypes.has(type));
}

// Convert internal {row, col} to server "A1" format
export function posToCoord(row, col) {
  return `${rowLetters[row]}${col + 1}`;
}

// Convert server "A1" to internal {row, col}
export function coordToPos(coord) {
  const letter = coord[0].toUpperCase();
  const number = parseInt(coord.slice(1)) - 1;
  return { row: rowLetters.indexOf(letter), column: number };
}
