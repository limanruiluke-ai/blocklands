# Blocklands

Blocklands is an original browser voxel adventure with procedural pixel textures, crafting, creative building, exploration goals, online rooms, and a PvP arena. It does not use Minecraft assets or branding.

## Run locally

1. Install Node.js 18 or newer.
2. From `browser-game`, run `npm install` and `npm start`.
3. Open `http://localhost:3001` in a modern browser.

The Node server serves the game and its WebSocket rooms. Three.js and display fonts load from public CDNs, so the browser needs internet access. Opening the game URL in another browser tab on the same computer lets you test both players.

Run the package validation tests from `browser-game` with `npm test`.

## Game modes and progression

- **Survival:** mine resources, craft planks, tools, food, campfires, and weapons; manage hunger and health; explore for sky crystals; build and follow the Trail Journal. Journal goals grant supplies, and solo progress autosaves in browser storage.
- **Creative:** build freely with unlimited blocks and no hunger.
- **PvP Arena:** host a room in PvP mode to duel with a friend. Craft and equip wooden/stone/iron swords or a crystal bow. Attacks are checked by the server for weapon unlock, distance, damage, and cooldown; knockouts award kills and respawn players.
- **Achievements:** complete in-game milestones; achievement progress is stored locally in the browser.
- **Mods:** the Official Mods catalog contains 55 playful, working gameplay modifiers, including Feather Gravity, Triple Trouble, Ice Rink, Blockfall, Party World, and Tiny Planet. Fifty are available as in-game toggles; the other five are official packages installed from the portal, then enabled in the game browser. Effects include gravity and bouncing physics, wind, extra jumps, player scale, falling blocks, day-night cycles, fog, confetti, and hand/camera changes. The Mod Portal keeps separate **Official Mods** and **Community Mods** tabs; packages remain validated data and never run downloaded scripts.

## Mod Portal and package flow

1. From the in-game mod browser, open **Official & Community Mod Portal**. The portal also works directly at `/mod-portal.html`.
2. On **Official Mods**, install a package with its button and confirmation. The package is saved in this browser's origin; return to the game and enable it in **Browse & manage mods**. An open game tab detects an install or uninstall through the browser's same-origin storage event.
3. On **Community Mods**, create a tuning package, import a `.json` package file, or fetch a direct HTTPS JSON link. Imported packages go to a local review queue. Inspect the description and author, then explicitly approve and install; the game still requires you to enable it. Installed community packages can be uninstalled from the portal.
4. Created packages download as `.blocklands-mod.json` files. Share that file yourself, or host the JSON at a direct HTTPS URL with CORS enabled and share the URL. The recipient imports it in their own Mod Portal; the browser never scans Downloads or silently installs files.

The versioned `schemaVersion: 1` manifest is data-only. It supports bounded tuning effects—including gravity, bounce, wind, slippery movement, double/triple jump, player scale, falling blocks, day-night, fog, confetti, camera, and held-item scale—and up to four weapon/recipe definitions using existing game materials. IDs, names, categories, numeric ranges, recipe inputs, package size (32 KB), package count (40), and aggregate browser-storage size (512 KB) are validated. Unknown fields, scripts, executable code, and arbitrary recipe outputs are rejected. Mod cards and imported content render as text rather than HTML. Do not treat community packages as trusted code; they cannot run code.

Example weapon package:

```json
{
  "schemaVersion": 1,
  "id": "my-sky-disc",
  "name": "Sky Disc",
  "version": "1.0.0",
  "author": "Local creator",
  "description": "A lightweight ranged disc.",
  "category": "Projectiles",
  "effect": {},
  "weapons": [
    {
      "id": "mod-my-sky-disc-disc",
      "name": "Sky Disc",
      "icon": "◉",
      "damage": 22,
      "range": 12,
      "cooldown": 900,
      "style": "projectile"
    }
  ],
  "recipes": [
    {
      "id": "mod-my-sky-disc-disc",
      "name": "Sky Disc",
      "icon": "◉",
      "cost": { "sticks": 2, "fiber": 3, "crystals": 1 }
    }
  ]
}
```

Community-created weapons can be crafted, equipped, and fired at blocks in solo worlds; custom online weapons are not authorized by the multiplayer server. Gameplay modifiers are solo-only and do not alter online room physics or PvP.

The community queue and installed packages are local to one browser profile. This project has no public upload endpoint, accounts, shared moderation service, hosted community catalog, or remote install API. Public community publishing requires a separately deployed authenticated backend and moderation process; this local portal does not pretend to provide that.

## Play online and share a room

1. Open the deployed game URL. The server address defaults to the same origin, using `ws://` locally and `wss://` on HTTPS.
2. The host chooses Survival or PvP Arena and clicks **Host a friend**.
3. Use **Copy link** to share a pasteable invite URL. It includes the room code, server address, and mode. Opening it pre-fills the join form; the friend chooses a name and clicks **Join a friend**.

For local network play without deployment, use the host computer's LAN IP and allow inbound TCP port 3001 through its firewall. The invite should use that reachable address, not `localhost`.

## Deploy on Render

The root `render.yaml` is a Render Blueprint for a Node web service rooted at `browser-game`. It uses `npm ci`, starts with `npm start`, accepts Render's `PORT`, and checks `/healthz`. The game and WebSocket endpoint share one origin; Render's HTTPS endpoint is used as WSS by the client.

1. Push this project folder to a GitHub or GitLab repository you control. The current local folder is not connected to a Git repository, so it must be initialized and pushed by you before Render can deploy it.
2. Sign in to Render and connect the Git provider/repository in your Render account.
3. In Render, choose **New → Blueprint**, select that repository, and confirm the `render.yaml` service before creating it.
4. Wait for the service to deploy, then open its assigned `https://<service-name>.onrender.com` address. That is the shareable game URL; copy room invites from that deployed page for friends outside your network.

No repository was published, no account was connected, and no live Render service or public game URL has been created here. Render must be able to access the repository you connect. If the selected Render plan sleeps when idle, its first request after inactivity may take longer while it wakes.

## Limits

Online rooms hold up to two players and exist only in server memory. The host closing the room ends it; world edits are not saved after the room closes. Bags, crafting, achievements, and solo saves are personal. PvP combat, health, hunger, and kills are server managed; fall damage and campfire recovery are solo-only. The mod portal's local review queue is not public moderation. This prototype has no player accounts, multiplayer matchmaking, or persistence across server restarts.

## Controls

- **Desktop:** W A S D to move, mouse to look, Space to jump, Shift to sprint.
- **Mobile:** left joystick to move, swipe the world to look, and Jump / Mine / Place / Hit buttons to act; **Bag & Craft** opens inventory.
- **Left click / Mine:** break the targeted block. **Right click / Place:** place the selected block.
- **1–6** or the hotbar selects a block. **E** or **J** opens inventory and recipes.
- **R:** eat a trail meal. **F** or **Hit:** attack in PvP.
- **F / FIRE:** fire an enabled mod projectile at a targeted block in a solo world.
- **Esc:** release the desktop mouse; choose **Resume world** to continue.
