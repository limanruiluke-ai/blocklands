"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const WebSocket = require("ws");

const PORT = Number(process.env.PORT) || 3001;
const ROOT = __dirname;
const MAX_PLAYERS = 2;
const BLOCK_TYPES = new Set(["grass", "dirt", "stone", "sand", "wood", "campfire", "leaves", "coal", "iron", "crystal", "berry"]);
const WEAPONS = {
  fists: { damage: 15, range: 4.5, cooldown: 650 },
  woodSword: { damage: 25, range: 4.5, cooldown: 600 },
  stoneSword: { damage: 35, range: 4.8, cooldown: 650 },
  ironSword: { damage: 45, range: 5.2, cooldown: 750 },
  bow: { damage: 30, range: 11, cooldown: 900 },
  "mod-wind-disc-disc": { damage: 28, range: 13, cooldown: 950 },
  "mod-foam-blaster-blaster": { damage: 19, range: 11, cooldown: 700 }
};
const rooms = new Map();
const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function send(socket, message) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

function broadcast(room, message, except) {
  for (const player of room.players.values()) {
    if (player.socket !== except) send(player.socket, message);
  }
}

function cleanName(value) {
  const name = typeof value === "string" ? value.trim().replace(/[<>]/g, "").slice(0, 16) : "";
  return name || "Wanderer";
}

function finiteNumber(value, min, max) {
  return Number.isFinite(value) && value >= min && value <= max;
}

function validPosition(message) {
  return finiteNumber(message.x, -19, 19) &&
    finiteNumber(message.y, -20, 40) &&
    finiteNumber(message.z, -19, 19) &&
    finiteNumber(message.yaw, -Math.PI * 200, Math.PI * 200) &&
    finiteNumber(message.pitch, -Math.PI / 2, Math.PI / 2);
}

function playerSnapshot(player) {
  return {
    id: player.id,
    name: player.name,
    x: player.x,
    y: player.y,
    z: player.z,
    yaw: player.yaw,
    pitch: player.pitch,
    health: player.health,
    hunger: player.hunger,
    pickaxe: player.pickaxe,
    kills: player.kills,
    deaths: player.deaths,
    weapon: player.weapon,
    weapons: Array.from(player.weapons)
  };
}

function closeRoom(room) {
  rooms.delete(room.code);
  for (const player of room.players.values()) {
    if (player.socket.readyState === WebSocket.OPEN) {
      send(player.socket, { type: "room-closed", reason: "The host left the world." });
      player.socket.close(1000, "Room closed");
    }
  }
  room.players.clear();
}

function scheduleRespawn(room, player) {
  if (player.respawnTimer) return;
  player.respawnTimer = setTimeout(() => {
    if (room.players.get(player.id) !== player) return;
    player.respawnTimer = null;
    player.health = 100;
    player.hunger = 65;
    player.x = player.spawnX;
    player.y = 6.15;
    player.z = player.spawnZ;
    player.yaw = player.spawnX < 0 ? -Math.PI / 2 : Math.PI / 2;
    player.pitch = 0;
    send(player.socket, { type: "respawn", player: playerSnapshot(player) });
    broadcast(room, { type: "player-moved", player: playerSnapshot(player) }, player.socket);
  }, 2500);
}

function serveFile(request, response) {
  const rawPath = (request.url || "/").split("?")[0];
  if (request.method === "GET" && rawPath === "/healthz") {
    response.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    });
    response.end(JSON.stringify({ status: "ok" }));
    return;
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(rawPath);
  } catch {
    response.writeHead(400).end("Bad request");
    return;
  }

  const relativePath = decodedPath === "/" ? "index.html" : decodedPath.replace(/^[/\\]+/, "");
  const filePath = path.resolve(ROOT, relativePath);
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
    response.writeHead(403).end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(error.code === "ENOENT" ? 404 : 500).end("Not found");
      return;
    }
    response.writeHead(200, {
      "Content-Type": mimeTypes[path.extname(filePath)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff"
    });
    response.end(content);
  });
}

const server = http.createServer(serveFile);
const wss = new WebSocket.Server({ server, maxPayload: 16 * 1024 });

