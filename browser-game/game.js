(() => {
  "use strict";

  const THREE = window.THREE;
  const world = new Map();
  const meshes = [];
  const blockTypes = ["grass", "dirt", "stone", "sand", "wood", "campfire", "leaves", "coal", "iron", "crystal", "berry"];
  const BLOCK_TYPES = blockTypes;
  const colors = {
    grass: 0x79a85e,
    dirt: 0x95764e,
    stone: 0x85877d,
    sand: 0xd5bd7f,
    wood: 0x9b7049,
    campfire: 0x8e5840,
    leaves: 0x70965a,
    coal: 0x444746,
    iron: 0xb6a28d,
    crystal: 0x70d7cf,
    berry: 0x687d50
  };
  const itemInfo = {
    logs: { name: "Wood logs", icon: "🪵" },
    planks: { name: "Planks", icon: "▤" },
    sticks: { name: "Sticks", icon: "╱" },
    stone: { name: "Stone", icon: "◼" },
    dirt: { name: "Dirt", icon: "▪" },
    sand: { name: "Sand", icon: "◌" },
    fiber: { name: "Plant fiber", icon: "❋" },
    berries: { name: "Wild berries", icon: "●" },
    coal: { name: "Coal", icon: "⬟" },
    iron: { name: "Iron ore", icon: "◇" },
    crystals: { name: "Sky crystals", icon: "✧" },
    pickaxe: { name: "Stone pickaxe", icon: "⚒" },
    meal: { name: "Trail meal", icon: "🥣" },
    campfire: { name: "Campfire kit", icon: "🔥" },
    woodSword: { name: "Wooden sword", icon: "🗡️" },
    stoneSword: { name: "Stone sword", icon: "⚔️" },
    ironSword: { name: "Iron sword", icon: "⚔️" },
    bow: { name: "Crystal bow", icon: "🏹" }
  };
  const recipes = [
    { id: "planks", name: "Wooden planks", icon: "▤", cost: { logs: 1 }, output: { planks: 4 } },
    { id: "sticks", name: "Bundle of sticks", icon: "╱", cost: { planks: 2 }, output: { sticks: 4 } },
    { id: "pickaxe", name: "Stone pickaxe", icon: "⚒", cost: { stone: 3, sticks: 2 }, output: { pickaxe: 1 } },
    { id: "meal", name: "Trail meal", icon: "🥣", cost: { berries: 2, fiber: 1 }, output: { meal: 1 } },
    { id: "campfire", name: "Campfire kit", icon: "🔥", cost: { stone: 3, logs: 2 }, output: { campfire: 1 } },
    { id: "woodSword", name: "Wooden sword", icon: "🗡️", cost: { planks: 3, sticks: 1 }, output: { woodSword: 1 }, weapon: true },
    { id: "stoneSword", name: "Stone sword", icon: "⚔️", cost: { stone: 3, sticks: 2 }, output: { stoneSword: 1 }, weapon: true },
    { id: "ironSword", name: "Iron sword", icon: "⚔️", cost: { iron: 3, sticks: 2 }, output: { ironSword: 1 }, weapon: true },
    { id: "bow", name: "Crystal bow", icon: "🏹", cost: { sticks: 3, fiber: 4, crystals: 1 }, output: { bow: 1 }, weapon: true }
  ];
  const WORLD_RADIUS = 19;
  const MAX_REACH = 6;
  const PLAYER_HEIGHT = 1.65;
  const PLAYER_RADIUS = 0.29;
  const SAVE_KEY = "blocklands-save-v2";
  const MOD_SAVE_KEY = "blocklands-mods-v1";
  const ACHIEVEMENT_SAVE_KEY = "blocklands-achievements-v1";
  const modSystem = window.BlocklandsModSystem;
  const builtInMods = window.BLOCKLANDS_MODS;
  let installedPackages = modSystem.readInstalled().filter(mod => !builtInMods.some(builtIn => builtIn.id === mod.id));
  let catalogMods = [...builtInMods, ...installedPackages];
  let modById = new Map(catalogMods.map(mod => [mod.id, mod]));
  const enabledMods = new Set();
  let modCategories = Array.from(new Set(catalogMods.map(mod => mod.category)));
  const baseWeaponIds = ["fists", "woodSword", "stoneSword", "ironSword", "bow"];
  const pvpModWeaponIds = new Set(["mod-wind-disc-disc", "mod-foam-blaster-blaster"]);
  for (const mod of installedPackages) {
    for (const weapon of mod.weapons || []) {
      itemInfo[weapon.id] = { name: weapon.name, icon: weapon.icon, modId: mod.id };
    }
  }
  const tuningKeys = ["speed", "jump", "mining", "reach", "bonusDrop", "oreLoss", "woodDrop", "plantDrop", "everyFourthDrop", "hungerDrain", "campfire", "fallDamage", "maxHealth", "regen", "regenAmount", "mealHunger", "starvation", "berryHeal", "crystalSense", "oreSense", "campfireSense", "pickupRange", "targetDetails", "gravity", "bounce", "wind", "slippery", "doubleJump", "playerScale", "blockGravity", "timeCycle", "fog", "confetti", "projectileScale", "cameraFov", "handScale"];
  let roomState = null;
  const achievements = [
    { id: "first-gather", title: "First Forage", detail: "Collect 5 dropped items.", metric: "itemsCollected", target: 5, icon: "✦" },
    { id: "stocked", title: "Well Stocked", detail: "Collect 50 dropped items.", metric: "itemsCollected", target: 50, icon: "▣" },
    { id: "first-break", title: "Rock & Root", detail: "Break 10 blocks.", metric: "blocksBroken", target: 10, icon: "⛏" },
    { id: "quarry", title: "Open Quarry", detail: "Break 100 blocks.", metric: "blocksBroken", target: 100, icon: "◼" },
    { id: "first-build", title: "A Place to Call Home", detail: "Place 10 blocks.", metric: "blocksPlaced", target: 10, icon: "⌂" },
    { id: "architect", title: "Land Shaper", detail: "Place 50 blocks.", metric: "blocksPlaced", target: 50, icon: "▤" },
    { id: "sky-seeker", title: "Sky Seeker", detail: "Collect 5 sky crystals.", metric: "crystals", target: 5, icon: "✧" },
    { id: "first-forge", title: "First Forge", detail: "Craft a weapon.", metric: "weaponsCrafted", target: 1, icon: "⚔" },
    { id: "armory", title: "Ready for Anything", detail: "Craft 4 weapons.", metric: "weaponsCrafted", target: 4, icon: "🛡" },
    { id: "trail-cook", title: "Trail Cook", detail: "Eat 5 trail meals.", metric: "mealsEaten", target: 5, icon: "🥣" },
    { id: "arena-win", title: "First Knockout", detail: "Win a PvP duel.", metric: "kills", target: 1, icon: "🏆" },
    { id: "arena-veteran", title: "Arena Veteran", detail: "Win 10 PvP duels.", metric: "kills", target: 10, icon: "♛" },
    { id: "long-walk", title: "Long Way Round", detail: "Travel 500 blocks on foot.", metric: "distance", target: 500, icon: "➜" },
    { id: "camp-set", title: "Warm Welcome", detail: "Place a campfire kit.", metric: "campfiresPlaced", target: 1, icon: "🔥" },
    { id: "second-life", title: "Back on Your Feet", detail: "Respawn after a knockout or faint.", metric: "deaths", target: 1, icon: "♥" }
  ];
  const defaultInventory = () => Object.fromEntries(Object.keys(itemInfo).map(item => [item, 0]));
  const inventory = defaultInventory();
  const gameStats = { blocksPlaced: 0, blocksBroken: 0, itemsCollected: 0, weaponsCrafted: 0, mealsEaten: 0, campfiresPlaced: 0, deaths: 0, distance: 0, craftedPickaxe: false, journal: {} };
  const unlockedAchievements = new Set();
  let gameMode = "survival";
  let playerHunger = 100;
  let playerHealth = 100;
  let playerKills = 0;
  let selectedWeapon = "fists";
  let playerWeapons = new Set(["fists"]);
  let selectedBlock = "grass";
  let soloSave = null;
  let autosaveWarningShown = false;

  try {
    const stored = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (stored?.version === 2) soloSave = stored;
  } catch (error) {
    console.warn("Blocklands save could not be read:", error);
  }
  if (soloSave) {
    if (["survival", "creative", "pvp"].includes(soloSave.mode)) gameMode = soloSave.mode;
    if (soloSave.inventory && typeof soloSave.inventory === "object") {
      for (const item of Object.keys(inventory)) {
        const amount = soloSave.inventory[item];
        if (Number.isFinite(amount) && amount >= 0) inventory[item] = Math.min(999, Math.floor(amount));
      }
    }
    if (Number.isFinite(soloSave.health)) playerHealth = THREE.MathUtils.clamp(soloSave.health, 1, 100);
    if (Number.isFinite(soloSave.hunger)) playerHunger = THREE.MathUtils.clamp(soloSave.hunger, 0, 100);
    if (Number.isFinite(soloSave.blocksPlaced)) gameStats.blocksPlaced = Math.max(0, Math.floor(soloSave.blocksPlaced));
    for (const stat of ["blocksBroken", "itemsCollected", "weaponsCrafted", "mealsEaten", "campfiresPlaced", "deaths", "distance"]) {
      if (Number.isFinite(soloSave[stat]) && soloSave[stat] >= 0) gameStats[stat] = soloSave[stat];
    }
    gameStats.craftedPickaxe = Boolean(soloSave.craftedPickaxe);
    selectedWeapon = Object.hasOwn(itemInfo, soloSave.selectedWeapon) ? soloSave.selectedWeapon : "fists";
    playerWeapons = new Set([
      "fists",
      ...baseWeaponIds.slice(1).filter(weapon => inventory[weapon] > 0),
      ...installedPackages.flatMap(mod => (mod.weapons || []).map(weapon => weapon.id)).filter(weapon => inventory[weapon] > 0)
    ]);
    if (soloSave.journal && typeof soloSave.journal === "object") gameStats.journal = soloSave.journal;
  }
  try {
    const storedMods = JSON.parse(localStorage.getItem(MOD_SAVE_KEY) || "[]");
    if (Array.isArray(storedMods)) {
      for (const id of storedMods) if (modById.has(id)) enabledMods.add(id);
    }
  } catch (error) {
    console.warn("Blocklands modifiers could not be read:", error);
  }
  try {
    const storedAchievements = JSON.parse(localStorage.getItem(ACHIEVEMENT_SAVE_KEY) || "null");
    if (storedAchievements?.progress && typeof storedAchievements.progress === "object") {
      for (const stat of Object.keys(gameStats)) {
        const value = storedAchievements.progress[stat];
        if (typeof value === "number" && Number.isFinite(value) && value >= 0) gameStats[stat] = Math.max(gameStats[stat] || 0, value);
      }
      if (Number.isFinite(storedAchievements.progress.kills) && storedAchievements.progress.kills >= 0) playerKills = Math.max(playerKills, storedAchievements.progress.kills);
    }
    if (Array.isArray(storedAchievements?.unlocked)) {
      for (const id of storedAchievements.unlocked) if (achievements.some(achievement => achievement.id === id)) unlockedAchievements.add(id);
    }
  } catch (error) {
    console.warn("Blocklands achievements could not be read:", error);
  }

  function getTuning() {
    const tuning = {
      speed: 1, jump: 1, mining: 1, reach: 0, bonusDrop: 0, oreLoss: 0, woodDrop: 0, plantDrop: 0, everyFourthDrop: 0,
      hungerDrain: 1, campfire: 1, fallDamage: 1, maxHealth: 100, regen: 0, regenAmount: 1,
      mealHunger: 1, starvation: 1, berryHeal: 0, crystalSense: 0, oreSense: 0, campfireSense: 0,
      pickupRange: 1.45, targetDetails: 0, gravity: 1, bounce: 0, wind: 0, slippery: 1, doubleJump: 0,
      playerScale: 1, blockGravity: 0, timeCycle: 0, fog: 1, confetti: 0, projectileScale: 1, cameraFov: 0, handScale: 1
    };
    if (roomState?.connected || gameMode === "pvp") return tuning;
    for (const id of enabledMods) {
      const effect = modById.get(id)?.effect;
      if (!effect) continue;
      for (const [key, value] of Object.entries(effect)) {
        if (!tuningKeys.includes(key)) continue;
        if (["reach", "bonusDrop", "oreLoss", "woodDrop", "plantDrop", "everyFourthDrop", "maxHealth", "berryHeal", "crystalSense", "oreSense", "campfireSense", "targetDetails", "bounce", "wind", "doubleJump", "cameraFov"].includes(key)) tuning[key] += value;
        else if (key === "pickupRange") tuning[key] = Math.max(tuning[key], value);
        else if (key === "regenAmount") tuning[key] = Math.max(tuning[key], value);
        else if (key === "regen" && value < 0) tuning[key] = 0;
        else if (key === "regen") tuning[key] += value;
        else if (["blockGravity", "timeCycle", "confetti"].includes(key)) tuning[key] = Math.max(tuning[key], value);
        else tuning[key] *= value;
      }
    }
    tuning.speed = THREE.MathUtils.clamp(tuning.speed, 0.35, 2.5);
    tuning.jump = THREE.MathUtils.clamp(tuning.jump, 0.4, 2.8);
    tuning.mining = THREE.MathUtils.clamp(tuning.mining, 0.25, 3);
    tuning.reach = THREE.MathUtils.clamp(tuning.reach, -2, 4);
    tuning.bonusDrop = THREE.MathUtils.clamp(tuning.bonusDrop, -1, 0.9);
    tuning.oreLoss = THREE.MathUtils.clamp(tuning.oreLoss, 0, 0.9);
    tuning.hungerDrain = THREE.MathUtils.clamp(tuning.hungerDrain, 0.2, 3);
    tuning.campfire = THREE.MathUtils.clamp(tuning.campfire, 0.25, 3);
    tuning.fallDamage = THREE.MathUtils.clamp(tuning.fallDamage, 0, 3);
    tuning.maxHealth = THREE.MathUtils.clamp(tuning.maxHealth, 40, 160);
    tuning.regen = THREE.MathUtils.clamp(tuning.regen, 0, 2);
    tuning.mealHunger = THREE.MathUtils.clamp(tuning.mealHunger, 0.25, 3);
    tuning.starvation = THREE.MathUtils.clamp(tuning.starvation, 0, 2);
    tuning.berryHeal = THREE.MathUtils.clamp(tuning.berryHeal, 0, 10);
    tuning.crystalSense = THREE.MathUtils.clamp(tuning.crystalSense, 0, 30);
    tuning.oreSense = THREE.MathUtils.clamp(tuning.oreSense, 0, 24);
    tuning.campfireSense = THREE.MathUtils.clamp(tuning.campfireSense, 0, 24);
    tuning.pickupRange = THREE.MathUtils.clamp(tuning.pickupRange, 0.7, 4);
    tuning.targetDetails = THREE.MathUtils.clamp(tuning.targetDetails, 0, 1);
    tuning.gravity = THREE.MathUtils.clamp(tuning.gravity, 0.25, 2.8);
    tuning.bounce = THREE.MathUtils.clamp(tuning.bounce, 0, 1.6);
    tuning.wind = THREE.MathUtils.clamp(tuning.wind, -1.5, 1.5);
    tuning.slippery = THREE.MathUtils.clamp(tuning.slippery, 0.35, 3);
    tuning.doubleJump = Math.floor(THREE.MathUtils.clamp(tuning.doubleJump, 0, 2));
    tuning.playerScale = THREE.MathUtils.clamp(tuning.playerScale, 0.6, 1.5);
    tuning.blockGravity = THREE.MathUtils.clamp(tuning.blockGravity, 0, 1);
    tuning.timeCycle = THREE.MathUtils.clamp(tuning.timeCycle, 0, 1);
    tuning.fog = THREE.MathUtils.clamp(tuning.fog, 0.5, 1.8);
    tuning.confetti = THREE.MathUtils.clamp(tuning.confetti, 0, 1);
    tuning.projectileScale = THREE.MathUtils.clamp(tuning.projectileScale, 0.5, 2);
    tuning.cameraFov = THREE.MathUtils.clamp(tuning.cameraFov, -18, 18);
    tuning.handScale = THREE.MathUtils.clamp(tuning.handScale, 0.6, 1.8);
    return tuning;
  }

  function playerHeight() {
    return PLAYER_HEIGHT * getTuning().playerScale;
  }

  function playerRadius() {
    return PLAYER_RADIUS * getTuning().playerScale;
  }

  function getEnabledModWeapons() {
    return Array.from(enabledMods).flatMap(id => modById.get(id)?.weapons || []);
  }

  function getPlayableWeapons() {
    const modded = getEnabledModWeapons().filter(weapon => !roomState.connected || pvpModWeaponIds.has(weapon.id));
    return [...baseWeaponIds, ...modded.map(weapon => weapon.id)];
  }

  function getWeaponStats(id) {
    const standard = {
      fists: { damage: 15, range: 4.5, cooldown: 650 },
      woodSword: { damage: 25, range: 4.5, cooldown: 600 },
      stoneSword: { damage: 35, range: 4.8, cooldown: 650 },
      ironSword: { damage: 45, range: 5.2, cooldown: 750 },
      bow: { damage: 30, range: 11, cooldown: 900 }
    };
    return standard[id] || getEnabledModWeapons().find(weapon => weapon.id === id) || standard.fists;
  }

  function getCraftingRecipes() {
    const modRecipes = [];
    for (const id of enabledMods) {
      const mod = modById.get(id);
      for (const recipe of mod?.recipes || []) {
        if (roomState.connected && !pvpModWeaponIds.has(recipe.id)) continue;
        modRecipes.push({
          ...recipe,
          output: { [recipe.id]: 1 },
          weapon: true
        });
      }
    }
    return [...recipes, ...modRecipes];
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xb8d0ce);
  scene.fog = new THREE.Fog(0xb8d0ce, 32, 78);
  const daylightSky = new THREE.Color(0xb8d0ce);
  const nightSky = new THREE.Color(0x222849);

  const camera = new THREE.PerspectiveCamera(73, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.rotation.order = "YXZ";
  scene.add(camera);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  document.querySelector("#game").prepend(renderer.domElement);

  const hemisphereLight = new THREE.HemisphereLight(0xf5f2dd, 0x65745c, 2.0);
  scene.add(hemisphereLight);
  const sun = new THREE.DirectionalLight(0xffedc4, 2.3);
  sun.position.set(-25, 42, -18);
  scene.add(sun);

  const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
  const materials = {};
  const faceNames = ["side", "side", "top", "bottom", "side", "side"];

  function makeBlockTexture(type, face) {
    const data = new Uint8Array(16 * 16 * 4);
    let seed = Array.from(type + face).reduce((value, char) => value * 31 + char.charCodeAt(0), 17);
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let y = 0; y < 16; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        let hexColor = colors[type];
        if (type === "grass" && face === "side" && y < 3) hexColor = 0x79a85e;
        if (type === "grass" && face === "bottom") hexColor = colors.dirt;
        if (type === "wood" && face === "side" && x % 4 === 0) hexColor = 0xab7b4f;
        let shade = Math.floor(random() * 25) - 12;
        if (type === "wood" && (face === "top" || face === "bottom")) {
          const ring = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
          if (Math.round(ring) % 3 === 0) shade -= 22;
        }
        if (type === "leaves" && random() < 0.19) shade -= 35;
        const index = (y * 16 + x) * 4;
        data[index] = THREE.MathUtils.clamp(((hexColor >> 16) & 255) + shade, 0, 255);
        data[index + 1] = THREE.MathUtils.clamp(((hexColor >> 8) & 255) + shade, 0, 255);
        data[index + 2] = THREE.MathUtils.clamp((hexColor & 255) + shade, 0, 255);
        data[index + 3] = type === "leaves" && random() < 0.08 ? 0 : 255;
      }
    }

    const texture = new THREE.DataTexture(data, 16, 16, THREE.RGBAFormat);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.needsUpdate = true;
    return texture;
  }

  for (const type of blockTypes) {
    materials[type] = faceNames.map(face => {
      const transparent = type === "leaves";
      return new THREE.MeshStandardMaterial({
        map: makeBlockTexture(type, face),
        roughness: 1,
        metalness: 0,
        emissive: type === "crystal" ? 0x287a78 : type === "campfire" ? 0x71351a : 0x000000,
        emissiveIntensity: type === "crystal" ? 0.3 : type === "campfire" ? 0.2 : 0,
        transparent,
        alphaTest: transparent ? 0.25 : 0
      });
    });
  }

  const keyOf = (x, y, z) => `${x},${y},${z}`;
  const setBlock = (x, y, z, type) => world.set(keyOf(x, y, z), { x, y, z, type });
  const getBlock = (x, y, z) => world.get(keyOf(x, y, z));

  function terrainHeight(x, z) {
    const distance = Math.hypot(x, z);
    if (distance < 3.5) return 4;
    const broad = Math.sin(x * 0.27) * 1.25 + Math.cos(z * 0.22) * 1.2;
    const detail = Math.sin((x + z) * 0.41) * 0.55 + Math.cos((x - z) * 0.34) * 0.45;
    return Math.max(2, Math.min(9, Math.round(4 + broad + detail)));
  }

  function createTerrain() {
    for (let x = -WORLD_RADIUS; x <= WORLD_RADIUS; x += 1) {
      for (let z = -WORLD_RADIUS; z <= WORLD_RADIUS; z += 1) {
        const height = terrainHeight(x, z);
        const sandyPatch = Math.sin(x * 0.17) + Math.cos(z * 0.19) > 1.62;
        for (let y = 0; y <= height; y += 1) {
          let type = "stone";
          if (y === height) type = sandyPatch ? "sand" : "grass";
          else if (y >= height - 3) type = sandyPatch ? "sand" : "dirt";
          else {
            const vein = Math.abs(Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453) % 1;
            if (vein < 0.025) type = "crystal";
            else if (vein < 0.075) type = "iron";
            else if (vein < 0.16) type = "coal";
          }
          setBlock(x, y, z, type);
        }
      }
    }

    for (const [x, z] of [[-5, -12], [8, 11], [14, -4], [-14, 5], [5, -17]]) {
      const base = terrainHeight(x, z) + 1;
      setBlock(x, base, z, "berry");
      if (Math.abs(x + z) % 2 === 0) setBlock(x + 1, terrainHeight(x + 1, z) + 1, z, "berry");
    }

    for (const [x, z] of [[-6, -4], [-11, -7], [10, -12], [13, 8], [-12, 12], [4, -15], [-3, 16]]) {
      const base = terrainHeight(x, z) + 1;
      const trunkHeight = 3 + (Math.abs(x + z) % 2);
      for (let y = 0; y < trunkHeight; y += 1) setBlock(x, base + y, z, "wood");
      for (let dx = -2; dx <= 2; dx += 1) {
        for (let dz = -2; dz <= 2; dz += 1) {
          for (let dy = 1; dy <= 3; dy += 1) {
            if (Math.abs(dx) + Math.abs(dz) + Math.max(0, dy - 1) <= 4 && !(dx === 0 && dz === 0 && dy < 3)) {
              setBlock(x + dx, base + trunkHeight - 2 + dy, z + dz, "leaves");
            }
          }

          for (const [x, z] of [[15, -13], [16, -13], [15, -12]]) {
            setBlock(x, terrainHeight(x, z) + 1, z, "crystal");
          }
        }
      }
    }
  }

  function rebuildMeshes() {
    for (const mesh of meshes) {
      scene.remove(mesh);
      mesh.dispose();
    }
    meshes.length = 0;

    const groups = Object.fromEntries(blockTypes.map(type => [type, []]));
    for (const block of world.values()) groups[block.type].push(block);

    const matrix = new THREE.Matrix4();
    for (const type of blockTypes) {
      const blocks = groups[type];
      if (blocks.length === 0) continue;
      const mesh = new THREE.InstancedMesh(cubeGeometry, materials[type], blocks.length);
      mesh.userData.blocks = blocks;
      for (let index = 0; index < blocks.length; index += 1) {
        const block = blocks[index];
        matrix.makeTranslation(block.x, block.y, block.z);
        mesh.setMatrixAt(index, matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      scene.add(mesh);
      meshes.push(mesh);
    }
  }

  createTerrain();
  const terrainBaseline = new Map(Array.from(world, ([key, block]) => [key, { ...block }]));
  if (Array.isArray(soloSave?.edits)) {
    for (const edit of soloSave.edits) {
      if (typeof edit?.key !== "string" || !/^(-?\d+),(-?\d+),(-?\d+)$/.test(edit.key)) continue;
      if (edit.type === null) world.delete(edit.key);
      else if (BLOCK_TYPES.includes(edit.type)) {
        const [x, y, z] = edit.key.split(",").map(Number);
        setBlock(x, y, z, edit.type);
      }
    }
  }
  rebuildMeshes();

  function resetToTerrain() {
    world.clear();
    for (const [key, block] of terrainBaseline) world.set(key, { ...block });
    rebuildMeshes();
  }

  function surfaceAt(x, z) {
    const bx = Math.round(x);
    const bz = Math.round(z);
    for (let y = 16; y >= 0; y -= 1) {
      const block = getBlock(bx, y, bz);
      if (block && block.type !== "wood" && block.type !== "leaves") return y + 0.5;
    }
    return 0.5;
  }

  function isBlockedAt(x, z, feetY) {
    const minY = Math.floor(feetY + 0.5);
    const maxY = Math.ceil(feetY + playerHeight() + 0.5) - 1;
    for (const offsetX of [-playerRadius(), playerRadius()]) {
      for (const offsetZ of [-playerRadius(), playerRadius()]) {
        const blockX = Math.round(x + offsetX);
        const blockZ = Math.round(z + offsetZ);
        for (let y = minY; y <= maxY; y += 1) {
          if (getBlock(blockX, y, blockZ)) return true;
        }
      }
    }
    return false;
  }

  const player = {
    x: Number.isFinite(soloSave?.position?.x) ? THREE.MathUtils.clamp(soloSave.position.x, -WORLD_RADIUS + 1, WORLD_RADIUS - 1) : 0,
    y: Number.isFinite(soloSave?.position?.y) ? THREE.MathUtils.clamp(soloSave.position.y, 0, 40) : 0,
    z: Number.isFinite(soloSave?.position?.z) ? THREE.MathUtils.clamp(soloSave.position.z, -WORLD_RADIUS + 1, WORLD_RADIUS - 1) : 0,
    yaw: Number.isFinite(soloSave?.position?.yaw) ? soloSave.position.yaw : 0,
    pitch: Number.isFinite(soloSave?.position?.pitch) ? THREE.MathUtils.clamp(soloSave.position.pitch, -1.5, 1.5) : 0,
    velocityY: 0,
    velocityX: 0,
    velocityZ: 0,
    jumpsUsed: 0,
    grounded: true
  };
  player.currentHeight = playerHeight();
  player.y = Math.max(player.y, surfaceAt(player.x, player.z) + player.currentHeight);
  camera.position.set(player.x, player.y, player.z);
  const handRoot = new THREE.Group();
  handRoot.position.set(0.42, -0.46, -0.72);
  camera.add(handRoot);
  const armMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.42, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xb98d69, roughness: 1 })
  );
  armMesh.position.set(0, -0.13, 0.04);
  const heldBlockMesh = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), materials.grass[0]);
  heldBlockMesh.position.set(0.02, -0.27, -0.14);
  const pickaxeMesh = new THREE.Group();
  const pickHandle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.38, 0.055), new THREE.MeshStandardMaterial({ color: 0x996c42 }));
  const pickHead = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.09, 0.1), new THREE.MeshStandardMaterial({ color: 0xb8c3c0, metalness: 0.25, roughness: 0.65 }));
  pickHead.position.y = 0.12;
  pickaxeMesh.add(pickHandle, pickHead);
  pickaxeMesh.position.set(0.01, -0.24, -0.14);
  pickaxeMesh.rotation.z = -0.4;
  const weaponMesh = new THREE.Group();
  const weaponHandle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.28, 0.07), new THREE.MeshStandardMaterial({ color: 0x996c42 }));
  weaponHandle.position.y = -0.25;
  const weaponBlade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.5, 0.055), new THREE.MeshStandardMaterial({ color: 0xb7c4c0, metalness: 0.25, roughness: 0.55 }));
  weaponBlade.position.y = 0.08;
  const weaponGuard = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.065, 0.08), new THREE.MeshStandardMaterial({ color: 0x9b7049 }));
  weaponGuard.position.y = -0.02;
  weaponMesh.add(weaponHandle, weaponBlade, weaponGuard);
  weaponMesh.position.set(0.01, -0.1, -0.16);
  weaponMesh.rotation.z = -0.38;
  const bowMesh = new THREE.Group();
  const bowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, -0.48, 0),
    new THREE.Vector3(0.2, -0.3, 0),
    new THREE.Vector3(0.27, 0, 0),
    new THREE.Vector3(0.2, 0.3, 0),
    new THREE.Vector3(-0.02, 0.48, 0)
  ]);
  const bowMaterial = new THREE.MeshStandardMaterial({ color: 0x9b7049, roughness: 0.85 });
  bowMesh.add(new THREE.Mesh(new THREE.TubeGeometry(bowCurve, 14, 0.035, 5, false), bowMaterial));
  const bowStringGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.02, -0.48, 0), new THREE.Vector3(-0.02, 0.48, 0)]);
  bowMesh.add(new THREE.Line(bowStringGeometry, new THREE.LineBasicMaterial({ color: 0xe7dfc4 })));
  bowMesh.position.set(0.02, -0.08, -0.14);
  bowMesh.rotation.z = -0.25;
  handRoot.add(armMesh, heldBlockMesh, pickaxeMesh, weaponMesh, bowMesh);
  const particles = [];
  const modProjectiles = [];

  const isTouchDevice = window.matchMedia("(pointer: coarse)").matches || window.innerWidth <= 700;
  const remotePlayers = new Map();
  const pickups = new Map();
  const pickupMaterials = Object.fromEntries(Object.entries({
    logs: 0x9b7049, planks: 0xb58a5b, sticks: 0xa57e4f, stone: 0x92948a,
    dirt: 0x95764e, sand: 0xd5bd7f, fiber: 0x91aa65, berries: 0xd75c75,
    coal: 0x46494a, iron: 0xb6a28d, crystals: 0x70d7cf, pickaxe: 0xb8c3c0,
    meal: 0xe7bd65, campfire: 0xef995a
  }).map(([item, color]) => [item, new THREE.MeshStandardMaterial({ color, roughness: 0.72, emissive: color, emissiveIntensity: item === "crystals" ? 0.16 : 0 })]));
  roomState = { socket: null, id: null, code: null, connected: false, host: false, pvp: false };
  let gameActive = false;
  let fallbackMouseLook = false;
  let playerName = "Wanderer";
  let lastPositionSentAt = 0;
  let lastAttackSentAt = 0;
  let touchMove = { x: 0, y: 0 };
  let joystickPointerId = null;
  let lookPointerId = null;
  let lastLookPoint = null;

  function sendNetwork(message) {
    if (roomState.connected && roomState.socket?.readyState === WebSocket.OPEN) {
      roomState.socket.send(JSON.stringify(message));
    }
  }

  function makeNameSprite(name) {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const context = canvas.getContext("2d");
    context.fillStyle = "rgba(25, 36, 30, 0.84)";
    context.beginPath();
    context.roundRect(6, 8, 244, 48, 12);
    context.fill();
    context.fillStyle = "#f6f1e4";
    context.font = "600 26px sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(name.slice(0, 16), 128, 33);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
    sprite.scale.set(2.2, 0.55, 1);
    sprite.position.y = 2.45;
    return sprite;
  }

  function createRemotePlayer(data) {
    if (remotePlayers.has(data.id)) return remotePlayers.get(data.id);
    let hash = 0;
    for (const char of data.id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    const tint = new THREE.Color().setHSL((hash % 360) / 360, 0.48, 0.57);
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.85 });
    const skinMaterial = new THREE.MeshStandardMaterial({ color: 0xd7b58d, roughness: 1 });
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.95, 0.42), bodyMaterial);
    body.position.y = 0.98;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.58), skinMaterial);
    head.position.y = 1.75;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.44, 0.38), new THREE.MeshStandardMaterial({ color: 0x39463d }));
    legs.position.y = 0.28;
    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.64, 0.24), skinMaterial);
    leftArm.position.set(-0.47, 0.95, 0);
    const rightArm = leftArm.clone();
    rightArm.position.x = 0.47;
    for (const part of [body, head, legs, leftArm, rightArm]) {
      part.userData.playerId = data.id;
      part.castShadow = false;
      group.add(part);
    }
    group.add(makeNameSprite(data.name));

    const healthCanvas = document.createElement("canvas");
    healthCanvas.width = 128;
    healthCanvas.height = 16;
    const healthTexture = new THREE.CanvasTexture(healthCanvas);
    const healthSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: healthTexture, depthTest: false }));
    healthSprite.scale.set(1.05, 0.12, 1);
    healthSprite.position.y = 2.08;
    group.add(healthSprite);

    const avatar = {
      group,
      name: data.name,
      leftArm,
      rightArm,
      legs,
      target: { x: data.x, y: data.y, z: data.z, yaw: data.yaw },
      health: data.health ?? 100,
      healthCanvas,
      healthTexture
    };
    remotePlayers.set(data.id, avatar);
    scene.add(group);
    updateRemoteHealth(data.id, avatar.health);
    updateRemotePlayer(data);
    return avatar;
  }

  function updateRemoteHealth(id, health) {
    const avatar = remotePlayers.get(id);
    if (!avatar) return;
    avatar.health = health;
    const context = avatar.healthCanvas.getContext("2d");
    context.clearRect(0, 0, avatar.healthCanvas.width, avatar.healthCanvas.height);
    context.fillStyle = "#202920";
    context.fillRect(0, 0, 128, 16);
    context.fillStyle = health > 35 ? "#75bb71" : "#df765f";
    context.fillRect(2, 2, 124 * Math.max(0, health) / 100, 12);
    avatar.healthTexture.needsUpdate = true;
  }

  function updateRemotePlayer(data) {
    const avatar = createRemotePlayer(data);
    avatar.target = { x: data.x, y: data.y, z: data.z, yaw: data.yaw };
    if (Number.isFinite(data.health)) updateRemoteHealth(data.id, data.health);
  }

  function removeRemotePlayer(id) {
    const avatar = remotePlayers.get(id);
    if (!avatar) return;
    scene.remove(avatar.group);
    avatar.group.traverse(object => {
      if (object.isSprite && object.material.map) object.material.map.dispose();
    });
    remotePlayers.delete(id);
  }

  function updateRoomHUD() {
    const roomPill = document.querySelector("#room-pill");
    roomPill.classList.toggle("hidden", !roomState.connected);
    document.querySelector("#room-code-label").textContent = roomState.code || "";
    document.querySelector(".status-dot").classList.toggle("online", roomState.connected);
    document.querySelector("#player-status").classList.toggle("hidden", !roomState.connected);
    document.querySelector("#player-name-label").textContent = playerName;
    document.querySelector("#room-status").textContent = roomState.connected ? `${roomState.pvp ? "PVP ARENA" : "WORLD"} · ${remotePlayers.size + 1} / 2` : "OFFLINE";
    document.querySelector("#health-fill").style.width = `${playerHealth}%`;
    document.querySelector("#health-value").textContent = String(playerHealth);
    document.querySelector("#kill-count").textContent = `K ${playerKills}`;
    const hasLocalProjectile = !roomState.connected && getEnabledModWeapons().some(weapon => weapon.id === selectedWeapon && weapon.style === "projectile");
    const attackButton = document.querySelector("#touch-attack");
    attackButton.classList.toggle("hidden", !(roomState.pvp || hasLocalProjectile));
    attackButton.textContent = hasLocalProjectile ? "FIRE" : "HIT";
  }

  function applyBlockEdit(key, type) {
    const [x, y, z] = key.split(",").map(Number);
    if (![x, y, z].every(Number.isInteger)) return;
    if (type === null) world.delete(key);
    else if (BLOCK_TYPES.includes(type)) setBlock(x, y, z, type);
    rebuildMeshes();
  }

  function setConnectionMessage(message, isError) {
    const state = document.querySelector("#connection-state");
    state.textContent = message;
    state.classList.toggle("error", Boolean(isError));
  }

  function handleNetworkMessage(message) {
    if (message.type === "ready") {
      roomState.id = message.id;
      roomState.code = message.room;
      roomState.host = Boolean(message.host);
      roomState.connected = true;
      roomState.pvp = message.mode === "pvp";
      gameMode = roomState.pvp ? "pvp" : "survival";
      if (message.self) {
        player.x = message.self.x;
        player.y = message.self.y;
        player.z = message.self.z;
        player.yaw = message.self.yaw;
        player.pitch = message.self.pitch;
        playerHealth = message.self.health ?? 100;
        playerHunger = message.self.hunger ?? 100;
        playerKills = message.self.kills ?? 0;
        playerWeapons = new Set(["fists", ...(Array.isArray(message.self.weapons) ? message.self.weapons : [])]);
        if (playerWeapons.has(message.self.weapon)) selectedWeapon = message.self.weapon;
        camera.position.set(player.x, player.y, player.z);
        camera.rotation.set(player.pitch, player.yaw, 0);
      }
      for (const edit of message.edits || []) applyBlockEdit(edit.key, edit.type);
      for (const pickup of message.pickups || []) spawnItemDrop(pickup);
      if (inventory.pickaxe > 0) sendNetwork({ type: "tool", tool: "pickaxe" });
      for (const weapon of getPlayableWeapons().filter(id => id !== "fists")) {
        if (inventory[weapon] > 0) sendNetwork({ type: "weapon-unlock", weapon });
      }
      if (selectedWeapon === "fists" || inventory[selectedWeapon] > 0) sendNetwork({ type: "weapon-equip", weapon: selectedWeapon });
      for (const other of message.players || []) updateRemotePlayer(other);
      updateRoomHUD();
      updateSurvivalHUD();
      document.querySelector("#menu-actions").classList.add("hidden");
      document.querySelector("#join-form").classList.add("hidden");
      document.querySelector("#play-button").classList.remove("hidden");
      document.querySelector("#play-button").innerHTML = `Enter room ${roomState.code} <span>→</span>`;
      document.querySelector(".mode-picker").classList.add("hidden");
      setConnectionMessage(roomState.host
        ? `${roomState.pvp ? "PvP Arena" : "World"} ready. Share code ${roomState.code} or copy an invite link.`
        : `Connected to ${message.mode === "pvp" ? "the PvP Arena" : "your friend's world"}.`, false);
      updateSurvivalHUD();
      updateHeldItem();
      return;
    }
    if (message.type === "error") {
      setConnectionMessage(message.message || "Connection error.", true);
      return;
    }
    if (message.type === "player-joined" || message.type === "player-moved") {
      updateRemotePlayer(message.player);
      updateRoomHUD();
      if (message.type === "player-joined") showMessage(`${message.player.name} joined the world`);
      return;
    }
    if (message.type === "player-left") {
      const avatar = remotePlayers.get(message.id);
      removeRemotePlayer(message.id);
      updateRoomHUD();
      if (avatar) showMessage("Your friend left the world");
      return;
    }
    if (message.type === "block-update") {
      applyBlockEdit(message.key, message.blockType);
      spawnItemDrop(message.drop);
      if (message.sender === roomState.id && message.minedType) addProgress("blocksBroken", 1);
      if (message.sender !== roomState.id) {
        startSwing();
        if (message.drop) spawnBreakParticles({ ...message.drop, type: message.minedType });
      }
      return;
    }
    if (message.type === "pickup-taken") {
      removePickup(message.id);
      if (message.picker === roomState.id && Object.hasOwn(itemInfo, message.item) && Number.isInteger(message.count) && message.count > 0 && message.count <= 16) {
        inventory[message.item] = Math.min(999, inventory[message.item] + message.count);
        addProgress("itemsCollected", message.count);
        if (message.item === "berries" && getTuning().berryHeal > 0) {
          playerHealth = Math.min(getTuning().maxHealth, playerHealth + getTuning().berryHeal * message.count);
          updateSurvivalHUD();
        }
        showMessage(`+${message.count} ${itemInfo[message.item].name}`);
        refreshInventory();
      }
      return;
    }
    if (message.type === "tool-update") {
      if (message.player === roomState.id) inventory.pickaxe = Math.max(1, inventory.pickaxe);
      if (message.player === roomState.id) gameStats.craftedPickaxe = true;
      updateHeldItem();
      return;
      return;
    }
    if (message.type === "weapon-update") {
      if (message.player === roomState.id && getPlayableWeapons().includes(message.weapon) && message.weapon !== "fists") {
        playerWeapons.add(message.weapon);
        if (message.equipped) selectedWeapon = message.weapon;
        updateHeldItem();
        renderInventory();
      }
      return;
    }
    if (message.type === "combat") {
      if (message.attacker !== roomState.id) {
        const attackerAvatar = remotePlayers.get(message.attacker);
        const targetPosition = message.target === roomState.id
          ? new THREE.Vector3(player.x, player.y - 0.45, player.z)
          : remotePlayers.get(message.target)?.group.position.clone();
        if (attackerAvatar && targetPosition) {
          const launch = attackerAvatar.group.position.clone();
          launch.y += playerHeight() * 0.65;
          spawnModProjectile(message.weapon, launch, targetPosition);
        }
      }
      if (message.attacker === roomState.id && Number.isFinite(message.attackerKills)) playerKills = message.attackerKills;
      if (message.target === roomState.id) {
        playerHealth = message.health;
        if (playerHealth <= 0) addProgress("deaths", 1);
        updateRoomHUD();
        updateSurvivalHUD();
        showMessage(playerHealth > 0 ? `You were hit · ${playerHealth} HP` : "Knocked out · respawning...");
      } else if (message.attacker === roomState.id) {
        checkAchievements();
        updateRemoteHealth(message.target, message.health);
        updateRoomHUD();
        showMessage(message.health === 0 ? "Opponent knocked out!" : "Hit landed!");
      } else {
        updateRemoteHealth(message.target, message.health);
      }
      return;
    }
    if (message.type === "player-vitals") {
      if (message.player === roomState.id) {
        playerHealth = message.health;
        playerHunger = message.hunger;
        updateSurvivalHUD();
        updateRoomHUD();
      } else {
        updateRemoteHealth(message.player, message.health);
      }
      return;
    }
    if (message.type === "respawn") {
      if (message.player.id === roomState.id) {
        player.x = message.player.x;
        player.y = message.player.y;
        player.z = message.player.z;
        player.yaw = message.player.yaw;
        player.pitch = message.player.pitch;
        playerHealth = message.player.health;
        playerHunger = message.player.hunger ?? 65;
        playerWeapons = new Set(["fists", ...(Array.isArray(message.player.weapons) ? message.player.weapons : [])]);
        selectedWeapon = message.player.weapon || "fists";
        addProgress("deaths", 1);
        player.grounded = true;
        camera.position.set(player.x, player.y, player.z);
        updateRoomHUD();
        showMessage("Back in the world");
      } else {
        updateRemotePlayer(message.player);
      }
      return;
    }
    if (message.type === "room-closed") {
      setConnectionMessage(message.reason || "The room closed.", true);
      leaveRoom(false);
    }
  }

  function connectToRoom(action, code, requestedMode) {
    let address = document.querySelector("#server-url").value.trim();
    playerName = document.querySelector("#player-name").value.trim().slice(0, 16) || "Wanderer";
    saveSolo();
    restoreSoloState();
    resetToTerrain();
    for (const id of pickups.keys()) removePickup(id);
    const roomMode = action === "host" && requestedMode === "pvp" ? "pvp" : "survival";
    gameMode = roomMode;
    let socket;
    try {
      const parsed = new URL(address);
      if (!["ws:", "wss:"].includes(parsed.protocol)) throw new Error("Use a ws:// or wss:// server address.");
      if (action === "host" && ["localhost", "127.0.0.1", "::1"].includes(parsed.hostname) &&
          window.location.hostname.toLowerCase() !== "localhost") {
        parsed.hostname = window.location.hostname;
        address = parsed.href;
        document.querySelector("#server-url").value = address;
      }
      socket = new WebSocket(parsed.href);
    } catch (error) {
      loadSoloWorld();
      restoreSoloState();
      setConnectionMessage(error.message || "Enter a valid server address.", true);
      return;
    }

    roomState.socket = socket;
    setConnectionMessage("Connecting to the world...", false);
    socket.addEventListener("open", () => {
      if (roomState.socket !== socket) return;
      socket.send(JSON.stringify({ type: action, code, name: playerName, mode: roomMode }));
    });
    socket.addEventListener("message", event => {
      if (roomState.socket !== socket) return;
      let message;
      try {
        message = JSON.parse(event.data);
      } catch {
        setConnectionMessage("The server sent an unreadable response.", true);
        return;
      }
      handleNetworkMessage(message);
      if (message.type === "error") socket.close();
    });
    socket.addEventListener("error", () => {
      if (roomState.socket !== socket) return;
      setConnectionMessage("Couldn't reach that server. Check the address and make sure it is running.", true);
    });
    socket.addEventListener("close", () => {
      if (roomState.socket !== socket) return;
      const wasConnected = roomState.connected;
      roomState.connected = false;
      roomState.id = null;
      roomState.code = null;
      roomState.socket = null;
      for (const id of remotePlayers.keys()) removeRemotePlayer(id);
      for (const id of pickups.keys()) removePickup(id);
      if (wasConnected) {
        restoreSoloState();
        loadSoloWorld();
      } else {
        restoreSoloState();
        loadSoloWorld();
      }
      updateRoomHUD();
      if (wasConnected) showMessage("Disconnected from the online world");
    });
  }

  function leaveRoom(closeSocket) {
    const socket = roomState.socket;
    if (closeSocket !== false && socket) socket.close();
    roomState.connected = false;
    roomState.id = null;
    roomState.code = null;
    roomState.socket = null;
    roomState.host = false;
    roomState.pvp = false;
    for (const id of remotePlayers.keys()) removeRemotePlayer(id);
    for (const id of pickups.keys()) removePickup(id);
    restoreSoloState();
    loadSoloWorld();
    gameActive = false;
    inventoryOpen = false;
    inventoryPanel.classList.add("hidden");
    welcome.classList.remove("hidden");
    document.querySelector(".mode-picker").classList.remove("hidden");
    document.querySelector("#hotbar").classList.add("hidden");
    document.querySelector("#controls-card").classList.add("hidden");
    document.querySelector("#mobile-controls").classList.add("hidden");
    document.querySelector("#crosshair").classList.add("hidden");
    updateSurvivalHUD();
    document.querySelector("#player-name").disabled = false;
    updateRoomHUD();
  }

  const keys = new Set();
  const raycaster = new THREE.Raycaster();
  const screenCenter = new THREE.Vector2(0, 0);
  const welcome = document.querySelector("#welcome");
  const toast = document.querySelector("#toast-message");
  const targetHint = document.querySelector("#target-hint");
  const inventoryPanel = document.querySelector("#inventory-panel");
  let inventoryOpen = false;
  let achievementsOpen = false;
  let swingTime = 0;
  let miningCooldown = 0;
  let hungerTimer = 0;
  let starvationTimer = 0;
  let campfireTimer = 0;
  let regenerationTimer = 0;
  let soloRespawnAt = 0;
  let fallStartY = player.y;
  let movementAmount = 0;
  let walkPhase = 0;
  let nextAutosaveAt = 0;
  let nextFallingBlockAt = 0;
  let lastTime = performance.now();
  let lastToastAt = 0;

  function showMessage(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    lastToastAt = performance.now();
  }

  const goals = [
    { id: "wood", title: "Gather your first supplies", description: "logs", target: 5, reward: { fiber: 2 } },
    { id: "tool", title: "Make a stone pickaxe", description: "crafted", target: 1, reward: { berries: 3 } },
    { id: "crystals", title: "Find the sky crystals", description: "crystals", target: 3, reward: { meal: 1 } },
    { id: "builder", title: "Build a little shelter", description: "blocks", target: 10, reward: { campfire: 1 } },
    { id: "armory", title: "Forge your first weapon", description: "weapon", target: 1, reward: { berries: 2 } },
    { id: "crystal-cache", title: "Gather a crystal cache", description: "crystals", target: 5, reward: { iron: 2 } }
  ];

  function getAchievementValue(metric) {
    if (metric === "crystals") return inventory.crystals;
    if (metric === "kills") return playerKills;
    return Number(gameStats[metric]) || 0;
  }

  function saveAchievements() {
    const progress = {};
    for (const achievement of achievements) progress[achievement.metric] = getAchievementValue(achievement.metric);
    try {
      localStorage.setItem(ACHIEVEMENT_SAVE_KEY, JSON.stringify({ progress, unlocked: Array.from(unlockedAchievements) }));
    } catch (error) {
      console.warn("Blocklands achievements could not be saved:", error);
    }
  }

  function renderAchievements() {
    const unlockedCount = unlockedAchievements.size;
    document.querySelector("#achievement-count").textContent = `${unlockedCount} / ${achievements.length}`;
    document.querySelector("#creative-achievement-count").textContent = `${unlockedCount} / ${achievements.length}`;
    document.querySelector("#achievement-progress").textContent = `${unlockedCount} of ${achievements.length} milestones complete`;
    const list = document.querySelector("#achievement-list");
    list.replaceChildren();
    for (const achievement of achievements) {
      const progress = Math.min(achievement.target, getAchievementValue(achievement.metric));
      const unlocked = unlockedAchievements.has(achievement.id);
      const card = document.createElement("article");
      card.className = `achievement-card${unlocked ? " unlocked" : ""}`;
      const icon = document.createElement("span");
      icon.className = "achievement-icon";
      icon.textContent = achievement.icon;
      const detail = document.createElement("div");
      detail.className = "achievement-detail";
      const title = document.createElement("strong");
      title.textContent = achievement.title;
      const description = document.createElement("small");
      description.textContent = unlocked ? "Unlocked" : achievement.detail;
      const track = document.createElement("div");
      track.className = "achievement-track";
      const fill = document.createElement("i");
      fill.style.width = `${progress / achievement.target * 100}%`;
      track.append(fill);
      detail.append(title, description, track);
      const count = document.createElement("b");
      count.textContent = `${progress}/${achievement.target}`;
      card.append(icon, detail, count);
      list.append(card);
    }
  }

  function checkAchievements() {
    let newlyUnlocked = false;
    for (const achievement of achievements) {
      if (unlockedAchievements.has(achievement.id) || getAchievementValue(achievement.metric) < achievement.target) continue;
      unlockedAchievements.add(achievement.id);
      newlyUnlocked = true;
      if (gameActive) showMessage(`Achievement unlocked: ${achievement.title}`);
    }
    saveAchievements();
    renderAchievements();
    if (newlyUnlocked && !roomState.connected) queueSave();
  }

  function addProgress(metric, amount) {
    if (!Object.hasOwn(gameStats, metric) || !Number.isFinite(amount) || amount <= 0) return;
    gameStats[metric] += amount;
    checkAchievements();
  }

  function renderMods() {
    const search = document.querySelector("#mod-search").value.trim().toLowerCase();
    const category = document.querySelector("#mod-category").value;
    const list = document.querySelector("#mod-list");
    list.replaceChildren();
    const matching = catalogMods.filter(mod =>
      (category === "all" || mod.category === category) &&
      (!search || `${mod.name} ${mod.category} ${mod.description}`.toLowerCase().includes(search))
    );
    for (const mod of matching) {
      const card = document.createElement("article");
      card.className = `mod-card${enabledMods.has(mod.id) ? " enabled" : ""}`;
      const text = document.createElement("div");
      text.className = "mod-card-copy";
      const heading = document.createElement("strong");
      heading.textContent = mod.name;
      const categoryLabel = document.createElement("span");
      categoryLabel.textContent = mod.category;
      const description = document.createElement("p");
      description.textContent = mod.description;
      text.append(heading, categoryLabel, description);
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "mod-toggle";
      toggle.setAttribute("aria-pressed", String(enabledMods.has(mod.id)));
      toggle.textContent = enabledMods.has(mod.id) ? "ON" : "OFF";
      toggle.addEventListener("click", () => {
        if (roomState.connected) {
          showMessage("Built-in modifiers are solo-only; leave the online room first");
          return;
        }
        if (enabledMods.has(mod.id)) enabledMods.delete(mod.id);
        else enabledMods.add(mod.id);
        if (!enabledMods.has(mod.id) && (mod.weapons || []).some(weapon => weapon.id === selectedWeapon)) selectedWeapon = "fists";
        try {
          localStorage.setItem(MOD_SAVE_KEY, JSON.stringify(Array.from(enabledMods)));
        } catch (error) {
          console.warn("Blocklands modifiers could not be saved:", error);
        }
        renderMods();
        renderInventory();
        updateHeldItem();
        showMessage(`${mod.name} ${enabledMods.has(mod.id) ? "enabled" : "disabled"}`);
        if (gameActive) {
          updateSurvivalHUD();
          queueSave();
        }
      });
      card.append(text, toggle);
      list.append(card);
    }
    document.querySelector("#mod-enabled-count").textContent = `${enabledMods.size} enabled · ${matching.length} shown`;
    if (!matching.length) {
      const empty = document.createElement("p");
      empty.className = "mod-empty";
      empty.textContent = "No modifiers match that search.";
      list.append(empty);
    }
  }

  function refreshInstalledPackages() {
    const nextPackages = modSystem.readInstalled().filter(mod => !builtInMods.some(builtIn => builtIn.id === mod.id));
    const nextIds = new Set(nextPackages.map(mod => mod.id));
    for (const [item, info] of Object.entries(itemInfo)) {
      if (info.modId && !nextPackages.some(mod => mod.id === info.modId)) {
        delete itemInfo[item];
        delete inventory[item];
        playerWeapons.delete(item);
        if (selectedWeapon === item) selectedWeapon = "fists";
      }
    }
    installedPackages = nextPackages;
    for (const mod of installedPackages) {
      for (const weapon of mod.weapons || []) {
        itemInfo[weapon.id] = { name: weapon.name, icon: weapon.icon, modId: mod.id };
        if (!Number.isFinite(inventory[weapon.id])) inventory[weapon.id] = 0;
      }
    }
    catalogMods = [...builtInMods, ...installedPackages];
    modById = new Map(catalogMods.map(mod => [mod.id, mod]));
    for (const id of enabledMods) if (!modById.has(id)) enabledMods.delete(id);
    try {
      localStorage.setItem(MOD_SAVE_KEY, JSON.stringify(Array.from(enabledMods)));
    } catch (error) {
      console.warn("Blocklands modifiers could not be saved:", error);
    }
    modCategories = Array.from(new Set(catalogMods.map(mod => mod.category)));
    const categorySelect = document.querySelector("#mod-category");
    const selectedCategory = categorySelect.value;
    categorySelect.replaceChildren(new Option("All categories", "all"));
    for (const category of modCategories) categorySelect.add(new Option(category, category));
    if (modCategories.includes(selectedCategory)) categorySelect.value = selectedCategory;
    renderMods();
    renderInventory();
    updateHeldItem();
    updateSurvivalHUD();
    if (gameActive) queueSave();
  }

  function itemCount(item) {
    if (gameMode === "creative" && ["grass", "dirt", "stone", "sand", "logs", "fiber", "coal", "iron", "crystals", "berries", "campfire"].includes(item)) return 999;
    return inventory[item] || 0;
  }

  function hasMaterials(recipe) {
    return gameMode === "creative" || (
      Object.entries(recipe.cost).every(([item, amount]) => itemCount(item) >= amount) &&
      Object.entries(recipe.output).every(([item, amount]) => itemCount(item) + amount <= 999)
    );
  }

  function updateSurvivalHUD() {
    const tuning = getTuning();
    if (!roomState.connected) playerHealth = Math.min(playerHealth, tuning.maxHealth);
    document.querySelector("#survival-hud").classList.toggle("hidden", !gameActive || gameMode === "creative");
    document.querySelector("#creative-actions").classList.toggle("hidden", !gameActive || gameMode !== "creative");
    document.querySelector("#survival-health-fill").style.width = `${Math.min(100, playerHealth / tuning.maxHealth * 100)}%`;
    document.querySelector("#survival-health-value").textContent = `${Math.ceil(playerHealth)}/${tuning.maxHealth}`;
    document.querySelector("#hunger-fill").style.width = `${playerHunger}%`;
    document.querySelector("#hunger-value").textContent = String(Math.ceil(playerHunger));
    document.querySelector("#hunger-row").classList.toggle("hidden", gameMode === "creative");
    const activeGoal = goals.find(goal => !gameStats.journal[goal.id]);
    if (!activeGoal) {
      document.querySelector("#quest-title").textContent = "Trailblazer — all goals complete!";
      document.querySelector("#quest-progress").textContent = "A world well explored.";
      document.querySelector("#quest-fill").style.width = "100%";
      return;
    }

    let progress = 0;
    let progressLabel = "";
    if (activeGoal.id === "wood") {
      progress = Math.min(activeGoal.target, inventory.logs);
      progressLabel = `${progress} / ${activeGoal.target} logs`;
    } else if (activeGoal.id === "tool") {
      progress = gameStats.craftedPickaxe ? 1 : 0;
      progressLabel = gameStats.craftedPickaxe ? "crafted" : "open your bag to craft";
    } else if (activeGoal.id === "crystals" || activeGoal.id === "crystal-cache") {
      progress = Math.min(activeGoal.target, inventory.crystals);
      progressLabel = `${progress} / ${activeGoal.target} crystals`;
    } else if (activeGoal.id === "armory") {
      progress = Math.min(activeGoal.target, gameStats.weaponsCrafted);
      progressLabel = `${progress} / ${activeGoal.target} weapons`;
    } else {
      progress = Math.min(activeGoal.target, gameStats.blocksPlaced);
      progressLabel = `${progress} / ${activeGoal.target} blocks`;
    }
    document.querySelector("#quest-title").textContent = activeGoal.title;
    document.querySelector("#quest-progress").textContent = progressLabel;
    document.querySelector("#quest-fill").style.width = `${progress / activeGoal.target * 100}%`;
  }

  function renderInventory() {
    const inventoryList = document.querySelector("#inventory-list");
    inventoryList.className = "inventory-grid";
    inventoryList.replaceChildren();
    for (const [item, info] of Object.entries(itemInfo)) {
      if (info.modId && !enabledMods.has(info.modId) && !inventory[item]) continue;
      const cell = document.createElement("div");
      cell.className = "inventory-cell";
      const amount = gameMode === "creative" && ["dirt", "stone", "sand", "logs", "fiber", "coal", "iron", "crystals", "berries", "campfire"].includes(item) ? "∞" : itemCount(item);
      const icon = document.createElement("span");
      icon.className = "inventory-emoji";
      icon.textContent = info.icon;
      const label = document.createElement("span");
      const name = document.createElement("span");
      name.className = "inventory-item-name";
      name.textContent = info.name;
      const count = document.createElement("span");
      count.className = "inventory-count";
      count.textContent = String(amount);
      label.append(name, count);
      cell.append(icon, label);
      inventoryList.append(cell);
    }
    const loadout = document.querySelector("#weapon-loadout");
    loadout.replaceChildren();
    const loadoutTitle = document.createElement("div");
    loadoutTitle.className = "loadout-title";
    loadoutTitle.textContent = `EQUIPPED WEAPON · ${itemInfo[selectedWeapon]?.name || "Fists"}`;
    loadout.append(loadoutTitle);
    for (const weapon of getPlayableWeapons()) {
      if (weapon !== "fists" && inventory[weapon] < 1) continue;
      const equip = document.createElement("button");
      equip.type = "button";
      equip.className = `weapon-option${selectedWeapon === weapon ? " selected" : ""}`;
      equip.textContent = weapon === "fists" ? "Fists" : itemInfo[weapon]?.name || weapon;
      equip.addEventListener("click", () => equipWeapon(weapon));
      loadout.append(equip);
    }
    const recipeList = document.querySelector("#recipe-list");
    recipeList.replaceChildren();
    for (const recipe of getCraftingRecipes()) {
      const card = document.createElement("div");
      card.className = "recipe-card";
      const costText = Object.entries(recipe.cost).map(([item, amount]) => `${amount} ${itemInfo[item].name.toLowerCase()}`).join(" + ");
      const outputText = Object.entries(recipe.output).map(([item, amount]) => `${amount} ${itemInfo[item].name.toLowerCase()}`).join(", ");
      const copy = document.createElement("div");
      const recipeName = document.createElement("div");
      recipeName.className = "recipe-name";
      recipeName.textContent = `${recipe.icon}  ${recipe.name}`;
      const recipeCost = document.createElement("div");
      recipeCost.className = "recipe-cost";
      recipeCost.textContent = gameMode === "creative" ? "Free craft" : `${costText} → ${outputText}`;
      copy.append(recipeName, recipeCost);
      const craft = document.createElement("button");
      craft.type = "button";
      craft.dataset.recipe = recipe.id;
      craft.textContent = recipe.weapon ? "FORGE" : "CRAFT";
      craft.disabled = !hasMaterials(recipe);
      craft.addEventListener("click", () => craftRecipe(recipe));
      card.append(copy, craft);
      recipeList.append(card);
    }
  }

  function completeGoals() {
    let completedAny = false;
    for (const goal of goals) {
      const complete = goal.id === "wood" ? inventory.logs >= goal.target
        : goal.id === "tool" ? gameStats.craftedPickaxe
          : goal.id === "crystals" || goal.id === "crystal-cache" ? inventory.crystals >= goal.target
            : goal.id === "armory" ? gameStats.weaponsCrafted >= goal.target
              : gameStats.blocksPlaced >= goal.target;
      if (!complete || gameStats.journal[goal.id]) continue;
      gameStats.journal[goal.id] = true;
      for (const [item, amount] of Object.entries(goal.reward)) inventory[item] = Math.min(999, inventory[item] + amount);
      completedAny = true;
      showMessage(`Journal complete: ${goal.title}`);
    }
    if (completedAny) {
      renderInventory();
      queueSave();
    }
    updateSurvivalHUD();
  }

  function refreshInventory() {
    renderInventory();
    completeGoals();
    updateSurvivalHUD();
    queueSave();
  }

  function craftRecipe(recipe) {
    if (!hasMaterials(recipe)) {
      showMessage("Gather the recipe materials or make room in your bag");
      return;
    }
    if (gameMode !== "creative") {
      for (const [item, amount] of Object.entries(recipe.cost)) inventory[item] -= amount;
    }
    for (const [item, amount] of Object.entries(recipe.output)) inventory[item] += amount;
    if (recipe.weapon) {
      playerWeapons.add(recipe.id);
      selectedWeapon = recipe.id;
      gameStats.weaponsCrafted += 1;
      sendNetwork({ type: "weapon-unlock", weapon: recipe.id });
      startSwing();
      checkAchievements();
    }
    if (recipe.id === "pickaxe") {
      gameStats.craftedPickaxe = true;
      sendNetwork({ type: "tool", tool: "pickaxe" });
      startSwing();
    }
    updateHeldItem();
    showMessage(`Crafted ${recipe.name}`);
    refreshInventory();
  }

  function equipWeapon(weapon) {
    if (!getPlayableWeapons().includes(weapon) || (weapon !== "fists" && inventory[weapon] < 1)) return;
    selectedWeapon = weapon;
    if (roomState.connected) sendNetwork({ type: "weapon-equip", weapon });
    updateHeldItem();
    renderInventory();
    queueSave();
    showMessage(`${itemInfo[weapon]?.name || "Fists"} equipped`);
  }

  function saveSolo() {
    if (roomState.connected) return;
    const keys = new Set([...terrainBaseline.keys(), ...world.keys()]);
    const edits = [];
    for (const key of keys) {
      const base = terrainBaseline.get(key);
      const current = world.get(key);
      if (base?.type === current?.type) continue;
      edits.push({ key, type: current?.type ?? null });
    }
    const snapshot = {
      version: 2,
      mode: gameMode === "creative" ? "creative" : "survival",
      inventory,
      health: playerHealth,
      hunger: playerHunger,
      blocksPlaced: gameStats.blocksPlaced,
      blocksBroken: gameStats.blocksBroken,
      itemsCollected: gameStats.itemsCollected,
      weaponsCrafted: gameStats.weaponsCrafted,
      mealsEaten: gameStats.mealsEaten,
      campfiresPlaced: gameStats.campfiresPlaced,
      deaths: gameStats.deaths,
      distance: gameStats.distance,
      craftedPickaxe: gameStats.craftedPickaxe,
      selectedBlock,
      selectedWeapon,
      journal: gameStats.journal,
      position: { x: player.x, y: player.y, z: player.z, yaw: player.yaw, pitch: player.pitch },
      pickups: roomState.connected ? [] : Array.from(pickups.values(), ({ mesh, pending, ...drop }) => drop),
      edits
    };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot));
      soloSave = snapshot;
    } catch (error) {
      console.warn("Blocklands save could not be written:", error);
      if (!autosaveWarningShown) {
        autosaveWarningShown = true;
        showMessage("Autosave unavailable — browser storage is full or disabled");
      }
    }
  }

  let saveTimeout = null;
  function queueSave() {
    if (roomState.connected || !gameActive) return;
    window.clearTimeout(saveTimeout);
    saveTimeout = window.setTimeout(saveSolo, 350);
  }

  function loadSoloWorld() {
    resetToTerrain();
    for (const id of pickups.keys()) removePickup(id);
    if (Array.isArray(soloSave?.edits)) {
      for (const edit of soloSave.edits) {
        if (typeof edit?.key !== "string" || !/^(-?\d+),(-?\d+),(-?\d+)$/.test(edit.key)) continue;
        if (edit.type === null) world.delete(edit.key);
        else if (BLOCK_TYPES.includes(edit.type)) {
          const [x, y, z] = edit.key.split(",").map(Number);
          setBlock(x, y, z, edit.type);
        }
      }
      rebuildMeshes();
    }
    if (Array.isArray(soloSave?.pickups)) {
      for (const pickup of soloSave.pickups) spawnItemDrop(pickup);
    }
  }

  function restoreSoloState() {
    if (!soloSave) return;
    gameMode = soloSave.mode === "creative" ? "creative" : "survival";
    for (const item of Object.keys(inventory)) {
      const amount = soloSave.inventory?.[item];
      inventory[item] = Number.isFinite(amount) && amount >= 0 ? Math.min(999, Math.floor(amount)) : 0;
    }
    playerHealth = Number.isFinite(soloSave.health) ? THREE.MathUtils.clamp(soloSave.health, 1, 100) : 100;
    playerHunger = Number.isFinite(soloSave.hunger) ? THREE.MathUtils.clamp(soloSave.hunger, 0, 100) : 100;
    gameStats.blocksPlaced = Number.isFinite(soloSave.blocksPlaced) ? Math.max(0, Math.floor(soloSave.blocksPlaced)) : 0;
    for (const stat of ["blocksBroken", "itemsCollected", "weaponsCrafted", "mealsEaten", "campfiresPlaced", "deaths", "distance"]) {
      gameStats[stat] = Number.isFinite(soloSave[stat]) && soloSave[stat] >= 0 ? soloSave[stat] : 0;
    }
    gameStats.craftedPickaxe = Boolean(soloSave.craftedPickaxe);
    gameStats.journal = soloSave.journal && typeof soloSave.journal === "object" ? soloSave.journal : {};
    selectedBlock = BLOCK_TYPES.includes(soloSave.selectedBlock) ? soloSave.selectedBlock : "grass";
    selectedWeapon = getPlayableWeapons().includes(soloSave.selectedWeapon) && inventory[soloSave.selectedWeapon] > 0 ? soloSave.selectedWeapon : "fists";
    playerWeapons = new Set(["fists", ...getPlayableWeapons().filter(weapon => weapon !== "fists" && inventory[weapon] > 0)]);
    if (soloSave.position) {
      player.x = THREE.MathUtils.clamp(Number(soloSave.position.x) || 0, -WORLD_RADIUS + 1, WORLD_RADIUS - 1);
      player.z = THREE.MathUtils.clamp(Number(soloSave.position.z) || 0, -WORLD_RADIUS + 1, WORLD_RADIUS - 1);
      player.y = Math.max(Number(soloSave.position.y) || 0, surfaceAt(player.x, player.z) + playerHeight());
      player.yaw = Number(soloSave.position.yaw) || 0;
      player.pitch = Number(soloSave.position.pitch) || 0;
      camera.position.set(player.x, player.y, player.z);
    }
    updateHeldItem();
    updateSurvivalHUD();
    renderInventory();
  }

  function setMode(mode) {
    if (roomState.connected) return;
    if (!["survival", "creative", "pvp"].includes(mode)) return;
    const changed = gameMode !== mode;
    gameMode = mode;
    document.querySelectorAll(".mode-option").forEach(option => {
      option.classList.toggle("active", option.dataset.mode === mode);
    });
    document.querySelector("#solo-button").textContent = mode === "pvp" ? "PvP is online-only" : "Play solo →";
    updateSurvivalHUD();
    renderInventory();
    if (gameActive && mode !== "pvp") queueSave();
    else if (changed && mode !== "pvp") saveSolo();
  }

  function openInventory() {
    if (!gameActive || inventoryOpen || achievementsOpen) return;
    inventoryOpen = true;
    inventoryPanel.classList.remove("hidden");
    renderInventory();
    if (document.pointerLockElement) document.exitPointerLock();
  }

  function closeInventory() {
    if (!inventoryOpen) return;
    inventoryOpen = false;
    inventoryPanel.classList.add("hidden");
    if (gameActive && !isTouchDevice && !fallbackMouseLook) renderer.domElement.requestPointerLock();
  }

  function openAchievements() {
    if (!gameActive || achievementsOpen) return;
    achievementsOpen = true;
    document.querySelector("#achievement-panel").classList.remove("hidden");
    renderAchievements();
    if (document.pointerLockElement) document.exitPointerLock();
  }

  function closeAchievements() {
    if (!achievementsOpen) return;
    achievementsOpen = false;
    document.querySelector("#achievement-panel").classList.add("hidden");
    if (gameActive && !isTouchDevice && !fallbackMouseLook) renderer.domElement.requestPointerLock();
  }

  function startSwing() {
    swingTime = 1;
  }

  function updateHeldItem() {
    const showWeapon = selectedWeapon !== "fists";
    const showBow = selectedWeapon === "bow";
    const showPickaxe = !showWeapon && inventory.pickaxe > 0;
    pickaxeMesh.visible = showPickaxe;
    weaponMesh.visible = showWeapon && !showBow;
    bowMesh.visible = showBow;
    heldBlockMesh.visible = !showPickaxe && !showWeapon;
    if (showWeapon) {
      const bladeColor = selectedWeapon === "woodSword" ? 0xb47c48
        : selectedWeapon === "ironSword" || selectedWeapon === "bow" ? 0xd7d8ca
          : selectedWeapon === "mod-foam-blaster-blaster" ? 0xf18a48
            : selectedWeapon === "mod-wind-disc-disc" ? 0x72d7cf : 0x929f9c;
      weaponBlade.material.color.setHex(bladeColor);
      weaponBlade.scale.y = selectedWeapon === "bow" ? 0.7 : selectedWeapon === "ironSword" ? 1.15 : 1;
    }
    updateRoomHUD();
    if (materials[selectedBlock]) heldBlockMesh.material = materials[selectedBlock][0];
    document.querySelectorAll(".slot").forEach(slot => {
      const type = slot.dataset.block;
      const item = itemForBlock(type);
      const count = gameMode === "creative" ? "∞" : itemCount(item);
      let counter = slot.querySelector(".slot-count");
      if (!counter) {
        counter = document.createElement("span");
        counter.className = "slot-count";
        slot.append(counter);
      }
      counter.textContent = count;
      counter.classList.toggle("empty", count === 0);
    });
  }

  function itemForBlock(type) {
    return {
      grass: "dirt",
      dirt: "dirt",
      stone: "stone",
      sand: "sand",
      wood: "logs",
      leaves: "fiber",
      campfire: "campfire",
      coal: "coal",
      iron: "iron",
      crystal: "crystals",
      berry: "berries"
    }[type] || type;
  }

  function spawnBreakParticles(block) {
    const color = colors[block.type] || 0xaaaaaa;
    const confetti = getTuning().confetti > 0;
    const particleColors = [0xff6b6b, 0xffd166, 0x7bdff2, 0xb2f7a1, 0xcdb4db];
    for (let index = 0; index < (confetti ? 17 : 7); index += 1) {
      const particle = new THREE.Mesh(
        new THREE.BoxGeometry(0.08 + Math.random() * 0.1, 0.08 + Math.random() * 0.1, 0.08 + Math.random() * 0.1),
        new THREE.MeshBasicMaterial({ color: confetti && index >= 7 ? particleColors[index % particleColors.length] : color })
      );
      particle.position.set(block.x + (Math.random() - 0.5) * 0.8, block.y + (Math.random() - 0.5) * 0.8, block.z + (Math.random() - 0.5) * 0.8);
      particle.userData.velocity = new THREE.Vector3((Math.random() - 0.5) * 3, 1 + Math.random() * 3, (Math.random() - 0.5) * 3);
      particle.userData.life = 0.55 + Math.random() * 0.35;
      scene.add(particle);
      particles.push(particle);
    }
  }

  function spawnModProjectile(weaponId, start, end) {
    const disc = weaponId === "mod-wind-disc-disc";
    const geometry = disc
      ? new THREE.TorusGeometry(0.16, 0.045, 6, 14)
      : new THREE.SphereGeometry(0.11, 8, 8);
    const color = disc ? 0x72d7cf : weaponId === "mod-foam-blaster-blaster" ? 0xff9a55 : 0xe7d990;
    const projectile = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color }));
    projectile.scale.setScalar(getTuning().projectileScale);
    projectile.position.copy(start);
    projectile.userData = { start: start.clone(), end: end.clone(), elapsed: 0, duration: Math.max(0.16, start.distanceTo(end) / 24) };
    scene.add(projectile);
    modProjectiles.push(projectile);
  }

  function spawnItemDrop(drop) {
    if (!drop || typeof drop.id !== "string" || pickups.has(drop.id) || !pickupMaterials[drop.item] ||
        ![drop.x, drop.y, drop.z].every(Number.isFinite) || !Number.isInteger(drop.count) || drop.count < 1 || drop.count > 16) return;
    const mesh = new THREE.Mesh(cubeGeometry, pickupMaterials[drop.item]);
    mesh.scale.setScalar(0.28);
    mesh.position.set(drop.x, drop.y + 0.55, drop.z);
    mesh.userData.phase = Math.random() * Math.PI * 2;
    scene.add(mesh);
    pickups.set(drop.id, { ...drop, mesh, pending: false });
  }

  function removePickup(id) {
    const pickup = pickups.get(id);
    if (!pickup) return;
    scene.remove(pickup.mesh);
    pickups.delete(id);
  }

  function collectPickup(pickup) {
    if (pickup.pending) return;
    if (roomState.connected) {
      pickup.pending = true;
      sendNetwork({ type: "pickup", id: pickup.id });
      return;
    }
    removePickup(pickup.id);
    inventory[pickup.item] = Math.min(999, inventory[pickup.item] + pickup.count);
    addProgress("itemsCollected", pickup.count);
    const tuning = getTuning();
    if (pickup.item === "berries" && tuning.berryHeal > 0) playerHealth = Math.min(tuning.maxHealth, playerHealth + tuning.berryHeal * pickup.count);
    showMessage(`+${pickup.count} ${itemInfo[pickup.item]?.name || pickup.item}`);
    refreshInventory();
  }

  function updatePickups(delta, now) {
    if (!gameActive || inventoryOpen) return;
    for (const pickup of Array.from(pickups.values())) {
      pickup.mesh.position.y = pickup.y + 0.55 + Math.sin(now * 0.0025 + pickup.mesh.userData.phase) * 0.12;
      pickup.mesh.rotation.y += delta * 1.6;
      if (Math.hypot(player.x - pickup.x, player.y - (pickup.y + 0.5), player.z - pickup.z) < getTuning().pickupRange) {
        collectPickup(pickup);
      }
    }
  }

  function eatMeal() {
    if (gameMode === "creative") return;
    if (inventory.meal <= 0) {
      showMessage("No trail meals in your bag");
      return;
    }
    inventory.meal -= 1;
    if (roomState.connected) {
      sendNetwork({ type: "eat" });
    } else {
      const tuning = getTuning();
      playerHunger = Math.min(100, playerHunger + 45 * tuning.mealHunger);
      playerHealth = Math.min(tuning.maxHealth, playerHealth + 8);
    }
    addProgress("mealsEaten", 1);
    showMessage("A warm meal restores your strength");
    updateSurvivalHUD();
    refreshInventory();
  }

  function isNearCampfire() {
    for (const block of world.values()) {
      if (block.type === "campfire" && Math.hypot(block.x - player.x, block.z - player.z) < 3.2) return true;
    }
    return false;
  }

  function updateSurvival(delta) {
    if (gameMode === "creative" || inventoryOpen) return;
    const tuning = getTuning();
    if (!roomState.connected) hungerTimer += delta;
    campfireTimer += delta;
    regenerationTimer += delta;
    if (!roomState.connected && playerHunger > 0) {
      while (hungerTimer >= 40 / tuning.hungerDrain) {
        hungerTimer -= 40 / tuning.hungerDrain;
        playerHunger = Math.max(0, playerHunger - 1);
        updateSurvivalHUD();
        queueSave();
      }
      if (playerHunger === 0) {
        starvationTimer += delta;
        if (starvationTimer >= 5) {
          starvationTimer -= 5;
          playerHealth = Math.max(0, playerHealth - 3 * tuning.starvation);
          updateSurvivalHUD();
          queueSave();
        }
      } else {
        starvationTimer = 0;
      }
    }

    if (campfireTimer >= 8) {
      campfireTimer = 0;
      if (!roomState.connected && isNearCampfire() && (playerHunger < 100 || playerHealth < tuning.maxHealth)) {
        playerHunger = Math.min(100, playerHunger + 2 * tuning.campfire);
        playerHealth = Math.min(tuning.maxHealth, playerHealth + tuning.campfire);
        updateSurvivalHUD();
        queueSave();
        showMessage("The campfire warms you");
      }
    }
    if (!roomState.connected && tuning.regen > 0 && playerHunger > 50 && playerHealth < tuning.maxHealth && regenerationTimer >= 20 / tuning.regen) {
      regenerationTimer = 0;
      playerHealth = Math.min(tuning.maxHealth, playerHealth + tuning.regenAmount);
      updateSurvivalHUD();
      queueSave();
    }

    if (!roomState.connected && playerHealth <= 0 && !soloRespawnAt) {
      soloRespawnAt = performance.now() + 2500;
      showMessage("You fainted · your pack will be waiting at camp");
    }
    if (soloRespawnAt && performance.now() >= soloRespawnAt) {
      soloRespawnAt = 0;
      player.x = 0;
      player.z = 0;
      player.y = surfaceAt(0, 0) + playerHeight();
      player.velocityY = 0;
      player.grounded = true;
      playerHealth = getTuning().maxHealth;
      gameStats.deaths += 1;
      checkAchievements();
      playerHunger = 55;
      camera.position.set(player.x, player.y, player.z);
      updateSurvivalHUD();
      showMessage("Back at camp · gather more supplies");
      queueSave();
    }
  }

  function selectBlock(type) {
    if (!BLOCK_TYPES.includes(type)) return;
    selectedBlock = type;
    document.querySelectorAll(".slot").forEach(slot => {
      slot.classList.toggle("selected", slot.dataset.block === type);
    });
    updateHeldItem();
    queueSave();
  }

  function getTarget() {
    raycaster.setFromCamera(screenCenter, camera);
    const hits = raycaster.intersectObjects(meshes, false);
    const selectedProjectile = !roomState.connected && getEnabledModWeapons().find(weapon => weapon.id === selectedWeapon && weapon.style === "projectile");
    const reach = selectedProjectile ? Math.max(MAX_REACH + getTuning().reach, selectedProjectile.range) : MAX_REACH + getTuning().reach;
    if (hits.length === 0 || hits[0].distance > THREE.MathUtils.clamp(reach, 2, 15)) return null;
    const hit = hits[0];
    const block = hit.object.userData.blocks[hit.instanceId];
    return { hit, block };
  }

  function getPlayerTarget() {
    const candidates = Array.from(remotePlayers.values()).map(avatar => avatar.group);
    if (candidates.length === 0) return null;
    raycaster.setFromCamera(screenCenter, camera);
    return raycaster.intersectObjects(candidates, true).find(result => result.object.userData.playerId) || null;
  }

  function breakTarget() {
    if (!gameActive || (!isTouchDevice && !document.pointerLockElement && !fallbackMouseLook)) return;
    if (performance.now() < miningCooldown || inventoryOpen) return;
    const target = getTarget();
    if (!target) return;
    const tuning = getTuning();
    miningCooldown = performance.now() + (inventory.pickaxe > 0 ? 120 : 260) / tuning.mining;
    addProgress("blocksBroken", 1);
    startSwing();
    spawnBreakParticles(target.block);
    world.delete(keyOf(target.block.x, target.block.y, target.block.z));
    rebuildMeshes();
    if (roomState.connected) {
      sendNetwork({ type: "block", x: target.block.x, y: target.block.y, z: target.block.z, action: "break", minedType: target.block.type });
    } else {
      let count = (inventory.pickaxe > 0 && ["stone", "coal", "iron", "crystal"].includes(target.block.type)) ? 2 : 1;
      if (["stone", "coal", "iron", "crystal"].includes(target.block.type) && Math.random() < tuning.oreLoss) count = 0;
      if (target.block.type === "wood" && Math.random() < tuning.woodDrop) count += 1;
      if (["leaves", "berry"].includes(target.block.type) && Math.random() < tuning.plantDrop) count += 1;
      if (["stone", "coal", "iron", "crystal"].includes(target.block.type) && Math.random() < tuning.bonusDrop) count += 1;
      if (tuning.everyFourthDrop > 0 && gameStats.blocksBroken % 4 === 0) count += 1;
      if (count > 0) {
        spawnItemDrop({
          id: `solo-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          item: itemForBlock(target.block.type),
          count: Math.min(16, count),
          x: target.block.x,
          y: target.block.y,
          z: target.block.z
        });
      }
      queueSave();
    }
    targetHint.textContent = "";
    showMessage(`Cracked ${target.block.type} · gather the drop`);
  }

  function placeBlock() {
    if (!gameActive || inventoryOpen || (!isTouchDevice && !document.pointerLockElement)) return;
    const target = getTarget();
    if (!target || !target.hit.face) return;
    const normal = target.hit.face.normal;
    const x = target.block.x + Math.round(normal.x);
    const y = target.block.y + Math.round(normal.y);
    const z = target.block.z + Math.round(normal.z);
    if (getBlock(x, y, z)) return;

    const overlapsPlayer =
      Math.abs(x - player.x) < playerRadius() + 0.5 &&
      Math.abs(z - player.z) < playerRadius() + 0.5 &&
      Math.abs(y - (player.y - playerHeight() / 2)) < 1.2;
    if (overlapsPlayer) {
      showMessage("There's no room to place that here");
      return;
    }

    const requiredItem = itemForBlock(selectedBlock);
    if (gameMode !== "creative" && itemCount(requiredItem) < 1) {
      showMessage(`Need ${itemInfo[requiredItem]?.name || requiredItem} to place that`);
      return;
    }
    setBlock(x, y, z, selectedBlock);
    rebuildMeshes();
    sendNetwork({ type: "block", x, y, z, action: "place", blockType: selectedBlock });
    if (gameMode !== "creative") inventory[requiredItem] -= 1;
    gameStats.blocksPlaced += 1;
    if (selectedBlock === "campfire") gameStats.campfiresPlaced += 1;
    checkAchievements();
    startSwing();
    refreshInventory();
    showMessage(`Placed ${selectedBlock}`);
  }

  function attackTarget() {
    if (!gameActive || (!isTouchDevice && !document.pointerLockElement && !fallbackMouseLook)) return;
    const now = performance.now();
    const weaponStats = getWeaponStats(selectedWeapon);
    if (now - lastAttackSentAt < weaponStats.cooldown) return;
    if (!roomState.connected) {
      const weapon = getEnabledModWeapons().find(item => item.id === selectedWeapon && item.style === "projectile");
      if (!weapon || inventoryOpen) return;
      const target = getTarget();
      if (!target || target.hit.distance > weapon.range) return;
      lastAttackSentAt = now;
      spawnModProjectile(selectedWeapon, camera.position.clone(), new THREE.Vector3(target.block.x, target.block.y, target.block.z));
      breakTarget();
      return;
    }
    if (!roomState.pvp) return;
    const hit = getPlayerTarget();
    if (!hit || hit.distance > weaponStats.range) return;
    const worldHit = getTarget();
    if (worldHit && worldHit.hit.distance < hit.distance) return;
    lastAttackSentAt = now;
    startSwing();
    if (selectedWeapon.startsWith("mod-")) spawnModProjectile(selectedWeapon, camera.position.clone(), hit.point.clone());
    sendNetwork({ type: "attack", target: hit.object.userData.playerId, weapon: selectedWeapon });
  }

  renderer.domElement.addEventListener("mousedown", event => {
    if ((!document.pointerLockElement && !fallbackMouseLook) || !gameActive) return;
    if (event.button === 0) breakTarget();
    if (event.button === 2) placeBlock();
  });
  renderer.domElement.addEventListener("contextmenu", event => event.preventDefault());
  renderer.domElement.addEventListener("pointerdown", event => {
    if (!gameActive) return;
    if (event.pointerType === "mouse" && fallbackMouseLook && !document.pointerLockElement) {
      lookPointerId = event.pointerId;
      lastLookPoint = { x: event.clientX, y: event.clientY };
      renderer.domElement.setPointerCapture(event.pointerId);
      return;
    }
    if (!isTouchDevice || event.pointerType !== "touch") return;
    lookPointerId = event.pointerId;
    lastLookPoint = { x: event.clientX, y: event.clientY };
    renderer.domElement.setPointerCapture(event.pointerId);
  });
  renderer.domElement.addEventListener("pointermove", event => {
    if (event.pointerId !== lookPointerId || !lastLookPoint) return;
    player.yaw -= (event.clientX - lastLookPoint.x) * 0.006;
    player.pitch -= (event.clientY - lastLookPoint.y) * 0.006;
    player.pitch = THREE.MathUtils.clamp(player.pitch, -Math.PI / 2 + 0.02, Math.PI / 2 - 0.02);
    lastLookPoint = { x: event.clientX, y: event.clientY };
  });
  renderer.domElement.addEventListener("pointerup", event => {
    if (event.pointerId === lookPointerId) {
      lookPointerId = null;
      lastLookPoint = null;
    }
  });

  document.querySelectorAll(".slot").forEach(slot => {
    slot.addEventListener("click", () => selectBlock(slot.dataset.block));
  });
  document.querySelectorAll(".mode-option").forEach(option => {
    option.addEventListener("click", () => setMode(option.dataset.mode));
  });
  const modCategory = document.querySelector("#mod-category");
  for (const category of modCategories) {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    modCategory.append(option);
  }
  document.querySelector("#mod-search").addEventListener("input", renderMods);
  modCategory.addEventListener("change", renderMods);
  window.addEventListener("storage", event => {
    if (event.key === modSystem.storageKey) refreshInstalledPackages();
  });
  document.querySelector("#open-mods-button").addEventListener("click", () => {
    document.querySelector(".welcome-card").classList.add("mods-open");
    document.querySelector("#mod-browser").classList.remove("hidden");
    renderMods();
  });
  document.querySelector("#close-mods-button").addEventListener("click", () => {
    document.querySelector(".welcome-card").classList.remove("mods-open");
    document.querySelector("#mod-browser").classList.add("hidden");
  });
  document.querySelector("#disable-all-mods").addEventListener("click", () => {
    if (roomState.connected) {
      showMessage("Built-in modifiers are solo-only; leave the online room first");
      return;
    }
    enabledMods.clear();
    try {
      localStorage.setItem(MOD_SAVE_KEY, "[]");
    } catch (error) {
      console.warn("Blocklands modifiers could not be saved:", error);
    }
    renderMods();
    updateSurvivalHUD();
    renderInventory();
    showMessage("All modifiers disabled");
  });
  document.querySelector("#bag-button").addEventListener("click", openInventory);
  document.querySelector("#creative-bag-button").addEventListener("click", openInventory);
  document.querySelector("#achievement-button").addEventListener("click", () => openAchievements());
  document.querySelector("#creative-achievements-button").addEventListener("click", () => openAchievements());
  document.querySelector("#close-achievements").addEventListener("click", closeAchievements);
  document.querySelector("#close-bag").addEventListener("click", closeInventory);
  document.querySelector("#journal-toggle").addEventListener("click", openInventory);
  document.querySelector("#inventory-panel").addEventListener("click", event => event.stopPropagation());

  document.querySelector("#solo-button").addEventListener("click", () => {
    if (document.querySelector(".mode-option.active")?.dataset.mode === "pvp") {
      setConnectionMessage("PvP Arena is online-only. Host a room or join a friend's room.", true);
      return;
    }
    if (roomState.socket) leaveRoom(true);
    restoreSoloState();
    loadSoloWorld();
    gameMode = document.querySelector(".mode-option.active")?.dataset.mode || gameMode;
    updateSurvivalHUD();
    updateHeldItem();
    document.querySelector("#menu-actions").classList.add("hidden");
    document.querySelector("#join-form").classList.add("hidden");
    document.querySelector("#play-button").classList.remove("hidden");
    document.querySelector("#play-button").innerHTML = "Enter the world <span>→</span>";
    document.querySelector("#player-name").disabled = true;
    setConnectionMessage("Solo world ready on this device.", false);
  });

  function makeRoomCode() {
    const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    const bytes = new Uint8Array(4);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, byte => alphabet[byte % alphabet.length]).join("");
  }

  function makeRoomShareUrl() {
    const url = new URL(window.location.href);
    const socketAddress = new URL(document.querySelector("#server-url").value.trim());
    if (["ws:", "wss:"].includes(socketAddress.protocol)) {
      url.protocol = socketAddress.protocol === "wss:" ? "https:" : "http:";
      if (["localhost", "127.0.0.1", "::1"].includes(socketAddress.hostname)) {
        socketAddress.hostname = url.hostname;
      }
      url.host = socketAddress.host;
      url.pathname = "/";
    }
    url.search = "";
    url.hash = "";
    url.searchParams.set("room", roomState.code || "");
    url.searchParams.set("server", document.querySelector("#server-url").value.trim());
    url.searchParams.set("mode", roomState.pvp ? "pvp" : "survival");
    return url.href;
  }

  async function copyRoomLink() {
    if (!roomState.connected || !roomState.code) return;
    const inviteUrl = makeRoomShareUrl();
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteUrl);
        copied = true;
      }
    } catch (error) {
      console.warn("Clipboard API was unavailable for the room link:", error);
    }
    if (!copied) {
      const field = document.createElement("textarea");
      field.value = inviteUrl;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      try {
        copied = document.execCommand("copy");
      } catch (error) {
        console.warn("Clipboard fallback failed:", error);
      }
      field.remove();
    }
    if (copied) {
      showMessage("Invite link copied · send it to your friend");
      const button = document.querySelector("#copy-room-link");
      button.textContent = "COPIED";
      window.setTimeout(() => { button.textContent = "COPY LINK"; }, 1800);
    } else {
      const fallback = document.querySelector("#copy-link-fallback");
      const linkField = document.querySelector("#copy-link-value");
      linkField.value = inviteUrl;
      fallback.classList.remove("hidden");
      linkField.focus();
      linkField.select();
      showMessage("Select the invite link and press Ctrl+C");
    }
  }

  const defaultSocketProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  document.querySelector("#server-url").value = `${defaultSocketProtocol}//${window.location.host}`;

  const inviteParams = new URLSearchParams(window.location.search);
  const inviteRoom = inviteParams.get("room");
  if (inviteRoom && /^[A-Z0-9]{4,6}$/i.test(inviteRoom)) {
    document.querySelector("#room-code").value = inviteRoom.toUpperCase();
    const inviteServer = inviteParams.get("server");
    if (inviteServer && /^wss?:\/\//i.test(inviteServer)) document.querySelector("#server-url").value = inviteServer;
    if (inviteParams.get("mode") === "pvp") setMode("pvp");
    document.querySelector("#menu-actions").classList.add("hidden");
    document.querySelector("#join-form").classList.remove("hidden");
    setConnectionMessage("Room invite ready — choose your name, then click Join a friend.", false);
  }

  document.querySelector("#host-button").addEventListener("click", () => {
    connectToRoom("host", makeRoomCode(), document.querySelector(".mode-option.active")?.dataset.mode);
  });
  document.querySelector("#show-join-button").addEventListener("click", () => {
    document.querySelector("#menu-actions").classList.add("hidden");
    document.querySelector("#join-form").classList.remove("hidden");
    document.querySelector("#room-code").focus();
  });
  document.querySelector("#back-button").addEventListener("click", () => {
    document.querySelector("#join-form").classList.add("hidden");
    document.querySelector("#menu-actions").classList.remove("hidden");
    setConnectionMessage("", false);
  });
  document.querySelector("#join-button").addEventListener("click", () => {
    const code = document.querySelector("#room-code").value.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,6}$/.test(code)) {
      setConnectionMessage("Enter the 4–6 character room code.", true);
      return;
    }
    connectToRoom("join", code, document.querySelector(".mode-option.active")?.dataset.mode);
  });
  document.querySelector("#room-code").addEventListener("keydown", event => {
    if (event.key === "Enter") document.querySelector("#join-button").click();
  });

  function enterGame() {
    gameActive = true;
    updateSurvivalHUD();
    document.querySelector("#hotbar").classList.remove("hidden");
    document.querySelector("#controls-card").classList.remove("hidden");
    document.querySelector("#mobile-controls").classList.remove("hidden");
    document.querySelector("#crosshair").classList.remove("hidden");
    document.querySelector("#menu-actions").classList.add("hidden");
    document.querySelector("#join-form").classList.add("hidden");
    if (isTouchDevice) {
      welcome.classList.add("hidden");
      return;
    }
    welcome.classList.add("hidden");
    const enableFallback = () => {
      if (!gameActive || document.pointerLockElement) return;
      fallbackMouseLook = true;
      welcome.classList.add("hidden");
      showMessage("WASD to move · click and drag to look");
    };
    try {
      const request = renderer.domElement.requestPointerLock();
      if (request && typeof request.catch === "function") request.catch(enableFallback);
    } catch {
      enableFallback();
    }
    window.setTimeout(enableFallback, 350);
  }

  document.querySelector("#play-button").addEventListener("click", enterGame);
  renderer.domElement.addEventListener("click", () => {
    if (gameActive && !isTouchDevice && !document.pointerLockElement && !fallbackMouseLook) renderer.domElement.requestPointerLock();
  });

  document.addEventListener("pointerlockchange", () => {
    welcome.classList.toggle("hidden", gameActive && (inventoryOpen || isTouchDevice || fallbackMouseLook || Boolean(document.pointerLockElement)));
    if (gameActive && !inventoryOpen && !isTouchDevice && !document.pointerLockElement && !fallbackMouseLook) {
      document.querySelector("#menu-actions").classList.add("hidden");
      document.querySelector("#join-form").classList.add("hidden");
      document.querySelector("#play-button").classList.remove("hidden");
      document.querySelector("#play-button").innerHTML = "Resume world <span>→</span>";
    }
    if (!document.pointerLockElement) keys.clear();
  });
  document.addEventListener("pointerlockerror", () => {
    if (!gameActive) return;
    fallbackMouseLook = true;
    welcome.classList.add("hidden");
    showMessage("WASD to move · click and drag to look");
  });

  document.addEventListener("mousemove", event => {
    if (!document.pointerLockElement) return;
    player.yaw -= event.movementX * 0.0022;
    player.pitch -= event.movementY * 0.0022;
    player.pitch = THREE.MathUtils.clamp(player.pitch, -Math.PI / 2 + 0.02, Math.PI / 2 - 0.02);
  });

  function tryJump() {
    if (!gameActive) return;
    const tuning = getTuning();
    if (!player.grounded && player.jumpsUsed >= 1 + tuning.doubleJump) return;
    if (player.grounded) fallStartY = player.y;
    player.velocityY = 7.8 * tuning.jump;
    player.grounded = false;
    player.jumpsUsed += 1;
  }

  document.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) event.preventDefault();
    if (key >= "1" && key <= "6") selectBlock(blockTypes[Number(key) - 1]);
    if (key === "escape" && achievementsOpen) closeAchievements();
    keys.add(key);
    if (key === "f") attackTarget();
    if (key === "e" && gameActive) {
      if (inventoryOpen) closeInventory();
      else openInventory();
    }
    if (key === "j" && gameActive) openInventory();
    if (key === "r" && gameActive) eatMeal();
    if (key === " " && !event.repeat) tryJump();
  });
  document.addEventListener("keyup", event => keys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());
  document.querySelector("#leave-room").addEventListener("click", () => leaveRoom(true));
  document.querySelector("#copy-room-link").addEventListener("click", copyRoomLink);
  document.querySelector("#close-copy-link").addEventListener("click", () => document.querySelector("#copy-link-fallback").classList.add("hidden"));

  const joystick = document.querySelector("#joystick-area");
  const joystickBase = document.querySelector("#joystick-base");
  const joystickThumb = document.querySelector("#joystick-thumb");
  const joystickRadius = 33;

  function updateJoystick(event) {
    const bounds = joystickBase.getBoundingClientRect();
    const dx = event.clientX - (bounds.left + bounds.width / 2);
    const dy = event.clientY - (bounds.top + bounds.height / 2);
    const distance = Math.min(joystickRadius, Math.hypot(dx, dy));
    const angle = Math.atan2(dy, dx);
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;
    touchMove = { x: x / joystickRadius, y: y / joystickRadius };
    joystickThumb.style.transform = `translate(${x}px, ${y}px)`;
  }

  joystick.addEventListener("pointerdown", event => {
    event.preventDefault();
    joystickPointerId = event.pointerId;
    joystick.setPointerCapture(event.pointerId);
    updateJoystick(event);
  });
  joystick.addEventListener("pointermove", event => {
    if (event.pointerId === joystickPointerId) updateJoystick(event);
  });
  const releaseJoystick = event => {
    if (event.pointerId !== joystickPointerId) return;
    joystickPointerId = null;
    touchMove = { x: 0, y: 0 };
    joystickThumb.style.transform = "translate(0, 0)";
  };
  joystick.addEventListener("pointerup", releaseJoystick);
  joystick.addEventListener("pointercancel", releaseJoystick);

  document.querySelector("#touch-jump").addEventListener("pointerdown", event => {
    event.preventDefault();
    tryJump();
  });
  document.querySelector("#touch-break").addEventListener("pointerdown", event => { event.preventDefault(); breakTarget(); });
  document.querySelector("#touch-place").addEventListener("pointerdown", event => { event.preventDefault(); placeBlock(); });
  document.querySelector("#touch-attack").addEventListener("pointerdown", event => { event.preventDefault(); attackTarget(); });

  setMode(gameMode);
  selectBlock(selectedBlock);
  renderInventory();
  renderAchievements();
  renderMods();
  updateRoomHUD();
  updateHeldItem();
  document.querySelector("#hotbar").classList.add("hidden");
  document.querySelector("#controls-card").classList.add("hidden");
  document.querySelector("#mobile-controls").classList.add("hidden");
  document.querySelector("#crosshair").classList.add("hidden");
  if (Array.isArray(soloSave?.pickups)) {
    for (const pickup of soloSave.pickups) spawnItemDrop(pickup);
  }
  window.addEventListener("pagehide", saveSolo);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") saveSolo();
  });

  function updatePlayer(delta) {
    if (!gameActive || inventoryOpen) return;
    const height = playerHeight();
    if (Math.abs(height - player.currentHeight) > 0.001) {
      player.y = player.grounded ? surfaceAt(player.x, player.z) + height : player.y + height - player.currentHeight;
      player.currentHeight = height;
    }
    updateSurvival(delta);
    if ((!isTouchDevice && !document.pointerLockElement && !fallbackMouseLook) || (gameMode !== "creative" && playerHealth <= 0)) return;
    const wasGrounded = player.grounded;
    const tuning = getTuning();
    const keyboardForward = Number(keys.has("w") || keys.has("arrowup")) - Number(keys.has("s") || keys.has("arrowdown"));
    const keyboardStrafe = Number(keys.has("d")) - Number(keys.has("a"));
    const forward = keyboardForward - touchMove.y;
    const strafe = keyboardStrafe + touchMove.x;
    movementAmount = Math.min(1, Math.hypot(forward, strafe));
    const length = Math.hypot(forward, strafe) || 1;
    const speed = (keys.has("shift") ? 7.1 : 4.8) * tuning.speed;
    const sin = Math.sin(player.yaw);
    const cos = Math.cos(player.yaw);
    const desiredDX = (strafe * cos - forward * sin) / length * speed * delta + tuning.wind * delta;
    const desiredDZ = -(strafe * sin + forward * cos) / length * speed * delta + tuning.wind * delta * 0.35;
    let dx = desiredDX;
    let dz = desiredDZ;
    if (Math.abs(tuning.slippery - 1) > 0.001) {
      const response = Math.min(1, delta * (tuning.slippery > 1 ? 12 / tuning.slippery : 40));
      player.velocityX += (desiredDX - player.velocityX) * response;
      player.velocityZ += (desiredDZ - player.velocityZ) * response;
      dx = player.velocityX;
      dz = player.velocityZ;
    } else {
      player.velocityX = dx;
      player.velocityZ = dz;
    }
    const moveAxis = (amount, axis) => {
      if (amount === 0) return;
      const nextX = THREE.MathUtils.clamp(player.x + (axis === "x" ? amount : 0), -WORLD_RADIUS + 0.5, WORLD_RADIUS - 0.5);
      const nextZ = THREE.MathUtils.clamp(player.z + (axis === "z" ? amount : 0), -WORLD_RADIUS + 0.5, WORLD_RADIUS - 0.5);
      const feet = player.y - height;
      if (player.grounded) {
        const surface = surfaceAt(nextX, nextZ);
        if (surface - feet > 1.01) return;
        const nextFeet = Math.max(feet, surface);
        if (isBlockedAt(nextX, nextZ, nextFeet)) return;
        player.x = nextX;
        player.z = nextZ;
        if (surface > feet) player.y = surface + height;
        else if (surface < feet - 0.08) player.grounded = false;
      } else if (!isBlockedAt(nextX, nextZ, feet)) {
        player.x = nextX;
        player.z = nextZ;
      }
    };

    moveAxis(dx, "x");
    moveAxis(dz, "z");
    if (wasGrounded && !player.grounded) fallStartY = player.y;

    if (!player.grounded) {
      player.velocityY -= 20 * tuning.gravity * delta;
      player.y += player.velocityY * delta;
      const floor = surfaceAt(player.x, player.z) + height;
      if (player.y <= floor) {
        const fallDistance = fallStartY - floor;
        player.y = floor;
        player.velocityY = 0;
        if (gameMode !== "creative" && !roomState.connected && fallDistance > 4.5) {
          playerHealth = Math.max(0, playerHealth - Math.round((fallDistance - 3.5) * 13 * tuning.fallDamage));
          updateSurvivalHUD();
          showMessage(`Hard landing · ${Math.ceil(playerHealth)} HP`);
        }
        player.jumpsUsed = 0;
        if (tuning.bounce > 0) {
          player.velocityY = 4 + tuning.bounce * 2.5;
          player.grounded = false;
          fallStartY = player.y;
        } else {
          player.grounded = true;
        }
      }
    }

    camera.position.set(player.x, player.y, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0);

    const cx = Math.round(player.x);
    const cy = Math.floor(player.y - height);
    const cz = Math.round(player.z);
    document.querySelector("#coords").textContent = `X ${cx}   Y ${cy}   Z ${cz}`;
    const now = performance.now();
    if (movementAmount > 0) {
      const travelled = Math.hypot(dx, dz);
      if (travelled > 0) {
        gameStats.distance += travelled;
        if (Math.floor(gameStats.distance / 10) !== Math.floor((gameStats.distance - travelled) / 10)) checkAchievements();
      }
    }
    if (roomState.connected && now - lastPositionSentAt >= 100) {
      lastPositionSentAt = now;
      sendNetwork({ type: "position", x: player.x, y: player.y, z: player.z, yaw: player.yaw, pitch: player.pitch });
    }
  }

  function updateTargetHint() {
    if (!gameActive || (!isTouchDevice && !document.pointerLockElement && !fallbackMouseLook)) {
      targetHint.textContent = "";
      return;
    }
    const playerTarget = roomState.connected ? getPlayerTarget() : null;
    const blockTarget = getTarget();
    const weaponReach = getWeaponStats(selectedWeapon).range;
    if (roomState.pvp && playerTarget && playerTarget.distance <= weaponReach &&
        (!blockTarget || playerTarget.distance < blockTarget.hit.distance)) {
      const avatar = remotePlayers.get(playerTarget.object.userData.playerId);
      targetHint.textContent = `${avatar?.name || "PLAYER"}  ·  ${itemInfo[selectedWeapon]?.name || "Fists"} · F HIT`;
      return;
    }
    if (blockTarget && getTuning().targetDetails > 0) {
      targetHint.textContent = `${blockTarget.block.type.toUpperCase()} · ${Math.round(blockTarget.hit.distance)}m · LMB BREAK / RMB PLACE`;
      return;
    }
    const tuning = getTuning();
    if (tuning.crystalSense || tuning.oreSense || tuning.campfireSense) {
      const targetTypes = [];
      if (tuning.crystalSense) targetTypes.push(["crystal", "sky crystal", tuning.crystalSense]);
      if (tuning.oreSense) {
        targetTypes.push(["coal", "coal", tuning.oreSense], ["iron", "iron", tuning.oreSense], ["crystal", "sky crystal", tuning.oreSense]);
      }
      if (tuning.campfireSense) targetTypes.push(["campfire", "campfire", tuning.campfireSense]);
      const nearest = Array.from(world.values())
        .filter(block => targetTypes.some(([type]) => type === block.type))
        .map(block => ({ block, distance: Math.hypot(block.x - player.x, block.y - player.y, block.z - player.z) }))
        .filter(target => target.distance <= Math.max(...targetTypes.filter(([type]) => type === target.block.type).map(([, , range]) => range)))
        .sort((a, b) => a.distance - b.distance)[0];
      if (nearest) {
        const label = targetTypes.find(([type]) => type === nearest.block.type)?.[1] || nearest.block.type;
        targetHint.textContent = `${label.toUpperCase()} · ${Math.round(nearest.distance)}m`;
        return;
      }
    }
    targetHint.textContent = blockTarget ? `${blockTarget.block.type.toUpperCase()}  ·  LMB BREAK  /  RMB PLACE` : "";
  }

  function updateWorldEffects(now) {
    const tuning = getTuning();
    if (handRoot.scale.x !== tuning.handScale) handRoot.scale.setScalar(tuning.handScale);
    scene.fog.near = 32 * tuning.fog;
    scene.fog.far = 78 * tuning.fog;
    const fov = THREE.MathUtils.clamp(73 + tuning.cameraFov, 55, 100);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    if (tuning.timeCycle > 0) {
      const phase = now / 60000 * tuning.timeCycle * Math.PI * 2 + Math.PI / 2;
      const sunHeight = Math.sin(phase);
      const darkness = 1 - THREE.MathUtils.clamp((sunHeight + 0.1) / 0.85, 0, 1);
      sun.position.set(Math.cos(phase) * 28, 12 + sunHeight * 30, Math.sin(phase) * 28);
      sun.intensity = 0.18 + (1 - darkness) * 2.12;
      hemisphereLight.intensity = 0.6 + (1 - darkness) * 1.4;
      scene.background.copy(daylightSky).lerp(nightSky, darkness);
      scene.fog.color.copy(scene.background);
    } else {
      sun.position.set(-25, 42, -18);
      sun.intensity = 2.3;
      hemisphereLight.intensity = 2.0;
      scene.background.copy(daylightSky);
      scene.fog.color.copy(daylightSky);
    }
  }

  function updateFallingBlocks(now) {
    if (roomState.connected || getTuning().blockGravity <= 0 || now < nextFallingBlockAt) return;
    nextFallingBlockAt = now + 600;
    let moved = 0;
    const feet = player.y - playerHeight();
    for (const block of Array.from(world.values())) {
      if (moved >= 3) break;
      if (block.y <= 0 || getBlock(block.x, block.y - 1, block.z)) continue;
      const overlapsPlayer = Math.abs(block.x - player.x) < 0.7 &&
        Math.abs(block.z - player.z) < 0.7 && block.y >= feet - 0.5 && block.y <= player.y;
      if (overlapsPlayer) continue;
      world.delete(keyOf(block.x, block.y, block.z));
      setBlock(block.x, block.y - 1, block.z, block.type);
      moved += 1;
    }
    if (moved) rebuildMeshes();
  }

  function animate(now) {
    requestAnimationFrame(animate);
    const delta = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    updatePlayer(delta);
    updateWorldEffects(now);
    updateFallingBlocks(now);
    for (const avatar of remotePlayers.values()) {
      const targetPosition = new THREE.Vector3(avatar.target.x, avatar.target.y - PLAYER_HEIGHT, avatar.target.z);
      const moving = avatar.group.position.distanceTo(targetPosition) > 0.08;
      avatar.group.position.lerp(targetPosition, 0.28);
      avatar.group.rotation.y = avatar.target.yaw;
      const gait = moving ? Math.sin(now * 0.012) * 0.48 : 0;
      avatar.leftArm.rotation.x = gait;
      avatar.rightArm.rotation.x = -gait;
      avatar.legs.rotation.x = -gait * 0.4;
    }
    walkPhase += delta * (4 + movementAmount * 9);
    handRoot.position.y = -0.46 + Math.sin(walkPhase) * 0.015 * movementAmount;
    if (swingTime > 0) {
      swingTime = Math.max(0, swingTime - delta * 3.8);
      const arc = Math.sin((1 - swingTime) * Math.PI);
      handRoot.rotation.x = -arc * 0.95;
      handRoot.rotation.z = arc * 0.3;
    } else {
      handRoot.rotation.x *= 0.65;
      handRoot.rotation.z *= 0.65;
    }
    updatePickups(delta, now);
    for (let index = particles.length - 1; index >= 0; index -= 1) {
      const particle = particles[index];
      particle.userData.life -= delta;
      particle.userData.velocity.y -= 9 * delta;
      particle.position.addScaledVector(particle.userData.velocity, delta);
      particle.rotation.x += delta * 5;
      particle.rotation.y += delta * 7;
      if (particle.userData.life <= 0) {
        scene.remove(particle);
        particle.geometry.dispose();
        particle.material.dispose();
        particles.splice(index, 1);
      }
    }
    for (let index = modProjectiles.length - 1; index >= 0; index -= 1) {
      const projectile = modProjectiles[index];
      projectile.userData.elapsed += delta;
      const progress = Math.min(1, projectile.userData.elapsed / projectile.userData.duration);
      projectile.position.lerpVectors(projectile.userData.start, projectile.userData.end, progress);
      projectile.rotation.x += delta * 14;
      projectile.rotation.y += delta * 19;
      if (progress >= 1) {
        scene.remove(projectile);
        projectile.geometry.dispose();
        projectile.material.dispose();
        modProjectiles.splice(index, 1);
      }
    }
    if (gameActive && now >= nextAutosaveAt) {
      nextAutosaveAt = now + 12000;
      saveSolo();
    }
    if (gameActive && (isTouchDevice || document.pointerLockElement || fallbackMouseLook) && Math.floor(now / 90) !== Math.floor((now - delta * 1000) / 90)) {
      updateTargetHint();
    }
    if (now - lastToastAt > 1800) toast.classList.remove("visible");
    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
})();
