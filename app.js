const STORAGE_KEY = "grain_delay_labeling_catalogue_v1";
const STAGES = ["SORT", "REVIEW", "APPROVED"];
const GENRE_PRESETS = ["Techno", "Hypnotic Techno", "Dub Techno", "House", "Electro", "Breaks"];
const PATH_PRESETS = [
  "Sets/Warmup/Deep",
  "Sets/Peak-Time/Warehouse",
  "Sets/Closing/Hypnotic",
  "Label/Shortlist",
];
const DEFAULT_TAGS = ["Drive", "Hypnotic", "Raw", "Locked", "Tool", "Vocal"];

const SEED_TRACKS = [
  { id: "t-01", title: "Alterations", artist: "Morsal", bpm: 130, key: "7A", duration: 372, stage: "SORT", energy: 4, bass: 4, genre: "Techno", paths: [], tags: ["Hypnotic"], cues: {}, note: "", comments: "", playlists: [], folderPaths: [], url: "" },
  { id: "t-02", title: "Ebony Feathers", artist: "Claudio PRC", bpm: 129, key: "6A", duration: 408, stage: "REVIEW", energy: 3, bass: 4, genre: "Hypnotic Techno", paths: [], tags: ["Drive"], cues: {}, note: "", comments: "", playlists: [], folderPaths: [], url: "" },
  { id: "t-03", title: "Lipstick and Cigarettes", artist: "Architectural", bpm: 131, key: "8A", duration: 356, stage: "SORT", energy: 4, bass: 5, genre: "Techno", paths: [], tags: ["Raw"], cues: {}, note: "", comments: "", playlists: [], folderPaths: [], url: "" },
  { id: "t-04", title: "Scenario", artist: "Marcel Dettmann & Ben Klock", bpm: 132, key: "9A", duration: 394, stage: "APPROVED", energy: 5, bass: 4, genre: "Techno", paths: [], tags: ["Locked"], cues: {}, note: "", comments: "", playlists: [], folderPaths: [], url: "" },
  { id: "t-05", title: "Mekong Delta", artist: "Len Faki", bpm: 133, key: "5A", duration: 420, stage: "SORT", energy: 5, bass: 4, genre: "Techno", paths: [], tags: [], cues: {}, note: "", comments: "", playlists: [], folderPaths: [], url: "" },
  { id: "t-06", title: "Specular Echoes", artist: "Peryl", bpm: 130, key: "10A", duration: 365, stage: "SORT", energy: 3, bass: 3, genre: "Dub Techno", paths: [], tags: [], cues: {}, note: "", comments: "", playlists: [], folderPaths: [], url: "" },
  { id: "t-07", title: "Cloud Cream", artist: "Quelza", bpm: 131, key: "4A", duration: 382, stage: "REVIEW", energy: 4, bass: 4, genre: "Hypnotic Techno", paths: [], tags: [], cues: {}, note: "", comments: "", playlists: [], folderPaths: [], url: "" },
  { id: "t-08", title: "Adsath", artist: "Amotik", bpm: 134, key: "11A", duration: 348, stage: "SORT", energy: 5, bass: 5, genre: "Techno", paths: [], tags: [], cues: {}, note: "", comments: "", playlists: [], folderPaths: [], url: "" },
  { id: "t-09", title: "Last Transmission", artist: "Audio Units", bpm: 128, key: "3A", duration: 360, stage: "SORT", energy: 3, bass: 3, genre: "Electro", paths: [], tags: [], cues: {}, note: "", comments: "", playlists: [], folderPaths: [], url: "" },
  { id: "t-10", title: "Half Bearded Man", artist: "Fergus", bpm: 127, key: "2A", duration: 332, stage: "SORT", energy: 3, bass: 3, genre: "House", paths: [], tags: [], cues: {}, note: "", comments: "", playlists: [], folderPaths: [], url: "" },
  { id: "t-11", title: "Juju", artist: "Lucky People Center", bpm: 124, key: "1A", duration: 340, stage: "SORT", energy: 2, bass: 3, genre: "House", paths: [], tags: [], cues: {}, note: "", comments: "", playlists: [], folderPaths: [], url: "" },
  { id: "t-12", title: "Dawning", artist: "Marcel Dettmann", bpm: 131, key: "8B", duration: 376, stage: "SORT", energy: 4, bass: 4, genre: "Techno", paths: [], tags: [], cues: {}, note: "", comments: "", playlists: [], folderPaths: [], url: "" },
  { id: "t-13", title: "Blacklight Sleaze (Radio Slave Vocal Mix)", artist: "Peace Division", bpm: 126, key: "7B", duration: 412, stage: "SORT", energy: 4, bass: 4, genre: "House", paths: [], tags: [], cues: {}, note: "", comments: "", playlists: [], folderPaths: [], url: "" },
];