function handleHandshake(socket, message) {
  const code = typeof message.code === "string" ? message.code.trim().toUpperCase() : "";
  if (!/^[A-Z0-9]{4,6}$/.test(code)) {
    send(socket, { type: "error", message: "Room codes must be 4–6 letters or numbers." });
    return;
  }

  let room;
  if (message.type === "host") {
    if (rooms.has(code)) {
      send(socket, { type: "error", message: "That room code is already in use. Try hosting again." });
      return;
    }
    room = {
      code,
      hostId: null,
      mode: message.mode === "pvp" ? "pvp" : "survival",
      players: new Map(),
      edits: new Map(),
      pickups: new Map()
    };
    rooms.set(code, room);
  } else {
    room = rooms.get(code);
    if (!room) {
      send(socket, { type: "error", message: "Room not found. Check the code and try again." });
      return;
    }
    if (room.players.size >= MAX_PLAYERS) {
      send(socket, { type: "error", message: "That world already has two players." });
      return;
    }
  }

  const id = randomUUID();
  const player = {
    id,
    name: cleanName(message.name),
    socket,
    x: message.type === "host" ? -2.3 : 2.3,
    y: 6.15,
    z: 0,
    spawnX: message.type === "host" ? -2.3 : 2.3,
    spawnZ: 0,
    yaw: message.type === "host" ? -Math.PI / 2 : Math.PI / 2,
    pitch: 0,
    health: 100,
    hunger: 100,
    lastHungerAt: Date.now(),
    lastStarveAt: Date.now(),
    lastEatAt: 0,
    lastVitalsAt: 0,
    pickaxe: false,
    weapons: new Set(["fists"]),
    weapon: "fists",
    kills: 0,
    deaths: 0,
    lastPositionAt: 0,
    lastAttackAt: 0,
    respawnTimer: null
  };
  room.players.set(id, player);
  if (message.type === "host") room.hostId = id;
  socket.player = player;
  socket.room = room;

  send(socket, {
    type: "ready",
    id,
    room: code,
    mode: room.mode,
    host: room.hostId === id,
    self: playerSnapshot(player),
    players: Array.from(room.players.values()).filter(other => other !== player).map(playerSnapshot),
    edits: Array.from(room.edits, ([key, type]) => ({ key, type })),
    pickups: Array.from(room.pickups.values())
  });
  broadcast(room, { type: "player-joined", player: playerSnapshot(player) }, socket);
}

