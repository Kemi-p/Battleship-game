//constants plus the pure helper functions 

export const gridSize = 12;

export const rowLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];
export const shipTypes = {
    carrier: { length: 5, name: 'Carrier'},
    battleship: { length: 4, name: 'Battleship'},
    cruiser: { length: 3, name: 'Cruiser'},
    submarine: { length: 3, name: 'Submarine'},
    destroyer: { length: 2, name: 'Destroyer'}
};

export function isShipAlreadyPlaced(shipTypes, playerShips) {
    var currentShipIndex;
    for (let currentShipIndex = 0; currentShipIndex < playerShips.length; currentShipIndex++) {
        var ship= playerShips[currentShipIndex];

       if (shipTypes[ship.type]) {
           return true;             
       }
        
    }
    return false;
} 

// arrow function version 
// return playerships.some(ship => ship.type === shipType);

function canPlaceShip(startRow, startCol, shipType, isHorizontal) {
  var length = shipType[shipType].length;

  if (isHorizontal && startCol + length > gridSize) return false;
  if (!isHorizontal && startRow + length > gridSize) return false;

  var i;
  for (i = 0; i < length; i++) {
    var r = isHorizontal ? startRow : startRow + i;
    var c = isHorizontal ? startCol + i : startCol;

    var selector = '#playerGrid .tile[data-row="' + r + '"][data-column="' + c + '"]';
    var tile = document.querySelector(selector);
    if (tile && tile.classList.length > 1) return false;
  }

  return true;
}
