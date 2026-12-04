(() => {
  "use strict";

  const STORAGE_KEY = "blocklands-installed-packages-v1";
  const MAX_PACKAGE_BYTES = 32 * 1024;
  const MAX_INSTALLED_PACKAGES = 40;
  const effectRanges = {
    speed: [0.35, 2.5],
    jump: [0.4, 2.8],
    mining: [0.25, 3],
    reach: [-2, 4],
    bonusDrop: [-1, 0.9],
    oreLoss: [0, 0.9],
    woodDrop: [0, 1],
    plantDrop: [0, 1],
    everyFourthDrop: [0, 1],
    hungerDrain: [0.2, 3],
    campfire: [0.25, 3],
    fallDamage: [0, 3],
    maxHealth: [-60, 60],
    regen: [-1, 2],
    regenAmount: [1, 10],
    mealHunger: [0.25, 3],
    starvation: [0, 2],
    berryHeal: [0, 10],
    crystalSense: [0, 30],
    oreSense: [0, 30],
    campfireSense: [0, 30],
    pickupRange: [1, 10],
    targetDetails: [0, 1],
    gravity: [0.35, 2.4],
    bounce: [0, 1.4],
    wind: [-1, 1],
    slippery: [0.35, 3],
    doubleJump: [0, 2],
    playerScale: [0.65, 1.4],
    blockGravity: [0, 1],
    timeCycle: [0, 1],
    fog: [0.5, 1.8],
    confetti: [0, 1],
    projectileScale: [0.5, 2],
    cameraFov: [-18, 18],
    handScale: [0.6, 1.8]
  };
  const baseItems = new Set([
    "logs", "planks", "sticks", "stone", "dirt", "sand", "fiber", "berries",
    "coal", "iron", "crystals", "pickaxe", "meal", "campfire", "woodSword",
    "stoneSword", "ironSword", "bow"
  ]);
  const categories = new Set(["Hearts", "Mining", "Projectiles", "Ranged", "Balance", "Movement", "Survival", "Exploration", "Challenge", "Gathering", "Physics", "Weather", "Visuals", "World"]);
  const packageKeys = new Set(["schemaVersion", "id", "name", "version", "author", "description", "category", "effect", "weapons", "recipes"]);

  function byteLength(value) {
    return new TextEncoder().encode(value).length;
  }

  function safeText(value, label, maxLength) {
    if (typeof value !== "string" || value.length < 1 || value.length > maxLength || /[\u0000-\u001f<>]/.test(value)) {
      throw new Error(`${label} must be 1–${maxLength} safe text characters.`);
    }
    const trimmed = value.trim();
    if (!trimmed) throw new Error(`${label} cannot be blank.`);
    return trimmed;
  }

  function onlyKeys(value, allowed, label) {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${label} must be an object.`);
    for (const key of Object.keys(value)) {
      if (!allowed.has(key)) throw new Error(`${label} contains unsupported field "${key}".`);
    }
  }

  function validatePackage(input) {
    const raw = typeof input === "string" ? input : JSON.stringify(input);
    if (byteLength(raw) > MAX_PACKAGE_BYTES) throw new Error("Mod packages must be 32 KB or smaller.");
    const value = typeof input === "string" ? JSON.parse(input) : input;
    onlyKeys(value, packageKeys, "Package");
    if (value.schemaVersion !== 1) throw new Error("Unsupported package format version.");
    if (typeof value.id !== "string" || !/^[a-z0-9][a-z0-9-]{1,39}$/.test(value.id)) {
      throw new Error("Package IDs must be 2–40 lowercase letters, numbers, or hyphens.");
    }
    const name = safeText(value.name, "Name", 40);
    const version = typeof value.version === "string" && /^\d+\.\d+\.\d+$/.test(value.version)
      ? value.version
      : (() => { throw new Error("Version must use the format 1.0.0."); })();
    const author = safeText(value.author || "Community creator", "Author", 40);
    const description = safeText(value.description, "Description", 240);
    if (!categories.has(value.category)) throw new Error("Choose a supported category.");

    const effect = value.effect === undefined ? {} : value.effect;
    onlyKeys(effect, new Set(Object.keys(effectRanges)), "Effects");
    for (const [key, amount] of Object.entries(effect)) {
      const [min, max] = effectRanges[key];
      if (typeof amount !== "number" || !Number.isFinite(amount) || amount < min || amount > max) {
        throw new Error(`Effect "${key}" must be a number from ${min} to ${max}.`);
      }
    }

    const weapons = value.weapons === undefined ? [] : value.weapons;
    if (!Array.isArray(weapons) || weapons.length > 4) throw new Error("A package can add at most four weapons.");
    const weaponIds = new Set();
    const normalizedWeapons = weapons.map((weapon, index) => {
      onlyKeys(weapon, new Set(["id", "name", "icon", "damage", "range", "cooldown", "style"]), `Weapon ${index + 1}`);
      if (typeof weapon.id !== "string" || !weapon.id.startsWith(`mod-${value.id}-`) || !/^[a-z0-9-]{5,64}$/.test(weapon.id)) {
        throw new Error(`Weapon ${index + 1} needs an ID beginning with "mod-${value.id}-".`);
      }
      if (weaponIds.has(weapon.id) || baseItems.has(weapon.id)) throw new Error("Weapon IDs must be unique and cannot replace a game item.");
      weaponIds.add(weapon.id);
      if (!["melee", "projectile"].includes(weapon.style)) throw new Error("Weapon style must be melee or projectile.");
      for (const [key, min, max] of [["damage", 1, 70], ["range", 1, 20], ["cooldown", 250, 5000]]) {
        if (!Number.isFinite(weapon[key]) || weapon[key] < min || weapon[key] > max) throw new Error(`Weapon ${key} must be from ${min} to ${max}.`);
      }
      const icon = safeText(weapon.icon, "Weapon icon", 6);
      return {
        id: weapon.id,
        name: safeText(weapon.name, "Weapon name", 32),
        icon,
        damage: weapon.damage,
        range: weapon.range,
        cooldown: weapon.cooldown,
        style: weapon.style
      };
    });

    const recipes = value.recipes === undefined ? [] : value.recipes;
    if (!Array.isArray(recipes) || recipes.length > 4) throw new Error("A package can add at most four recipes.");
    const recipeIds = new Set();
    const normalizedRecipes = recipes.map((recipe, index) => {
      onlyKeys(recipe, new Set(["id", "name", "icon", "cost"]), `Recipe ${index + 1}`);
      if (typeof recipe.id !== "string" || !weaponIds.has(recipe.id) || recipeIds.has(recipe.id)) {
        throw new Error("Each recipe must uniquely craft one weapon in this package.");
      }
      recipeIds.add(recipe.id);
      onlyKeys(recipe.cost, baseItems, "Recipe cost");
      const cost = {};
      for (const [item, amount] of Object.entries(recipe.cost)) {
        if (!Number.isInteger(amount) || amount < 1 || amount > 99) throw new Error("Recipe costs must be whole numbers from 1 to 99.");
        cost[item] = amount;
      }
      if (!Object.keys(cost).length) throw new Error("A recipe must require at least one existing game item.");
      return {
        id: recipe.id,
        name: safeText(recipe.name, "Recipe name", 40),
        icon: safeText(recipe.icon, "Recipe icon", 6),
        cost
      };
    });
    if (!Object.keys(effect).length && !normalizedWeapons.length) throw new Error("A package needs at least one gameplay effect or weapon.");
    if (normalizedWeapons.some(weapon => !recipeIds.has(weapon.id))) throw new Error("Every mod weapon needs a recipe made from existing game items.");

    return {
      schemaVersion: 1,
      id: value.id,
      name,
      version,
      author,
      description,
      category: value.category,
      effect: { ...effect },
      weapons: normalizedWeapons,
      recipes: normalizedRecipes
    };
  }

  function readInstalled() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(raw)) return [];
      const packages = [];
      const ids = new Set();
      for (const candidate of raw.slice(0, MAX_INSTALLED_PACKAGES)) {
        try {
          const mod = validatePackage(candidate);
          if (!ids.has(mod.id)) {
            packages.push(mod);
            ids.add(mod.id);
          }
        } catch (error) {
          console.warn("Skipping invalid installed mod package:", error.message);
        }
      }
      return packages;
    } catch (error) {
      console.warn("Installed mod packages could not be read:", error);
      return [];
    }
  }

  function writeInstalled(packages) {
    if (!Array.isArray(packages) || packages.length > MAX_INSTALLED_PACKAGES) {
      throw new Error(`You can install up to ${MAX_INSTALLED_PACKAGES} packages.`);
    }
    const normalized = [];
    const ids = new Set();
    for (const candidate of packages) {
      const mod = validatePackage(candidate);
      if (ids.has(mod.id)) throw new Error(`Duplicate package ID "${mod.id}".`);
      normalized.push(mod);
      ids.add(mod.id);
    }
    const serialized = JSON.stringify(normalized);
    if (byteLength(serialized) > 512 * 1024) throw new Error("Installed packages exceed the 512 KB storage limit.");
    localStorage.setItem(STORAGE_KEY, serialized);
    return normalized;
  }

  window.BlocklandsModSystem = Object.freeze({
    storageKey: STORAGE_KEY,
    maxPackageBytes: MAX_PACKAGE_BYTES,
    validatePackage,
    readInstalled,
    writeInstalled
  });
})();