const state = loadState();
let selectedCueSlot = null;
let playTimer = null;
let elapsedSec = 0;
let isPlaying = false;
let tempoPct = 0;
let shuffleOn = true;
let keyLockOn = false;
let activeFilter = "ALL";
let searchQuery = "";
let layoutMode = "list";
let matchedRekordboxId = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.tracks) && parsed.tracks.length) {
        return {
          tracks: parsed.tracks,
          recentTracks: Array.isArray(parsed.recentTracks) ? parsed.recentTracks : [],
          customTags: Array.isArray(parsed.customTags) ? parsed.customTags : DEFAULT_TAGS,
          activeTrackId: parsed.activeTrackId || parsed.tracks[0].id,
        };
      }
    }
  } catch {
    // Fallback to seed tracks if storage is unavailable or corrupt.
  }
  return {
    tracks: structuredClone(SEED_TRACKS),
    recentTracks: [],
    customTags: [...DEFAULT_TAGS],
    activeTrackId: SEED_TRACKS[0].id,
  };
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    showToast("Storage quota reached — edits stay in memory.");
  }
}

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 2200);
}

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function parseTime(str) {
  const match = String(str || "").trim().match(/^(\d+):([0-5]\d)$/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function currentTrack() {
  return state.tracks.find((t) => t.id === state.activeTrackId) || state.tracks[0];
}

function setView(viewName) {
  const map = {
    browse: document.getElementById("browseView"),
    player: document.getElementById("playerView"),
    recent: document.getElementById("recentView"),
  };
  Object.entries(map).forEach(([name, el]) => {
    if (el) el.hidden = name !== viewName;
  });
  document.querySelectorAll(".nav-button").forEach((btn) => {
    const active = btn.dataset.view === viewName;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-current", active ? "page" : "false");
  });
}

function renderFilters() {
  const strip = document.getElementById("filterStrip");
  if (!strip) return;
  const filters = ["ALL", ...STAGES];
  strip.innerHTML = "";
  filters.forEach((f) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = f;
    btn.classList.toggle("active", activeFilter === f);
    btn.addEventListener("click", () => {
      activeFilter = f;
      renderBrowse();
    });
    strip.appendChild(btn);
  });
}

function renderBrowse() {
  renderFilters();
  const list = document.getElementById("trackList");
  const empty = document.getElementById("emptyState");
  const countEl = document.getElementById("resultCount");
  const statusEl = document.getElementById("collectionStatus");

  const q = searchQuery.trim().toLowerCase();
  const filtered = state.tracks.filter((t) => {
    const matchesStage = activeFilter === "ALL" || t.stage === activeFilter;
    const hay = `${t.title} ${t.artist} ${t.genre} ${t.paths.join(" ")} ${t.tags.join(" ")}`.toLowerCase();
    return matchesStage && (!q || hay.includes(q));
  });

  if (list) {
    list.classList.toggle("cards-layout", layoutMode === "cards");
    list.innerHTML = "";
    filtered.forEach((t, idx) => {
      const row = document.createElement("div");
      row.className = "track-row";
      row.innerHTML = `
        <span>${String(idx + 1).padStart(2, "0")}</span>
        <span><strong>${t.title}</strong><br><small>${t.artist}</small></span>
        <span>${t.bpm.toFixed(1)}</span>
        <span>${t.key}</span>
        <span>${t.stage}</span>
        <span>${t.energy}</span>
        <span>${t.bass}</span>
        <span>${fmtTime(t.duration)}</span>
        <span>›</span>
      `;
      row.addEventListener("click", () => {
        state.activeTrackId = t.id;
        elapsedSec = 0;
        saveState();
        renderPlayer();
        setView("player");
      });
      list.appendChild(row);
    });
  }

  if (empty) empty.hidden = filtered.length > 0;
  if (countEl) countEl.textContent = `${filtered.length} TRACKS`;
  if (statusEl) statusEl.textContent = `LABELING CATALOGUE · ${state.tracks.length} TRACKS`;
}

function renderWaveform(track) {
  const wf = document.getElementById("waveform");
  if (!wf) return;
  wf.innerHTML = "";
  const bars = 64;
  for (let i = 0; i < bars; i++) {
    const seed = Math.sin(i * 0.73 + track.title.length) * 0.5 + 0.5;
    const bar = document.createElement("span");
    bar.className = "wave-bar";
    bar.style.height = `${Math.max(12, Math.round(seed * 92))}%`;
    wf.appendChild(bar);
  }
  updateProgressUI();
}

function updateProgressUI() {
  const t = currentTrack();
  const pct = t.duration ? Math.min(100, (elapsedSec / t.duration) * 100) : 0;
  const prog = document.getElementById("waveProgress");
  const head = document.getElementById("wavePlayhead");
  const wrap = document.getElementById("waveformWrap");
  const miniProg = document.getElementById("miniProgress");
  const miniTime = document.getElementById("miniTime");
  const elapsedEl = document.getElementById("elapsedTime");
  const totalEl = document.getElementById("totalTime");
  const endEl = document.getElementById("waveEnd");

  if (prog) prog.style.width = `${pct}%`;
  if (head) head.style.left = `${pct}%`;
  if (wrap) wrap.setAttribute("aria-valuenow", String(Math.round(pct)));
  if (miniProg) miniProg.style.width = `${pct}%`;
  if (miniTime) miniTime.textContent = fmtTime(elapsedSec);
  if (elapsedEl) elapsedEl.textContent = fmtTime(elapsedSec);
  if (totalEl) totalEl.textContent = fmtTime(t.duration);
  if (endEl) endEl.textContent = fmtTime(t.duration);
}

function renderCues(track) {
  const grid = document.getElementById("hotCueGrid");
  const markers = document.getElementById("cueMarkers");
  if (!grid || !markers) return;
  grid.innerHTML = "";
  markers.innerHTML = "";

  for (let i = 1; i <= 8; i++) {
    const cue = track.cues[i];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cue-chip";
    btn.dataset.color = cue?.color || "ember";
    btn.textContent = cue
      ? `CUE ${i} · ${fmtTime(cue.timeSec)}${cue.note ? ` · ${cue.note}` : ""}`
      : `CUE ${i} · EMPTY`;
    btn.addEventListener("click", () => {
      selectedCueSlot = i;
      const editor = document.getElementById("cueEditor");
      if (editor) editor.hidden = false;
      document.getElementById("cueEditorHeading").textContent = `HOT CUE ${i}`;
      document.getElementById("cueEditorTime").textContent = cue ? fmtTime(cue.timeSec) : fmtTime(elapsedSec);
      document.getElementById("cueTimestampInput").value = fmtTime(cue ? cue.timeSec : elapsedSec);
      document.getElementById("cueNoteInput").value = cue?.note || "";
      document.getElementById("cueColorInput").value = cue?.color || "ember";
      if (cue) elapsedSec = cue.timeSec;
      updateProgressUI();
    });
    grid.appendChild(btn);

    if (cue && track.duration) {
      const m = document.createElement("span");
      m.className = "cue-marker";
      m.dataset.color = cue.color || "ember";
      m.style.left = `${Math.min(100, (cue.timeSec / track.duration) * 100)}%`;
      markers.appendChild(m);
    }
  }
}

function renderScoreRow(containerId, currentVal, onPick) {
  const box = document.getElementById(containerId);
  if (!box) return;
  box.innerHTML = "";
  for (let n = 1; n <= 5; n++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = String(n);
    btn.classList.toggle("active", currentVal === n);
    btn.addEventListener("click", () => onPick(n));
    box.appendChild(btn);
  }
}

function renderPlayer() {
  const t = currentTrack();
  const idx = state.tracks.findIndex((x) => x.id === t.id);
  const effectiveBpm = t.bpm * (1 + tempoPct / 100);

  document.getElementById("playerTrackNumber").textContent = `TRACK ${String(idx + 1).padStart(2, "0")}`;
  document.getElementById("playerTrackName").textContent = t.title;
  document.getElementById("playerArtist").textContent = t.artist;
  document.getElementById("metricBpm").textContent = effectiveBpm.toFixed(1);
  document.getElementById("metricTempo").textContent = `${tempoPct >= 0 ? "+" : ""}${tempoPct.toFixed(1)}%`;
  document.getElementById("metricKey").textContent = t.key;
  document.getElementById("metricLength").textContent = fmtTime(t.duration);
  document.getElementById("metricStage").textContent = t.stage;
  document.getElementById("reviewState").textContent = t.stage === "APPROVED" ? "APPROVED" : "NEEDS REVIEW";
  document.getElementById("footerState").textContent = `CLASSIFICATION: ${t.stage}`;

  document.getElementById("miniTrackName").textContent = t.title;
  document.getElementById("miniArtist").textContent = t.artist;

  const genreInput = document.getElementById("genreInput");
  if (genreInput) genreInput.value = t.genre || "";

  const stageBox = document.getElementById("stageButtons");
  if (stageBox) {
    stageBox.innerHTML = "";
    STAGES.forEach((st) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = st;
      btn.classList.toggle("active", t.stage === st);
      btn.addEventListener("click", () => {
        t.stage = st;
        saveState();
        renderPlayer();
        renderBrowse();
      });
      stageBox.appendChild(btn);
    });
  }

  renderScoreRow("energyScores", t.energy, (n) => {
    t.energy = n;
    saveState();
    renderPlayer();
    renderBrowse();
  });
  renderScoreRow("bassScores", t.bass, (n) => {
    t.bass = n;
    saveState();
    renderPlayer();
    renderBrowse();
  });

  const pathList = document.getElementById("categoryPathList");
  if (pathList) {
    pathList.innerHTML = "";
    (t.paths || []).forEach((p, i) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.textContent = `${p} ×`;
      chip.addEventListener("click", () => {
        t.paths.splice(i, 1);
        saveState();
        renderPlayer();
      });
      pathList.appendChild(chip);
    });
  }

  const quickAdd = document.getElementById("categoryPathQuickAdd");
  if (quickAdd) {
    quickAdd.innerHTML = "";
    PATH_PRESETS.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = `+ ${p}`;
      btn.addEventListener("click", () => {
        if (!t.paths.includes(p)) t.paths.push(p);
        saveState();
        renderPlayer();
      });
      quickAdd.appendChild(btn);
    });
  }

  const tagBox = document.getElementById("tagButtons");
  if (tagBox) {
    tagBox.innerHTML = "";
    state.customTags.forEach((tag) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = tag;
      btn.classList.toggle("active", t.tags.includes(tag));
      btn.addEventListener("click", () => {
        if (t.tags.includes(tag)) t.tags = t.tags.filter((x) => x !== tag);
        else t.tags.push(tag);
        saveState();
        renderPlayer();
      });
      tagBox.appendChild(btn);
    });
  }

  document.getElementById("memoryIdentity").textContent = `${t.artist} — ${t.title}`;
  document.getElementById("memoryGenre").textContent = t.genre || "Not set";
  document.getElementById("memoryComments").textContent = t.comments || "Not imported";
  document.getElementById("memoryPlaylists").textContent = t.playlists?.length ? t.playlists.join(", ") : "No playlist labels imported";
  document.getElementById("memoryFolderPaths").textContent = t.paths?.length ? t.paths.join(" · ") : "No catalog paths assigned";
  document.getElementById("memoryNote").textContent = t.note || "No listening note yet";

  renderWaveform(t);
  renderCues(t);
}

