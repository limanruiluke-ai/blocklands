"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function loadModSystem() {
  const values = new Map();
  const window = {};
  const localStorage = {
    getItem: key => values.get(key) || null,
    setItem: (key, value) => values.set(key, value)
  };
  const context = { window, localStorage, TextEncoder, console };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "mod-system.js"), "utf8"), context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "mods.js"), "utf8"), context);
  return { api: window.BlocklandsModSystem, catalog: window.BLOCKLANDS_OFFICIAL_PACKAGES, legacy: window.BLOCKLANDS_MODS };
}

test("validates the official catalog and legacy tuning packages", () => {
  const { api, catalog, legacy } = loadModSystem();
  const packages = [
    ...legacy.map(mod => ({ schemaVersion: 1, ...mod, version: "1.0.0", author: "Blocklands" })),
    ...catalog
  ].map(mod => api.validatePackage(mod));

  assert.equal(packages.length, 55);
  assert.equal(new Set(packages.map(mod => mod.id)).size, 55);
  assert.equal(legacy.length, 50);
  assert.equal(catalog.length, 5);
  assert.equal(packages.find(mod => mod.id === "feather-gravity").effect.gravity, 0.55);
  assert.equal(packages.find(mod => mod.id === "blockfall-bash").effect.blockGravity, 1);
  assert.equal(packages.find(mod => mod.id === "tiny-planet").effect.playerScale, 0.72);
  assert.equal(packages.find(mod => mod.id === "party-mode").effect.confetti, 1);
});

test("rejects executable fields, unsafe text, invalid effects, and oversized packages", () => {
  const { api } = loadModSystem();
  const base = {
    schemaVersion: 1,
    id: "local-mod",
    name: "Local Mod",
    version: "1.0.0",
    author: "Tester",
    description: "A test package.",
    category: "Balance",
    effect: { speed: 1.1 }
  };

  assert.throws(() => api.validatePackage({ ...base, script: "run()" }), /unsupported field/);
  assert.throws(() => api.validatePackage({ ...base, effect: { speed: 99 } }), /must be a number/);
  assert.throws(() => api.validatePackage({ ...base, effect: { gravity: 0.1 } }), /must be a number/);
  assert.throws(() => api.validatePackage({ ...base, name: "<img>" }), /safe text/);
  assert.doesNotThrow(() => api.validatePackage({ ...base, effect: { gravity: 0.6, bounce: 0.8, doubleJump: 1, handScale: 1.4 } }));
  assert.throws(() => api.validatePackage({
    ...base,
    effect: {},
    weapons: [{ id: "mod-local-mod-blade", name: "Blade", icon: "✦", damage: 20, range: 5, cooldown: 600, style: "melee" }]
  }), /needs a recipe/);
  assert.throws(() => api.validatePackage(JSON.stringify(base).padEnd(33 * 1024, " ")), /32 KB/);
});

test("stores normalized packages and reads them back", () => {
  const { api, catalog } = loadModSystem();
  const balloonWorld = catalog.find(mod => mod.id === "balloon-world");

  api.writeInstalled([balloonWorld]);

  assert.equal(JSON.stringify(api.readInstalled()[0].effect), JSON.stringify({ gravity: 0.58, wind: 0.22, doubleJump: 1 }));
});
