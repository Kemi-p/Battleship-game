let ws = null; // okay, this here will hold the actual webSocket connect (almost like a phone line to the server- and it starts at null because it is not connected yet)
let sessionToken = null; // this here is like a login ticket that the server gives you when you log in or register, and you need to include it in future messages to prove who you are. It also starts at null because you are not logged in yet.
let currentGameId = null; // once the game starts, which happens after you accept an invite , this wll the ID of the game you are playing, so you can tell the server which game your moves belong to. It also starts at null because you are not in a game yet.

const serverURL = "ws://0.0.0.0:3000";

// Connect to the server and set up basic listeners
/**
 this is the function that connects to the server. it will return a promise so that yu can wait for connection before doing other things like logging in or sending invites. 
 it also takes an optional callback function that will be called with status updates (like "connected", "disconnected", "error", etc) so you can update the UI accordingly.
 */
//==================DIDNT FINISH HERE--COME BACK
export function connect(onStatusUpdate) {
  return new Promise((resolve, reject) => {
    if (
      ws &&
      (ws.readyState === WebSocket.OPEN ||
        ws.readyState === WebSocket.CONNECTING)
    ) {
      console.log("Already connected or connecting");
      resolve();
      return;
    }

    ws = new WebSocket(serverURL);

    ws.onopen = () => {
      console.log("Connected to Battleship server");
      if (onStatusUpdate) onStatusUpdate("Connected");
      resolve();
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        console.log(" Server:", msg);

        handleServerMessage(msg, onStatusUpdate);
      } catch (err) {
        console.error("Invalid message:", event.data);
      }
    };

    ws.onerror = (err) => {
      console.error("WebSocket error:", err);
      if (onStatusUpdate) onStatusUpdate("Connection error");
      reject(err);
    };

    ws.onclose = () => {
      console.log("Disconnected from server");
      ws = null;
      sessionToken = null;
      currentGameId = null;
      if (onStatusUpdate) onStatusUpdate("Disconnected");
    };
  });
}

// Handle incoming messages from server
function handleServerMessage(msg, onStatusUpdate) {
  switch (msg.type) {
    case "auth_success":
      sessionToken = msg.sessionToken;
      // Important: trigger UI change
      window.dispatchEvent(
        new CustomEvent("auth-success", { detail: msg.user.username }),
      );
      onStatusUpdate?.(`Logged in as ${msg.user.username}`);
      break;

    case "auth_error":
    case "error": // ← add this
      onStatusUpdate?.(`Error: ${msg.message || "Unknown error"}`);
      console.warn("Server error:", msg);
      break;

    case "player_list":
      console.log("[DEBUG] Server sent player_list:", msg.players);
      onStatusUpdate?.(`Found ${msg.players.length} players online`);
      window.dispatchEvent(
        new CustomEvent("player-list-updated", { detail: msg.players }),
      );
      break;

    case "invite_received":
      console.log(`Invite from ${msg.from}! Invite ID: ${msg.inviteId}`);
      onStatusUpdate?.(`Invite received from ${msg.from}`);

      // Dispatch event for UI
      window.dispatchEvent(
        new CustomEvent("invite-received", {
          detail: { from: msg.from, inviteId: msg.inviteId },
        }),
      );
      break;

    case "invite_accepted":
      window.dispatchEvent(
        new CustomEvent("game-start", {
          detail: { opponent: msg.opponent, yourTurn: true },
        }),
      );

      break;

    case "game_start":
      console.log("Game start:", msg);
      onStatusUpdate?.(`Game started! Your turn: ${msg.yourTurn}`);
      window.dispatchEvent(new CustomEvent("game-start", { detail: msg }));
      break;

    case "shot_result":
      window.dispatchEvent(new CustomEvent("shot-result", { detail: msg }));
      break;

    case "shot_fired":
      window.dispatchEvent(new CustomEvent("shot-fired", { detail: msg }));
      break;

    case "turn_change":
      window.dispatchEvent(new CustomEvent("turn-change", { detail: msg }));
      break;

    case "ship_sunk":
      window.dispatchEvent(new CustomEvent("ship-sunk", { detail: msg }));
      break;

    case "game_over":
      window.dispatchEvent(new CustomEvent("game-over", { detail: msg }));
      break;

    case "opponent_disconnected":
      window.dispatchEvent(
        new CustomEvent("opponent-disconnected", { detail: msg }),
      );
      break;

    case "opponent_reconnected":
      window.dispatchEvent(
        new CustomEvent("opponent-reconnected", { detail: msg }),
      );
      break;

    case "ships_accepted":
      updateStatus("Ships placed successfully — waiting for opponent...");
      // Optional: disable placement board too
      //document.querySelector('#playerGrid')?.classList.add('locked');
      //document.getElementById('ready-btn')?.remove(); // or hide it
      break;

    // You need server to tell you when opponent is ready and game really begins
    // If server doesn't send anything here, you might want to handle it in 'game_start' instead

    case "waiting_for_opponent":
      updateStatus("Waiting for opponent to place ships...");
      break;

    case "ships_rejected":
      updateStatus(
        "Ship placement rejected: " +
          (msg.errors?.join(", ") || "Invalid placement"),
      );
      break;

    case "kicked":
      updateStatus("You were logged out from another session");
      disconnect();
      loadView("auth");
      break;

    case "error":
    case "game_error":
    case "invite_error":
      updateStatus(msg.message || "Error occurred");
      break;

    default:
      console.log("Unhandled message type:", msg.type, msg);
  }
}

// Authenticate (register or login)
export function authenticate(username, password, isRegister = false) {
  if (!ws || ws.readyState !== WebSocket.OPEN) {
    console.warn("Not connected");
    return;
  }

  const type = isRegister ? "register" : "login";
  send({ type, username, password });
}

export function listPlayers() {
  if (!ws || ws.readyState !== WebSocket.OPEN) {
    console.warn("Cannot list players — no connection");
    return;
  }
  console.log("[→] Asking server for player list");
  send({ type: "list_players" });
}

// Send invite to another player
export function sendInvite(targetUsername) {
  send({ type: "send_invite", targetUsername });
}

// Accept an invite
export function acceptInvite(inviteId) {
  send({ type: "accept_invite", inviteId });
}

// Place your ships
export function placeShips(shipsArray) {
  send({
    type: "place_ships",
    ships: shipsArray,
  });
}

// Fire a shot
export function shoot(coordinate) {
  send({ type: "shoot", coordinate });
}

export function createShip(startRow, startCol, shipType, isHorizontal) {
  const length = shipTypes[shipType].length;
  const positions = [];

  for (let i = 0; i < length; i++) {
    const row = isHorizontal ? startRow : startRow + i;
    const col = isHorizontal ? startCol + i : startCol;
    positions.push({ row, column: col, hit: false }); // ← added hit
  }

  return { type: shipType, positions };
}

// Generic send helper
function send(message) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
    console.log("→ Sent:", message);
  } else {
    console.warn("Cannot send - connection not open");
  }
}

// Disconnect
export function disconnect() {
  if (ws) ws.close();
}
