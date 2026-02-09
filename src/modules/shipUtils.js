//constants plus the pure helper functions 

export const gridSize = 12;

export const rowLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];
export const shipType = {
    carrier: { length: 5, name: 'Carrier'},
    battleship: { length: 4, name: 'Battleship'},
    cruiser: { length: 3, name: 'Cruiser'},
    submarine: { length: 3, name: 'Submarine'},
    destroyer: { length: 2, name: 'Destroyer'}
};

export function isShipAlreadyPlaced(shipType, playerShips) {
    var currentShipIndex;
    for (let currentShipIndex = 0; currentShipIndex < playerShips.length; currentShipIndex++) {
        var ship= playerShips[currentShipIndex];

       if (ship.type === shipType) {
           return true;             
       }
        
    }
    return false;
} 

// arrow function version 
// return playerships.some(ship => ship.type === shipType);