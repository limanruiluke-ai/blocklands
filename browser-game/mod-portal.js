(() => {
  "use strict";

  const system = window.BlocklandsModSystem;
  const pendingKey = "blocklands-community-review-v1";
  const legacyPackages = window.BLOCKLANDS_MODS.map(mod => ({
    schemaVersion: 1, id: mod.id, name: mod.name, version: "1.0.0", author: "Blocklands",
    description: mod.description, category: mod.category, effect: mod.effect
  }));
  const officialPackages = [...legacyPackages, ...window.BLOCKLANDS_OFFICIAL_PACKAGES].map(mod => system.validatePackage(mod));
  const officialIds = new Set(officialPackages.map(mod => mod.id));
  const officialList = document.querySelector("#official-list");
  const communityList = document.querySelector("#community-list");
  const message = document.querySelector("#catalog-message");
  const search = document.querySelector("#catalog-search");
  let activeTab = "official";
  let pending = readPending();

  function readPending() {
    try {
      const entries = JSON.parse(localStorage.getItem(pendingKey) || "[]");
      if (!Array.isArray(entries)) return [];
      const ids = new Set();
      return entries.slice(0, 40).flatMap(entry => {
        try {
          const mod = system.validatePackage(entry);
          if (officialIds?.has(mod.id) || ids.has(mod.id)) return [];
          ids.add(mod.id);
          return [mod];
        } catch (error) {
          console.warn("Skipping invalid community package:", error.message);
          return [];
        }
      });
    } catch (error) {
      console.warn("Community review queue could not be read:", error);
      return [];
    }
  }

  function savePending() {
    localStorage.setItem(pendingKey, JSON.stringify(pending));
  }

  function installedPackages() {
    return system.readInstalled();
  }

  function setMessage(text, isError) {
    message.textContent = text;
    message.classList.toggle("error", Boolean(isError));
  }

  function makePackageCard(mod, trust, status) {
    const card = document.createElement("article");
    card.className = "mod-card";
    const header = document.createElement("header");
    const title = document.createElement("h3");
    title.textContent = mod.name;
    const label = document.createElement("span");
    label.className = `trust-label${trust === "Community · local" ? " community" : ""}`;
    label.textContent = trust;
    header.append(title, label);
    const description = document.createElement("p");
    description.textContent = mod.description;
    const meta = document.createElement("div");
    meta.className = "mod-meta";
    meta.textContent = `${mod.category} · v${mod.version} · by ${mod.author}`;
    const preview = document.createElement("div");
    preview.className = "package-preview";
    const effects = Object.entries(mod.effect || {}).map(([key, value]) => `${key}: ${value}`);
    const content = (mod.weapons || []).map(weapon => `${weapon.name} (${weapon.style}, ${weapon.damage} damage)`);
    preview.textContent = [...effects, ...content].join(" · ") || "Content package";
    const actions = document.createElement("div");
    actions.className = "card-actions";
    card.append(header, description, meta, preview, actions);

    if (status === "pending") {
      const approve = document.createElement("button");
      approve.type = "button";
      approve.className = "primary-button";
      approve.textContent = "Review & approve";
      approve.addEventListener("click", () => approvePackage(mod));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Discard";
      remove.addEventListener("click", () => {
        pending = pending.filter(entry => entry.id !== mod.id);
        savePending();
        renderCommunity();
        setMessage(`${mod.name} removed from the local review queue.`);
      });
      actions.append(approve, remove);
    } else if (status === "installed") {
      const installedLabel = document.createElement("span");
      installedLabel.className = "trust-label";
      installedLabel.textContent = "Installed";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Uninstall";
      remove.addEventListener("click", () => uninstallPackage(mod));
      actions.append(installedLabel, remove);
    } else {
      const isInstalled = installedPackages().some(entry => entry.id === mod.id);
      const install = document.createElement("button");
      install.type = "button";
      install.className = "primary-button";
      install.textContent = isInstalled ? "Installed in this browser" : "Install in game";
      install.disabled = isInstalled;
      install.addEventListener("click", () => installOfficial(mod));
      actions.append(install);
    }
    return card;
  }

  function matchesSearch(mod) {
    const query = search.value.trim().toLowerCase();
    return !query || `${mod.name} ${mod.category} ${mod.description} ${mod.author}`.toLowerCase().includes(query);
  }

  function renderOfficial() {
    const installed = new Set(installedPackages().map(mod => mod.id));
    officialList.replaceChildren();
    const entries = officialPackages.filter(matchesSearch);
    for (const mod of entries) officialList.append(makePackageCard(mod, "Official", installed.has(mod.id) ? "official-installed" : "official"));
    if (!entries.length) officialList.append(emptyState("No official mods match this search."));
    document.querySelector("#official-count").textContent = `(${officialPackages.length})`;
  }

  function renderCommunity() {
    const installed = installedPackages().filter(mod => !officialIds.has(mod.id));
    communityList.replaceChildren();
    const entries = [
      ...pending.filter(matchesSearch).map(mod => ({ mod, status: "pending" })),
      ...installed.filter(matchesSearch).map(mod => ({ mod, status: "installed" }))
    ];
    for (const { mod, status } of entries) communityList.append(makePackageCard(mod, "Community · local", status));
    if (!entries.length) communityList.append(emptyState("No community packages yet. Import a JSON package or create one above."));
    document.querySelector("#community-count").textContent = `(${pending.length} pending · ${installed.length} installed)`;
  }

  function emptyState(text) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = text;
    return empty;
  }

  function installOfficial(mod) {
    if (!confirm(`Install ${mod.name} into this browser's Blocklands game? You can enable or remove it from the in-game mod browser.`)) return;
    try {
      const current = installedPackages().filter(entry => entry.id !== mod.id);
      system.writeInstalled([...current, mod]);
      renderOfficial();
      setMessage(`${mod.name} installed. Open the game and use Browse mods to enable it.`);
    } catch (error) {
      setMessage(error.message, true);
    }
  }

  function approvePackage(mod) {
    if (!confirm(`Review ${mod.name} (${mod.id}) by ${mod.author}?\n\n${mod.description}\n\nOnly validated data effects and recipes are accepted. Approve and install this package in this browser?`)) return;
    try {
      const current = installedPackages().filter(entry => entry.id !== mod.id);
      system.writeInstalled([...current, mod]);
      pending = pending.filter(entry => entry.id !== mod.id);
      savePending();
      renderCommunity();
      setMessage(`${mod.name} approved and installed. Open the game to enable it.`);
    } catch (error) {
      setMessage(error.message, true);
    }
  }

  function uninstallPackage(mod) {
    if (!confirm(`Uninstall ${mod.name}? This removes its package from this browser.`)) return;
    try {
      system.writeInstalled(installedPackages().filter(entry => entry.id !== mod.id));
      renderCommunity();
      setMessage(`${mod.name} uninstalled from this browser.`);
    } catch (error) {
      setMessage(error.message, true);
    }
  }

  function submitPackage(candidate) {
    const mod = system.validatePackage(candidate);
    if (officialIds.has(mod.id)) throw new Error("That ID belongs to an official package.");
    if (installedPackages().some(entry => entry.id === mod.id)) throw new Error("That package ID is already installed; uninstall it before submitting an update.");
    if (pending.some(entry => entry.id === mod.id)) throw new Error("That package ID is already in the review queue.");
    if (pending.length >= 40) throw new Error("The local review queue is full.");
    pending = [...pending, mod];
    savePending();
    renderCommunity();
    setMessage(`${mod.name} added to this browser's review queue.`);
  }

  function downloadPackage(mod) {
    const blob = new Blob([JSON.stringify(mod, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${mod.id}.blocklands-mod.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function packageIdFromName(name) {
    const id = name.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
    return id.length >= 2 ? id : `mod-${id || "pack"}`;
  }

  function createPackage(event) {
    event.preventDefault();
    const name = document.querySelector("#create-name").value.trim();
    const description = document.querySelector("#create-description").value.trim();
    const [effectName, defaultValue] = document.querySelector("#create-effect").value.split("|");
    const mod = system.validatePackage({
      schemaVersion: 1,
      id: packageIdFromName(name),
      name,
      version: "1.0.0",
      author: "Local creator",
      description,
      category: "Balance",
      effect: { [effectName]: Number(defaultValue) }
    });
    submitPackage(mod);
    downloadPackage(mod);
    document.querySelector("#create-form").reset();
  }

  async function responseTextWithinLimit(response) {
    if (!response.ok) throw new Error(`The package URL returned HTTP ${response.status}.`);
    const contentLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > system.maxPackageBytes) throw new Error("Mod packages must be 32 KB or smaller.");
    if (!response.body) {
      const text = await response.text();
      if (new TextEncoder().encode(text).length > system.maxPackageBytes) throw new Error("Mod packages must be 32 KB or smaller.");
      return text;
    }
    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > system.maxPackageBytes) {
        await reader.cancel();
        throw new Error("Mod packages must be 32 KB or smaller.");
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return new TextDecoder().decode(bytes);
  }

  document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", () => {
      activeTab = tab.dataset.tab;
      document.querySelectorAll(".tab").forEach(item => item.classList.toggle("active", item === tab));
      document.querySelector("#official-panel").classList.toggle("hidden", activeTab !== "official");
      document.querySelector("#community-panel").classList.toggle("hidden", activeTab !== "community");
      render();
    });
  });
  document.querySelector("#create-form").addEventListener("submit", event => {
    try { createPackage(event); } catch (error) { setMessage(error.message, true); }
  });
  document.querySelector("#package-file").addEventListener("change", async event => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > system.maxPackageBytes) { setMessage("Mod packages must be 32 KB or smaller.", true); return; }
    try {
      submitPackage(system.validatePackage(await file.text()));
    } catch (error) {
      setMessage(error.message || "That package could not be read.", true);
    }
  });
  document.querySelector("#import-url").addEventListener("click", async () => {
    let url;
    try {
      url = new URL(document.querySelector("#package-url").value.trim());
      const localHttp = url.origin === location.origin && url.protocol === "http:";
      if (url.protocol !== "https:" && !localHttp) throw new Error("Use an HTTPS package link (HTTP is allowed only from this local game site).");
    } catch (error) {
      setMessage(error.message || "Enter a valid HTTPS package URL.", true);
      return;
    }
    const button = document.querySelector("#import-url");
    button.disabled = true;
    try {
      const response = await fetch(url.href, { credentials: "omit", redirect: "follow" });
      const finalUrl = new URL(response.url);
      if (finalUrl.protocol !== "https:" && !(finalUrl.protocol === "http:" && finalUrl.origin === location.origin)) {
        throw new Error("Package links must remain HTTPS (or same-origin local HTTP) after redirects.");
      }
      submitPackage(system.validatePackage(await responseTextWithinLimit(response)));
    } catch (error) {
      setMessage(error.message || "Could not fetch that package. The host may block cross-origin access.", true);
    } finally {
      button.disabled = false;
    }
  });
  search.addEventListener("input", render);
  window.addEventListener("storage", event => {
    if (event.key === system.storageKey || event.key === pendingKey) {
      pending = readPending();
      render();
    }
  });

  function render() {
    if (activeTab === "official") renderOfficial();
    else renderCommunity();
  }
  renderOfficial();
  renderCommunity();
})();
