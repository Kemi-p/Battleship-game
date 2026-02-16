class BattleBoard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    const title = this.getAttribute("title") || "Battle Board";
    const gridID = this.getAttribute("grid-id") || "player-grid";

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: flex;
          flex-direction: column;
          align-items: center;
          margin: 1rem auto;
        }
        
        h2 {
          color: #ff66b3;
          margin-bottom: 12px;
          font-size: 1.5rem;
        }
        
        .labels-container {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          background-color: rgba(255, 204, 235, 0.7);
          border: 4px solid #ffb3d9;
          border-radius: 8px;
          padding: 5px;
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.12);
          position: relative;
          z-index: 1;
          width: fit-content;
          margin: 0 auto;
        }
        
        .top-numbers {
          display: flex;
          margin-left: 34px;
          margin-bottom: 4px;
        }
        
        .top-numbers span {
          width: calc(34px + 2px);
          font-weight: bold;
          color: #444;
          text-align: center;
          font-size: 0.9rem;
        }
        
        .top-numbers span:last-child {
          width: 34px;
        }
        
        .grid-with-side-labels {
          display: flex;
        }
        
        .side-letters {
          display: flex;
          flex-direction: column;
        }
        
        .side-letters span {
          height: calc(34px + 2px);
          width: 34px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          color: #444;
          font-size: 0.9rem;
        }
        
        .side-letters span:last-child {
          height: 34px;
        }
        
        .board {
          background-color: rgba(255, 204, 235, 0.7);
          border: 4px solid #ffb3d9;
          border-radius: 8px;
          padding: 5px;
          display: grid;
          grid-template-columns: repeat(12, 34px);
          grid-template-rows: repeat(12, 34px);
          gap: 2px;
          margin: 0 auto;
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.12);
          box-sizing: content-box;
          position: relative;
          z-index: 1;
        }
        
        .tile {
          box-sizing: border-box;
          width: 100%;
          height: 100%;
          background-color: #ffcceb;
          border: 1px solid #ffb3d9;
          aspect-ratio: 1;
          position: relative;
          cursor: pointer;
          transition: background-color 0.15s;
        }
        
        .tile:hover {
          background-color: #ffccdd;
        }
        
        /* Ship styles - all use primary pink */
        .tile.carrier,
        .tile.battleship,
        .tile.cruiser,
        .tile.submarine,
        .tile.destroyer {
          background-color: #ff66b3;
        }
        
        /* Hit style */
        .tile.hit {
          background-color: #ff1a75;
        }
        
        .tile.hit::after {
          content: "X";
          color: white;
          font-weight: bold;
          font-size: 20px;
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
        }
        
        /* Miss style */
        .tile.miss {
          background-color: white;
        }
        
        .tile.miss::after {
          content: "•";
          color: #ffb3d9;
          font-size: 24px;
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
        }
        
        /* Incoming shot animation */
        .tile.incoming {
          animation: flash 1.5s;
        }
        
        @keyframes flash {
          0%, 100% {
            background-color: #ffcceb;
          }
          50% {
            background-color: #ffeb3b;
          }
        }
      </style>

      <h2>${title}</h2>
      <div class="labels-container">
        <div class="top-numbers"></div>
        <div class="grid-with-side-labels">
          <div class="side-letters"></div>
          <div id="${gridID}" class="board"></div>
        </div>
      </div>
    `;
  }
}

customElements.define("battle-board", BattleBoard);