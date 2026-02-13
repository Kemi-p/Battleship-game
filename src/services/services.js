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
        console.log("← Server:", msg);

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

// Handle incoming messages from server (add more cases as needed)
function handleServerMessage(msg, onStatusUpdate) {
  switch (msg.type) {
    case 'auth_success':
      sessionToken = msg.sessionToken;
      // Important: trigger UI change
      window.dispatchEvent(new CustomEvent('auth-success', { detail: msg.user.username }));
      onStatusUpdate?.(`Logged in as ${msg.user.username}`);
      break;

    case 'auth_error':
    case 'error':                     // ← add this
      onStatusUpdate?.(`Error: ${msg.message || 'Unknown error'}`);
      console.warn('Server error:', msg);
      break;

    case 'player_list':
  console.log('Available players:', msg.players);
  onStatusUpdate?.(`Found ${msg.players.length} players online`);

  // Dispatch event so main.js can update UI
  window.dispatchEvent(new CustomEvent('player-list-updated', { detail: msg.players }));
  break;

    case "invite_received":
      console.log(`Invite from ${msg.from}! Invite ID: ${msg.inviteId}`);
      onStatusUpdate?.(`Invite received from ${msg.from}`);
      break;

    case "invite_accepted":
      currentGameId = msg.gameId;
      onStatusUpdate?.(`Game started! ID: ${msg.gameId}`);
      break;

    case "game_start":
      onStatusUpdate?.(`Game started! Your turn: ${msg.yourTurn}`);
      break;

    case "shot_result":
      console.log("Shot result:", msg);
      // Update your enemy board here
      onStatusUpdate?.(
        `Shot at ${msg.coordinate}: ${msg.hit ? "HIT" : "MISS"}`,
      );
      break;

    case "game_over":
      onStatusUpdate?.(`Game over! Winner: ${msg.winner} (${msg.reason})`);
      break;

   default:
      console.log('Unhandled message type:', msg.type, msg);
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

// List online players
export function listPlayers() {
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
    ships: shipsArray, // e.g. [{ type: "carrier", start: "A1", orientation: "horizontal" }, ...]
  });
}

// Fire a shot
export function shoot(coordinate) {
  send({ type: "shoot", coordinate });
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
