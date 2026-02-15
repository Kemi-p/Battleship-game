class BattleBoard extends HTMLElement {
  constructor() {
    super();
    this.innerHTML({ mode: "open" });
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
    }
            h2{
            color: #ff66b3;
            margin-bottom: 12px;
        }
            .board-container {
            display: flex;}
        </style>

        <h2>${title}</h2>
        <div class="label-container">
        <div class="top-numbers"></div>
        <div class="grid-with-side-labels">
        <div class="side-letters"></div>
        <div id="${gridID}" class="board"></div>
        </div>
        `;
  }
}

customElements.define("battle-board", BattleBoard);