function processMessage(socket, message) {
  if (!message || typeof message !== "object" || Array.isArray(message) || typeof message.type !== "string") return;
  if (!socket.player) {
    if (message.type === "host" || message.type === "join") handleHandshake(socket, message);
    else send(socket, { type: "error", message: "Host or join a room before sending game actions." });
    return;
  }

  const { player, room } = socket;
  if (message.type === "position") {
    if (!validPosition(message)) return;
    const now = Date.now();
    if (now - player.lastPositionAt < 40) return;
    player.lastPositionAt = now;
    player.x = message.x;
    player.y = message.y;
    player.z = message.z;
    player.yaw = message.yaw;
    player.pitch = message.pitch;
    broadcast(room, { type: "player-moved", player: playerSnapshot(player) }, socket);
    return;
  }

  if (message.type === "block") {
    const { x, y, z, action, blockType, minedType } = message;
    if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(z) ||
        !finiteNumber(x, -24, 24) || !finiteNumber(y, 0, 32) || !finiteNumber(z, -24, 24) ||
        !["place", "break"].includes(action) ||
        (action === "place" && !BLOCK_TYPES.has(blockType)) ||
        (action === "break" && !BLOCK_TYPES.has(minedType))) return;
    if (Math.hypot(player.x - x, player.y - y, player.z - z) > 8) return;

    const key = `${x},${y},${z}`;
    const type = action === "break" ? null : blockType;
    if (action === "break" && room.edits.has(key) && room.edits.get(key) === null) return;
    room.edits.set(key, type);
    let drop = null;
    if (action === "break") {
      const itemForBlock = {
        wood: "logs",
        stone: "stone",
        coal: "coal",
        iron: "iron",
        crystal: "crystals",
        leaves: "fiber",
        berry: "berries",
        campfire: "campfire",
        dirt: "dirt",
        grass: "dirt",
        sand: "sand"
      };
      const item = itemForBlock[minedType];
      const count = player.pickaxe && ["stone", "coal", "iron", "crystals"].includes(item) ? 2 : 1;
      drop = { id: randomUUID(), item, count, x, y, z };
      room.pickups.set(drop.id, drop);
    }
    const update = { type: "block-update", key, blockType: type, drop, minedType: action === "break" ? minedType : null, sender: player.id };
    broadcast(room, update, socket);
    send(socket, update);
    return;
  }

  if (message.type === "tool" && message.tool === "pickaxe") {
    player.pickaxe = true;
    broadcast(room, { type: "tool-update", player: player.id, tool: "pickaxe" });
    return;
  }

  if (message.type === "weapon-unlock" && Object.hasOwn(WEAPONS, message.weapon) && message.weapon !== "fists") {
    player.weapons.add(message.weapon);
    player.weapon = message.weapon;
    broadcast(room, { type: "weapon-update", player: player.id, weapon: message.weapon, equipped: true });
    return;
  }

  if (message.type === "weapon-equip" && (message.weapon === "fists" || player.weapons.has(message.weapon))) {
    player.weapon = message.weapon;
    broadcast(room, { type: "weapon-update", player: player.id, weapon: message.weapon, equipped: true });
    return;
  }

  if (message.type === "eat") {
    const now = Date.now();
    if (now - player.lastEatAt < 500 || player.health <= 0) return;
    player.lastEatAt = now;
    player.hunger = Math.min(100, player.hunger + 45);
    player.health = Math.min(100, player.health + 8);
    broadcast(room, { type: "player-vitals", player: player.id, health: player.health, hunger: player.hunger });
    return;
  }

  if (message.type === "pickup") {
    if (typeof message.id !== "string") return;
    const pickup = room.pickups.get(message.id);
    if (!pickup || Math.hypot(player.x - pickup.x, player.y - pickup.y, player.z - pickup.z) > 4) return;
    room.pickups.delete(pickup.id);
    broadcast(room, { type: "pickup-taken", id: pickup.id, picker: player.id, item: pickup.item, count: pickup.count });
    return;
  }

  if (message.type === "attack") {
    if (room.mode !== "pvp") return;
    if (typeof message.target !== "string" || message.target === player.id) return;
    const target = room.players.get(message.target);
    const now = Date.now();
    const weapon = typeof message.weapon === "string" && player.weapons.has(message.weapon) ? message.weapon : "fists";
    const weaponStats = WEAPONS[weapon];
    if (!target || target.health <= 0 || now - player.lastAttackAt < weaponStats.cooldown) return;
    const dx = target.x - player.x;
    const dz = target.z - player.z;
    const distance = Math.hypot(dx, dz);
    const facingX = -Math.sin(player.yaw);
    const facingZ = -Math.cos(player.yaw);
    const alignment = distance === 0 ? 1 : (dx * facingX + dz * facingZ) / distance;
    if (distance > weaponStats.range || alignment < 0.1 || Math.abs(target.y - player.y) > 3.2) return;

    player.lastAttackAt = now;
    target.health = Math.max(0, target.health - weaponStats.damage);
    if (target.health === 0) {
      player.kills += 1;
      target.deaths += 1;
    }
    broadcast(room, {
      type: "combat",
      attacker: player.id,
      target: target.id,
      health: target.health,
      weapon,
      attackerKills: player.kills,
      targetDeaths: target.deaths
    });

    if (target.health === 0) {
      scheduleRespawn(room, target);
    }
  }
}

wss.on("connection", socket => {
  socket.on("message", data => {
    let message;
    try {
      message = JSON.parse(data.toString());
    } catch {
      send(socket, { type: "error", message: "Invalid message format." });
      return;
    }
    processMessage(socket, message);
  });

  socket.on("close", () => {
    const { player, room } = socket;
    if (!player || !room) return;
    room.players.delete(player.id);
    if (player.respawnTimer) clearTimeout(player.respawnTimer);
    if (player.id === room.hostId) {
      closeRoom(room);
    } else {
      broadcast(room, { type: "player-left", id: player.id });
      if (room.players.size === 0) rooms.delete(room.code);
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Blocklands is running at http://localhost:${PORT}`);
  console.log("For online play, expose this server with HTTPS/WSS and set the matching WebSocket address in-game.");
});

setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    for (const player of room.players.values()) {
      if (now - player.lastHungerAt >= 40000) {
        player.lastHungerAt = now;
        player.hunger = Math.max(0, player.hunger - 1);
      }
      if (player.hunger === 0 && now - player.lastStarveAt >= 5000 && player.health > 0) {
        player.lastStarveAt = now;
        player.health = Math.max(0, player.health - 3);
      }
      if (player.health === 0) scheduleRespawn(room, player);
      if (now - player.lastVitalsAt >= 1000) {
        player.lastVitalsAt = now;
        broadcast(room, { type: "player-vitals", player: player.id, health: player.health, hunger: player.hunger });
      }
    }
  }
}, 1000).unref();
