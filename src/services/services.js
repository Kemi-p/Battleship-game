/* ─────────────────────────────────────────────── */
/* WebSocket State */
/* ─────────────────────────────────────────────── */

let socket = null;
let isConnected = false;

/* ─────────────────────────────────────────────── */
/* Connection Management */
/* ─────────────────────────────────────────────── */

function connect() {
  if (isConnected) {
    return;
  }

  socket = new WebSocket("ws://0.0.0.0:3000");

  socket.addEventListener("open", () => {
    isConnected = true;
    console.log("✅ WebSocket connected");
    window.dispatchEvent(new CustomEvent("socket-open"));
  });

  socket.addEventListener("message", (event) => {
    handleServerMessage(event.data);
  });

  socket.addEventListener("close", () => {
    isConnected = false;
    console.log("❌ WebSocket closed");
    window.dispatchEvent(new CustomEvent("socket-closed"));
  });

  socket.addEventListener("error", (err) => {
    console.error("❌ WebSocket error:", err);
    window.dispatchEvent(new CustomEvent("socket-error"));
  });
}

export function disconnect() {
  if (socket && isConnected) {
    socket.close();
  }

  socket = null;
  isConnected = false;
}

/* ─────────────────────────────────────────────── */
/* Send Helper */
/* ─────────────────────────────────────────────── */

function send(data) {
  if (!socket || !isConnected) {
    console.error("❌ Cannot send - not connected");
    window.dispatchEvent(
      new CustomEvent("socket-error", {
        detail: "Not connected to server",
      })
    );
    return;
  }

  console.log("📤 Sending:", data);
  socket.send(JSON.stringify(data));
}

/* ─────────────────────────────────────────────── */
/* Auth */
/* ─────────────────────────────────────────────── */

export function authenticate(username, password, isRegister) {
  connect();

  const message = {
    type: isRegister ? "register" : "login",
    username,
    password,
  };

  // Wait until socket opens before sending
  if (socket.readyState === WebSocket.OPEN) {
    send(message);
  } else {
    socket.addEventListener(
      "open",
      () => {
        send(message);
      },
      { once: true }
    );
  }
}

/* ─────────────────────────────────────────────── */
/* Lobby Actions */
/* ─────────────────────────────────────────────── */

export function listPlayers() {
  send({ type: "list_players" });
}

export function sendInvite(username) {
  send({
    type: "send_invite",
    targetUsername: username,
  });
}

export function acceptInvite(inviteId) {
  send({
    type: "accept_invite",
    inviteId,
  });
}

export function declineInvite(inviteId) {
  send({
    type: "decline_invite",
    inviteId,
  });
}

/* ─────────────────────────────────────────────── */
/* Game Actions */
/* ─────────────────────────────────────────────── */

export function placeShip(ship, start, orientation) {
  send({
    type: "place_ship",
    ship,
    start,
    orientation,
  });
}

export function fireShot(coordinate) {
  send({
    type: "fire_shot",
    coordinate,
  });
}

/* ─────────────────────────────────────────────── */
/* Server Message Router */
/* ─────────────────────────────────────────────── */

function handleServerMessage(rawData) {
  console.log("📥 Raw message received:", rawData);
  
  let data;

  try {
    data = JSON.parse(rawData);
  } catch (err) {
    console.error("❌ Failed to parse server message:", err);
    window.dispatchEvent(
      new CustomEvent("server-error", {
        detail: "Invalid server response",
      })
    );
    return;
  }

  console.log("📥 Parsed message:", data);

  switch (data.type) {
    /* ───────── Auth ───────── */

    case "auth_success":
      const username = data.user?.username || data.username;
      console.log("✅ Auth success for user:", username);
      
      window.dispatchEvent(
        new CustomEvent("auth-success", {
          detail: username,
        })
      );
      break;

    case "auth_error":
      console.log("❌ Auth error:", data.message);
      window.dispatchEvent(
        new CustomEvent("auth-error", {
          detail: data.message,
        })
      );
      break;

    case "kicked":
      console.log("⚠️ Kicked from server");
      window.dispatchEvent(new CustomEvent("kicked"));
      break;

    /* ───────── Lobby ───────── */

    case "player_list":
      console.log("👥 Player list:", data.players);
      window.dispatchEvent(
        new CustomEvent("player-list-updated", {
          detail: data.players,
        })
      );
      break;

    case "invite_received":
      console.log("📨 Invite received from:", data.from, "ID:", data.inviteId);
      window.dispatchEvent(
        new CustomEvent("invite-received", {
          detail: {
            from: data.from,
            inviteId: data.inviteId,
          },
        })
      );
      break;

    case "invite_sent":
      console.log("📤 Invite sent successfully");
      window.dispatchEvent(
        new CustomEvent("invite-sent", {
          detail: data,
        })
      );
      break;

    // ✅ THIS IS YOUR GAME START EVENT!
    case "invite_accepted":
      console.log("🎮 INVITE ACCEPTED - GAME STARTING!");
      console.log("🎮 Game ID:", data.gameId);
      console.log("🎮 Invite ID:", data.inviteId);
      
      // Dispatch game-start event
      window.dispatchEvent(
        new CustomEvent("game-start", {
          detail: {
            gameId: data.gameId,
            inviteId: data.inviteId,
          },
        })
      );
      break;

    case "invite_declined":
      console.log("❌ Invite declined:", data);
      window.dispatchEvent(
        new CustomEvent("invite-declined", {
          detail: data,
        })
      );
      break;

    /* ───────── Game ───────── */

    case "game_start":
      console.log("🎮 Game starting:", data);
      window.dispatchEvent(
        new CustomEvent("game-start", {
          detail: data,
        })
      );
      break;

    case "ship_placed":
      console.log("🚢 Ship placed:", data);
      window.dispatchEvent(
        new CustomEvent("ship-placed", {
          detail: data,
        })
      );
      break;

    case "shot_result":
      console.log("💥 Shot result:", data);
      window.dispatchEvent(
        new CustomEvent("shot-result", {
          detail: data,
        })
      );
      break;

    case "shot_fired":
      console.log("🎯 Opponent shot fired:", data);
      window.dispatchEvent(
        new CustomEvent("shot-fired", {
          detail: data,
        })
      );
      break;

    case "game_over":
      console.log("🏁 Game over:", data);
      window.dispatchEvent(
        new CustomEvent("game-over", {
          detail: data,
        })
      );
      break;

    case "turn_change":
      console.log("🔄 Turn changed:", data);
      window.dispatchEvent(
        new CustomEvent("turn-change", {
          detail: data,
        })
      );
      break;

    /* ───────── Generic Errors ───────── */

    case "error":
      console.error("❌ Server error:", data.message);
      console.error("❌ Error code:", data.code);
      console.error("❌ Full error:", data);
      window.dispatchEvent(
        new CustomEvent("server-error", {
          detail: data.message,
        })
      );
      break;

    default:
      console.warn("⚠️ Unhandled message TYPE:", data.type);
      console.warn("⚠️ Full message:", JSON.stringify(data, null, 2));
  }
}