function togglePlay() {
  isPlaying = !isPlaying;
  const playBtn = document.getElementById("transportPlayButton");
  const miniBtn = document.getElementById("miniPlayButton");
  if (playBtn) playBtn.textContent = isPlaying ? "❚❚" : "▶";
  if (miniBtn) miniBtn.textContent = isPlaying ? "❚❚" : "▶";

  clearInterval(playTimer);
  if (isPlaying) {
    playTimer = setInterval(() => {
      const t = currentTrack();
      elapsedSec += 1;
      if (elapsedSec >= t.duration) {
        stepTrack(1);
      } else {
        updateProgressUI();
      }
    }, 1000);
  }
}

function stepTrack(dir) {
  const len = state.tracks.length;
  const idx = state.tracks.findIndex((t) => t.id === state.activeTrackId);
  const nextIdx = shuffleOn
    ? Math.floor(Math.random() * len)
    : (idx + dir + len) % len;
  state.activeTrackId = state.tracks[nextIdx].id;
  elapsedSec = 0;
  saveState();
  renderPlayer();
}

function parseRekordboxXml(xmlText) {
  const doc = new DOMParser().parseFromString(xmlText, "text/xml");
  const nodes = [...doc.querySelectorAll("COLLECTION > TRACK")];
  return nodes.map((el, i) => ({
    id: `rb-${el.getAttribute("TrackID") || i}`,
    title: el.getAttribute("Name") || `Track ${i + 1}`,
    artist: el.getAttribute("Artist") || "Unknown Artist",
    bpm: parseFloat(el.getAttribute("AverageBpm")) || 128,
    key: el.getAttribute("Tonality") || "8A",
    duration: parseInt(el.getAttribute("TotalTime"), 10) || 300,
    stage: "SORT",
    energy: 3,
    bass: 3,
    genre: el.getAttribute("Genre") || "",
    paths: [],
    tags: [],
    cues: {},
    note: "",
    comments: el.getAttribute("Comments") || "",
    playlists: [],
    folderPaths: [],
    dateAdded: el.getAttribute("DateAdded") || "",
    url: "",
  }));
}

function handleXmlFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const imported = parseRekordboxXml(String(reader.result || ""));
    if (!imported.length) {
      showToast("No TRACK entries found in XML.");
      return;
    }
    state.tracks = imported;
    state.recentTracks = imported.slice(0, 93);
    state.activeTrackId = imported[0].id;
    saveState();
    renderBrowse();
    renderPlayer();
    renderRecent();
    showToast(`Imported ${imported.length} tracks.`);
  };
  reader.readAsText(file);
}

function renderRecent() {
  const list = document.getElementById("recentTrackList");
  const empty = document.getElementById("recentEmpty");
  const count = document.getElementById("recentCount");
  if (count) count.textContent = `${state.recentTracks.length} TRACKS`;
  if (empty) empty.hidden = state.recentTracks.length > 0;
  if (!list) return;
  list.innerHTML = "";
  state.recentTracks.forEach((t) => {
    const row = document.createElement("div");
    row.className = "track-row";
    row.innerHTML = `<span>•</span><span><strong>${t.title}</strong> <small>${t.artist}</small></span><span>${t.bpm.toFixed(1)}</span><span>${t.key}</span><span>${t.stage}</span>`;
    row.addEventListener("click", () => {
      state.activeTrackId = t.id;
      saveState();
      renderPlayer();
      setView("player");
    });
    list.appendChild(row);
  });
}

function bindEvents() {
  document.querySelectorAll(".nav-button").forEach((btn) => {
    btn.addEventListener("click", () => setView(btn.dataset.view));
  });

  document.querySelectorAll(".toggle-button").forEach((btn) => {
    btn.addEventListener("click", () => {
      layoutMode = btn.dataset.layout;
      document.querySelectorAll(".toggle-button").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderBrowse();
    });
  });

  const searchInput = document.getElementById("searchInput");
  searchInput?.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderBrowse();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== searchInput) {
      e.preventDefault();
      searchInput?.focus();
    }
  });

  document.getElementById("xmlInput")?.addEventListener("change", (e) => handleXmlFile(e.target.files?.[0]));
  document.getElementById("recentXmlInput")?.addEventListener("change", (e) => handleXmlFile(e.target.files?.[0]));

  document.getElementById("addStreamTrackForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const url = document.getElementById("streamUrlInput").value.trim();
    const title = document.getElementById("streamTitleInput").value.trim() || url;
    const artist = document.getElementById("streamArtistInput").value.trim() || "External Link";
    const newTrack = {
      id: `stream-${Date.now()}`,
      title,
      artist,
      bpm: 128,
      key: "8A",
      duration: 300,
      stage: "SORT",
      energy: 3,
      bass: 3,
      genre: "",
      paths: [],
      tags: [],
      cues: {},
      note: "",
      comments: "",
      playlists: [],
      folderPaths: [],
      url,
    };
    state.tracks.unshift(newTrack);
    state.activeTrackId = newTrack.id;
    saveState();
    e.target.reset();
    document.getElementById("streamLinkStatus").textContent = `Added "${title}".`;
    renderBrowse();
    renderPlayer();
    setView("player");
  });

  document.getElementById("genreInput")?.addEventListener("change", (e) => {
    currentTrack().genre = e.target.value.trim();
    saveState();
    renderPlayer();
  });

  document.getElementById("categoryPathForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("categoryPathInput");
    const val = input.value.trim();
    if (!val) return;
    const t = currentTrack();
    if (!t.paths.includes(val)) t.paths.push(val);
    input.value = "";
    saveState();
    renderPlayer();
  });

  document.getElementById("newTagForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("newTagInput");
    const val = input.value.trim();
    if (!val) return;
    if (!state.customTags.includes(val)) state.customTags.push(val);
    const t = currentTrack();
    if (!t.tags.includes(val)) t.tags.push(val);
    input.value = "";
    saveState();
    renderPlayer();
  });

  document.getElementById("approveButton")?.addEventListener("click", () => {
    currentTrack().stage = "APPROVED";
    saveState();
    renderPlayer();
    renderBrowse();
    showToast("Track approved.");
  });

  document.getElementById("cueNoteForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!selectedCueSlot) return;
    const sec = parseTime(document.getElementById("cueTimestampInput").value) ?? elapsedSec;
    const note = document.getElementById("cueNoteInput").value.trim();
    const color = document.getElementById("cueColorInput").value;
    currentTrack().cues[selectedCueSlot] = { timeSec: sec, note, color };
    saveState();
    renderCues(currentTrack());
    showToast(`Saved Hot Cue ${selectedCueSlot}.`);
  });

  document.getElementById("transportPlayButton")?.addEventListener("click", togglePlay);
  document.getElementById("miniPlayButton")?.addEventListener("click", togglePlay);
  document.getElementById("previousButton")?.addEventListener("click", () => stepTrack(-1));
  document.getElementById("nextButton")?.addEventListener("click", () => stepTrack(1));

  document.getElementById("cueButton")?.addEventListener("click", () => {
    elapsedSec = 0;
    updateProgressUI();
  });

  document.getElementById("shuffleButton")?.addEventListener("click", (e) => {
    shuffleOn = !shuffleOn;
    e.currentTarget.classList.toggle("active", shuffleOn);
    e.currentTarget.setAttribute("aria-pressed", String(shuffleOn));
    e.currentTarget.textContent = shuffleOn ? "SHUFFLE ON" : "SHUFFLE OFF";
  });

  document.getElementById("keyLockButton")?.addEventListener("click", (e) => {
    keyLockOn = !keyLockOn;
    e.currentTarget.setAttribute("aria-pressed", String(keyLockOn));
    e.currentTarget.innerHTML = `<span class="key-lock-light"></span> KEY LOCK ${keyLockOn ? "ON" : "OFF"}`;
  });

  document.getElementById("tempoSlider")?.addEventListener("input", (e) => {
    tempoPct = parseFloat(e.target.value) || 0;
    renderPlayer();
  });

  document.getElementById("waveformWrap")?.addEventListener("click", (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    elapsedSec = ratio * currentTrack().duration;
    updateProgressUI();
  });

  const openPremium = () => {
    const dlg = document.getElementById("premiumDialog");
    document.getElementById("premiumDialogStatus").textContent = "Local catalogue edits are saved on this device; XML export remains locked.";
    dlg?.showModal?.();
  };
  document.getElementById("subscribePremiumButton")?.addEventListener("click", openPremium);
  document.getElementById("exportRekordboxButton")?.addEventListener("click", openPremium);

  document.getElementById("matchLocalTrackButton")?.addEventListener("click", () => {
    const dlg = document.getElementById("rekordboxMatchDialog");
    const select = document.getElementById("rekordboxMatchSelect");
    if (select) {
      select.innerHTML = "";
      state.tracks.forEach((t) => {
        const opt = document.createElement("option");
        opt.value = t.id;
        opt.textContent = `${t.artist} — ${t.title} (${t.bpm.toFixed(1)} BPM)`;
        select.appendChild(opt);
      });
    }
    dlg?.showModal?.();
  });

  document.getElementById("confirmRekordboxMatch")?.addEventListener("click", () => {
    const select = document.getElementById("rekordboxMatchSelect");
    matchedRekordboxId = select?.value || null;
    document.getElementById("rekordboxMatchDialog")?.close?.();
    if (matchedRekordboxId) showToast("Matched local Rekordbox track.");
  });

  document.querySelectorAll("[data-close-dialog]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.closeDialog)?.close?.();
    });
  });

  const genreList = document.getElementById("genreExamples");
  if (genreList) {
    GENRE_PRESETS.forEach((g) => {
      const opt = document.createElement("option");
      opt.value = g;
      genreList.appendChild(opt);
    });
  }
  const pathList = document.getElementById("categoryPathExamples");
  if (pathList) {
    PATH_PRESETS.forEach((p) => {
      const opt = document.createElement("option");
      opt.value = p;
      pathList.appendChild(opt);
    });
  }

  const updateClock = () => {
    const clock = document.getElementById("clock");
    if (clock) {
      const now = new Date();
      clock.textContent = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    }
  };
  updateClock();
  setInterval(updateClock, 15000);
}

bindEvents();
renderBrowse();
renderPlayer();
renderRecent();
