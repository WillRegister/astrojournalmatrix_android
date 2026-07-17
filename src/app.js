import { getAstroSnapshot } from "./astro.js";

const STORAGE_KEYS = {
  journal: "astro-matrix-journal",
  gematria: "astro-matrix-gematria",
  gematriaSessions: "astro-matrix-gematria-sessions",
  alarms: "astro-matrix-alarms",
  dateDb: "astro-matrix-date-db",
  locationDb: "astro-matrix-location-db",
  activeNumber: "astro-matrix-active-number",
  geocodeCache: "astro-matrix-geocode-cache",
};

const NATIVE_NOTIFICATIONS = typeof window !== "undefined" && window.AndroidNotifications ? window.AndroidNotifications : null;

const TAB_SYMBOLS = {
  oracle: "◉",
  logbook: "✎",
  gematria: "⌘",
  cycles: "⟳",
  atlas: "⌖",
  nexus: "⊚",
};

const PLANET_SYMBOLS = {
  sun: "☉",
  moon: "☾",
  mercury: "☿",
  venus: "♀",
  mars: "♂",
  jupiter: "♃",
  saturn: "♄",
  uranus: "♅",
  neptune: "♆",
  pluto: "♇",
};

const PLANET_ORDER = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"];
const GEMATRIA_CIPHERS = [
  "ordinal",
  "reverse_ordinal",
  "reduction",
  "reverse_reduction",
  "primes",
  "reverse_primes",
  "septenary",
  "extended",
  "reverse_extended",
];

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101];
const SEPTENARY = [1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1];
const EXTENDED = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400, 500, 600, 700, 800];

const seedJournal = [
  {
    id: crypto.randomUUID(),
    timestamp: "2026-04-04T18:00:00Z",
    title: "Conjunction corridor at 189",
    note: "Moon sliding through Libra sector, brushing Jupiter. Noted repeated 189 / 191 pattern and a sharper social echo after noon.",
  },
  {
    id: crypto.randomUUID(),
    timestamp: "2026-04-02T06:20:00Z",
    title: "Libra range signal",
    note: "Wanted every entry where the moon ran through the 180 to 210 corridor. This one fits. Tone felt balanced, mirrored, relational.",
  },
  {
    id: crypto.randomUUID(),
    timestamp: "2026-03-29T22:45:00Z",
    title: "Mars adjacency",
    note: "Moon nearly sat on Mars. Fast pulse, harder edge, stronger bodily awareness. Useful benchmark for conjunction searches.",
  },
  {
    id: crypto.randomUUID(),
    timestamp: "2026-03-20T03:33:00Z",
    title: "Threshold note",
    note: "Equinox threshold. Moon crossed the zero gate with the sun nearby. Strong reset symbolism, ideal for anniversary and pattern work.",
  },
];

const seedGematriaDb = ["matrix", "oracle", "moon", "libra", "signal", "watcher", "geometry", "eye", "archive", "pattern", "anniversary"];
const seedAlarms = [
  { id: crypto.randomUUID(), label: "Moon conjunct anything", subject: "moon", trigger: "conjunction", orb: 2, sound: "default", enabled: true },
  { id: crypto.randomUUID(), label: "Moon every degree", subject: "moon", trigger: "degree-step", orb: 1, sound: "alarm", enabled: true },
];
const seedDateDb = [
  { id: crypto.randomUUID(), label: "today", date: todayIso() },
  { id: crypto.randomUUID(), label: "origin", date: "1989-10-22" },
];
const seedLocationDb = [
  { id: crypto.randomUUID(), label: "carthage", name: "Carthage, Missouri", lat: 37.1764, lon: -94.3102 },
  { id: crypto.randomUUID(), label: "new york", name: "New York, New York", lat: 40.7128, lon: -74.006 },
];
const seedGematriaSessions = [];

const appState = {
  activeTab: "oracle",
  oracleDate: todayIso(),
  selectedJournalId: null,
  activeNumber: loadStorage(STORAGE_KEYS.activeNumber, null),
  journalDraft: { timestamp: new Date().toISOString(), title: "", note: "" },
  journalExportFrom: todayIso(),
  journalFilters: { keyword: "", moonMin: "", moonMax: "", eventTag: "all", sortBy: "date-desc" },
  nexusQuery: "",
  gematriaInput: "matrix code",
  gematriaMode: loadStorage("astro-matrix-gematria-mode", "cross"),
  gematriaMatchScope: "all",
  gematriaSessionId: "",
  gematriaSessionDraft: "",
  expandedSessions: new Set(),
  enabledCiphers: new Set(["ordinal", "reverse_ordinal", "primes", "extended"]),
  cycleForm: {
    baseDate: todayIso(),
    targetDate: todayIso(),
    baseLabel: "today",
    targetLabel: "today",
    baseSavedId: "",
    targetSavedId: "",
  },
  locationForm: {
    originLabel: "carthage",
    originName: "Carthage, Missouri",
    originLat: "37.1764",
    originLon: "-94.3102",
    originSavedId: "",
    destinationLabel: "new york",
    destinationName: "New York, New York",
    destinationLat: "40.7128",
    destinationLon: "-74.0060",
    destinationSavedId: "",
  },
  locationLookupStatus: "",
};

function loadDomainState() {
  const journal = loadStorage(STORAGE_KEYS.journal, seedJournal).map(enrichJournalEntry);
  const alarms = loadStorage(STORAGE_KEYS.alarms, seedAlarms);
  const gematriaDb = loadStorage(STORAGE_KEYS.gematria, seedGematriaDb);
  const gematriaSessions = loadStorage(STORAGE_KEYS.gematriaSessions, seedGematriaSessions);
  const dateDb = loadStorage(STORAGE_KEYS.dateDb, seedDateDb);
  const locationDb = loadStorage(STORAGE_KEYS.locationDb, seedLocationDb);
  const geocodeCache = loadStorage(STORAGE_KEYS.geocodeCache, {});
  return { journal, alarms, gematriaDb, gematriaSessions, dateDb, locationDb, geocodeCache };
}

const domainState = loadDomainState();
if (!appState.selectedJournalId && domainState.journal[0]) appState.selectedJournalId = domainState.journal[0].id;

consumeAndroidLaunchPayload();
renderApp();
syncAndroidBackgroundState();
if (typeof window !== "undefined") {
  window.handleAndroidLaunchPayload = (payload) => applyAndroidLaunchPayload(payload);
  window.setInterval(() => syncAndroidBackgroundState(), 60000);
}

document.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-tab]");
  if (tab) {
    appState.activeTab = tab.dataset.tab;
    renderApp();
    return;
  }

  const numberChip = event.target.closest("[data-number]");
  if (numberChip) {
    appState.activeNumber = appState.activeNumber === numberChip.dataset.number ? null : numberChip.dataset.number;
    saveStorage(STORAGE_KEYS.activeNumber, appState.activeNumber);
    renderApp();
    return;
  }

  const clearActive = event.target.closest("[data-clear-active]");
  if (clearActive) {
    appState.activeNumber = null;
    saveStorage(STORAGE_KEYS.activeNumber, appState.activeNumber);
    renderApp();
    return;
  }

  const gemWord = event.target.closest("[data-gem-word]");
  if (gemWord) {
    appState.gematriaInput = gemWord.dataset.gemWord;
    appState.activeTab = "gematria";
    renderApp();
    return;
  }

  const journalRow = event.target.closest("[data-entry-id]");
  if (journalRow) {
    appState.selectedJournalId = appState.selectedJournalId === journalRow.dataset.entryId ? null : journalRow.dataset.entryId;
    renderApp();
    return;
  }

  const alarmToggle = event.target.closest("[data-toggle-alarm]");
  if (alarmToggle) {
    const id = alarmToggle.dataset.toggleAlarm;
    domainState.alarms = domainState.alarms.map((alarm) => (alarm.id === id ? { ...alarm, enabled: !alarm.enabled } : alarm));
    saveStorage(STORAGE_KEYS.alarms, domainState.alarms);
    syncAndroidBackgroundState();
    renderApp();
    return;
  }

  const gemMode = event.target.closest("[data-gematria-mode]");
  if (gemMode) {
    appState.gematriaMode = gemMode.dataset.gematriaMode;
    saveStorage("astro-matrix-gematria-mode", appState.gematriaMode);
    if (appState.activeTab === "gematria") renderGematriaLive();
    else renderApp();
    return;
  }

  const gemScopeBtn = event.target.closest("[data-gematria-scope-btn]");
  if (gemScopeBtn) {
    appState.gematriaMatchScope = gemScopeBtn.dataset.gematriaScopeBtn;
    renderApp();
    return;
  }

  const geocodeButton = event.target.closest("[data-geocode-target]");
  if (geocodeButton) {
    resolveLocation(geocodeButton.dataset.geocodeTarget);
    return;
  }

  const dateToggle = event.target.closest("[data-date-toggle]");
  if (dateToggle) {
    toggleSavedDate(dateToggle.dataset.dateToggle);
    return;
  }

  const savedDateApply = event.target.closest("[data-date-apply]");
  if (savedDateApply) {
    applySavedDate(savedDateApply.dataset.dateApply, savedDateApply.dataset.dateTarget);
    return;
  }

  const locationToggle = event.target.closest("[data-location-toggle]");
  if (locationToggle) {
    toggleSavedLocation(locationToggle.dataset.locationToggle);
    return;
  }

  const savedLocationApply = event.target.closest("[data-location-apply]");
  if (savedLocationApply) {
    applySavedLocation(savedLocationApply.dataset.locationApply, savedLocationApply.dataset.locationTarget);
    return;
  }

  const sessionSelect = event.target.closest("[data-session-select]");
  if (sessionSelect) {
    appState.gematriaSessionId = sessionSelect.dataset.sessionSelect;
    renderApp();
    return;
  }

  const sessionToggle = event.target.closest("[data-session-toggle]");
  if (sessionToggle) {
    toggleSessionExpanded(sessionToggle.dataset.sessionToggle);
    renderApp();
    return;
  }

  const sessionPhraseToggle = event.target.closest("[data-session-phrase-toggle]");
  if (sessionPhraseToggle) {
    toggleSessionPhrase(sessionPhraseToggle.dataset.sessionPhraseToggle);
    return;
  }

  const sessionDelete = event.target.closest("[data-session-delete]");
  if (sessionDelete) {
    deleteSession(sessionDelete.dataset.sessionDelete);
    return;
  }

  const exportButton = event.target.closest("[data-export]");
  if (exportButton) {
    handleExport(exportButton.dataset.export);
    return;
  }

  const notifyButton = event.target.closest("[data-test-alarm]");
  if (notifyButton) {
    const alarm = domainState.alarms.find((item) => item.id === notifyButton.dataset.testAlarm);
    if (alarm) {
      sendTestNotification(alarm);
    }
  }
});

document.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  if (target.matches("[data-journal-filter]")) {
    appState.journalFilters[target.dataset.journalFilter] = target.value;
    renderApp();
    return;
  }

  if (target.matches("[data-cipher-toggle]")) {
    const cipher = target.dataset.cipherToggle;
    if (target.checked) appState.enabledCiphers.add(cipher);
    else appState.enabledCiphers.delete(cipher);
    if (appState.activeTab === "gematria") renderGematriaLive();
    else renderApp();
    return;
  }

  if (target.matches("[data-location-field]")) {
    const field = target.dataset.locationField;
    appState.locationForm[field] = target.value;
    syncLocationSavedSelection(field);
    renderApp();
    if (field === "originName") {
      resolveLocation("origin");
    } else if (field === "destinationName") {
      resolveLocation("destination");
    }
    return;
  }

  if (target.matches("[data-cycle-field]")) {
    appState.cycleForm[target.dataset.cycleField] = target.value;
    syncCycleSavedSelection(target.dataset.cycleField);
    renderApp();
    return;
  }

  if (target.matches("[data-nexus-input]")) {
    appState.nexusQuery = target.value;
    renderApp();
    return;
  }

  if (target.matches("[data-session-scope]")) {
    appState.gematriaMatchScope = target.value;
    renderApp();
    return;
  }

  if (target.matches("[data-session-select-input]")) {
    appState.gematriaSessionId = target.value;
    renderApp();
    return;
  }

  if (target.matches("[data-date-select]")) {
    applySavedDate(target.value, target.dataset.dateSelect);
    return;
  }

  if (target.matches("[data-location-select]")) {
    applySavedLocation(target.value, target.dataset.locationSelect);
    return;
  }
});

document.addEventListener("input", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  if (target.matches("[data-gematria-input]")) {
    appState.gematriaInput = target.value;
    renderGematriaLive();
    return;
  }

  if (target.matches("[data-journal-draft]")) {
    appState.journalDraft[target.dataset.journalDraft] = target.value;
    return;
  }

  if (target.matches("[data-journal-filter]")) {
    appState.journalFilters[target.dataset.journalFilter] = target.value;
    renderApp();
    return;
  }

  if (target.matches("[data-journal-export]")) {
    appState.journalExportFrom = target.value;
    return;
  }

  if (target.matches("[data-nexus-input]")) {
    appState.nexusQuery = target.value;
    return;
  }

  if (target.matches("[data-session-draft]")) {
    appState.gematriaSessionDraft = target.value;
    return;
  }

  if (target.matches("[data-cycle-field]")) {
    appState.cycleForm[target.dataset.cycleField] = target.value;
    return;
  }

  if (target.matches("[data-oracle-field]")) {
    appState.oracleDate = target.value;
    renderApp();
    return;
  }

  if (target.matches("[data-location-field]")) {
    const field = target.dataset.locationField;
    appState.locationForm[field] = target.value;
    
    if (field === "originName" || field === "destinationName") {
      const slot = field === "originName" ? "origin" : "destination";
      const toggleBtn = document.querySelector(`[data-location-toggle="${slot}"]`);
      if (toggleBtn) {
        toggleBtn.classList.remove("active");
        toggleBtn.innerHTML = "+";
      }
    }
    return;
  }
});

document.addEventListener("submit", (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  event.preventDefault();

  if (form.matches("[data-journal-form]")) {
    handleJournalCreate(new FormData(form));
    return;
  }

  if (form.matches("[data-alarm-form]")) {
    handleAlarmCreate(new FormData(form));
    return;
  }

  if (form.matches("[data-gematria-form]")) {
    handleGematriaAdd(new FormData(form));
    return;
  }

  if (form.matches("[data-session-form]")) {
    handleSessionCreate(new FormData(form));
    return;
  }

  if (form.matches("[data-session-add-word-form]")) {
    const data = new FormData(form);
    const word = String(data.get("word") || "").trim();
    if (word) {
      toggleSessionPhrase(word);
    }
    form.reset();
    return;
  }

  if (form.matches("[data-cycle-form]") || form.matches("[data-location-form]")) return;
});

function renderApp() {
  const app = document.getElementById("app");
  app.innerHTML = `
    <div class="chrome">
      <div class="eye-field" aria-hidden="true">
        <div class="eye-glyph eye-glyph-a">◉</div>
      </div>
      <div class="tabs tabs-floating">
        ${renderTab("oracle")}
        ${renderTab("logbook")}
        ${renderTab("gematria")}
        ${renderTab("cycles")}
        ${renderTab("atlas")}
        ${renderTab("nexus")}
      </div>
      ${renderTabContent()}
    </div>
  `;
  renderGematriaLive();
}

function renderTab(tab) {
  return `<button class="tab ${appState.activeTab === tab ? "active" : ""}" data-tab="${tab}" title="${tab}">${TAB_SYMBOLS[tab]}</button>`;
}

function renderTabContent() {
  switch (appState.activeTab) {
    case "oracle":
      return renderOracle();
    case "logbook":
      return renderLogbook();
    case "gematria":
      return renderGematria();
    case "cycles":
      return renderCycles();
    case "atlas":
      return renderAtlas();
    case "nexus":
      return renderNexus();
    default:
      return "";
  }
}

function renderOracle() {
  const oracleIso = oracleMomentIso();
  const snapshot = finalizeSnapshot(getAstroSnapshot(oracleIso));
  const alarmCards = domainState.alarms
    .map(
      (alarm) => `
        <article class="mini-card">
          <div class="subline">${PLANET_SYMBOLS[alarm.subject] ?? "◎"} :: ${renderTriggerSymbol(alarm.trigger)}</div>
          <strong>${escapeHtml(alarm.label)}</strong>
          <p>${activeNumberChip(alarm.orb)} ${renderSoundSymbol(alarm.sound)}</p>
          <div class="chip-row">
            <button data-toggle-alarm="${alarm.id}">${alarm.enabled ? "◉ ON" : "○ OFF"}</button>
            <button data-test-alarm="${alarm.id}">♪</button>
          </div>
        </article>
      `
    )
    .join("");

  return `
    <section class="grid">
      ${renderOracleActiveStrip(snapshot)}
      <article class="panel span-8">
        <h2>◉ Astronomical Oracle</h2>
        <div class="section-desc">View planetary positions and aspect matrices for the selected date</div>
        <div class="form-grid two">
          <label>Date Input<input type="date" data-oracle-field="oracleDate" value="${escapeAttr(appState.oracleDate)}" /></label>
          <label>Quick Select Date<select data-date-select="oracle">${renderSavedDateOptions("")}</select></label>
        </div>
        <div class="split-oracle-view" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 18px; margin-top: 16px;">
          <div class="oracle-wheel-card" style="display: flex; justify-content: center; align-items: center; padding: 10px; border: 1px solid var(--line); border-radius: 20px; background: var(--panel-soft);">
            ${renderZodiacWheel(snapshot)}
          </div>
          <div class="oracle-stats-card" style="display: flex; flex-direction: column;">
            <div class="stats-grid" style="margin-bottom: 12px; grid-template-columns: repeat(2, 1fr);">
              <div class="stat-card" style="padding: 10px;"><span>◷ Oracle Time</span><strong style="font-size: 1rem; margin-top: 4px;">${formatDateTime(oracleIso)}</strong></div>
              <div class="stat-card" style="padding: 10px;"><span>☾ Moon Position</span><strong style="font-size: 1rem; margin-top: 4px;">${activeNumberChip(snapshot.moon)} ${zodiacBand(snapshot.moon)}</strong></div>
              <div class="stat-card" style="padding: 10px;"><span>☉ Sun Position</span><strong style="font-size: 1rem; margin-top: 4px;">${activeNumberChip(snapshot.sun)} ${zodiacBand(snapshot.sun)}</strong></div>
              <div class="stat-card" style="padding: 10px;"><span>◌ Moon Distance</span><strong style="font-size: 1rem; margin-top: 4px;">${activeNumberChip(Math.round(snapshot.moonDistanceKm))} km</strong></div>
            </div>
            ${renderAstroMatrix(snapshot)}
          </div>
        </div>
      </article>
      <article class="panel span-4">
        <h2>⌁ Planetary Alarms</h2>
        <div class="section-desc">Trigger alerts when specific planetary alignments occur</div>
        <div class="alarm-grid">${alarmCards}</div>
        <form class="stack" style="margin-top:14px;" data-alarm-form>
          <label>Label<input name="label" placeholder="moon square mars" required /></label>
          <div class="form-grid two">
            <label>Subject
              <select name="subject">
                <option value="moon">☾</option>
                <option value="sun">☉</option>
                <option value="venus">♀</option>
                <option value="mars">♂</option>
              </select>
            </label>
            <label>Trigger
              <select name="trigger">
                <option value="conjunction">☌</option>
                <option value="degree-step">1°</option>
                <option value="ingress">⇢</option>
                <option value="opposition">☍</option>
              </select>
            </label>
          </div>
          <div class="form-grid two">
            <label>Orb (Degrees)<input type="number" name="orb" min="1" max="12" value="2" required /></label>
            <label>Sound 
              <select name="sound">
                <option value="default">◌</option>
                <option value="alarm">⏰</option>
                <option value="ring">☎</option>
                <option value="silent">∅</option>
              </select>
            </label>
          </div>
          <button class="primary" type="submit">Save Alarm</button>
        </form>
      </article>
    </section>
  `;
}

function renderLogbook() {
  const filteredEntries = filterJournal(domainState.journal, appState.journalFilters);
  return `
    <section class="grid">
      <article class="panel span-12">
        <h2>+ Create Logbook Entry</h2>
        <div class="section-desc">Record patterns, events, and numerical sightings linked to current transit data</div>
        <form class="stack" data-journal-form>
          <div class="subline">${formatDateTime(new Date().toISOString())}</div>
          <label>Title / Event Name<input name="title" data-journal-draft="title" value="${escapeAttr(appState.journalDraft.title)}" placeholder="Enter title..." required /></label>
          <label>Notes / Pattern Description<textarea name="note" data-journal-draft="note" placeholder="Write logs here. Mention numbers to link them..." required>${escapeHtml(appState.journalDraft.note)}</textarea></label>
          <button class="primary" type="submit">Save Log Entry</button>
        </form>
      </article>
      <article class="panel span-12">
        <h2>⌕ Search Logbook</h2>
        <div class="section-desc">Filter through your journal entry history by keywords or active frequencies</div>
        <label>Keyword Filter<input data-journal-filter="keyword" value="${escapeAttr(appState.journalFilters.keyword)}" placeholder="Filter by keyword..." /></label>
        ${appState.activeNumber !== null ? `
          <div class="chip-row">
            <button class="pill active-pill" data-clear-active>Active Number: # ${appState.activeNumber} (Click to clear)</button>
          </div>
        ` : ""}
      </article>
      <article class="panel span-12">
        <h2>⇣ Export Journal</h2>
        <div class="section-desc">Download logbook archives in JSON or Markdown format</div>
        <div class="export-row">
          <label>Export From Date<input type="date" data-journal-export value="${escapeAttr(appState.journalExportFrom)}" /></label>
          <button type="button" data-export="journal-json">Export JSON</button>
          <button type="button" data-export="journal-md">Export MD</button>
        </div>
      </article>
      <article class="panel span-12">
        <h2>✎ Journal Entries</h2>
        <div class="section-desc">Chronological feed of your saved logs and corresponding astronomical charts</div>
        <div class="stack">
          ${filteredEntries.map((entry) => renderEntryRow(entry)).join("") || `<p>∅ No entries match filters</p>`}
        </div>
      </article>
    </section>
  `;
}

function renderGematria() {
  const current = getGematriaCurrent();
  const session = getSelectedSession();
  const inSession = session ? session.words.includes(normalizePhrase(appState.gematriaInput)) : false;
  
  const toggleText = inSession ? "− Remove Current Word from Active Session" : "+ Add Current Word to Active Session";
  const toggleClass = inSession ? "phrase-toggle-btn in-session" : "phrase-toggle-btn not-in-session";
  const sessionButton = session 
    ? `<button type="button" class="${toggleClass}" data-session-phrase-toggle="${escapeAttr(normalizePhrase(appState.gematriaInput))}">${toggleText}</button>`
    : `<button type="button" class="phrase-toggle-btn" disabled style="opacity: 0.5;">Select or create a session to add words</button>`;

  return `
    <section class="grid">
      <article class="panel span-12">
        <h2>⌘ Live Gematria Decoder</h2>
        <div class="section-desc">Decode words and phrases into numeric frequencies in real-time</div>
        <form class="stack" data-gematria-form>
          <div class="form-grid" style="grid-template-columns: 1fr auto;">
            <input name="word" data-gematria-input value="${escapeAttr(appState.gematriaInput)}" placeholder="Enter word or phrase..." autocapitalize="off" autocomplete="off" />
            <button class="primary" type="submit">Save to DB</button>
          </div>
        </form>
        <div class="chip-row compact-cipher-row" id="gematria-preview" style="margin-top: 12px;">
          ${renderGematriaCards(current)}
        </div>
        <div id="gematria-session-toggle-container" style="margin-top: 12px;">
          ${sessionButton}
        </div>
      </article>

      <article class="panel span-6">
        <h2>≈ Matches & Database Search</h2>
        <div class="section-desc">Find matching words based on active numeric values</div>
        <div class="chip-row mode-row">
          <button class="tab ${appState.gematriaMode === "strict" ? "active" : ""}" data-gematria-mode="strict" title="strict">=</button>
          <button class="tab ${appState.gematriaMode === "cross" ? "active" : ""}" data-gematria-mode="cross" title="cross">≠</button>
        </div>
        <div class="chip-row mode-row" style="margin-top:10px;">
          <button class="tab ${appState.gematriaMatchScope === "all" ? "active" : ""}" data-gematria-scope-btn="all">All Database</button>
          <button class="tab ${appState.gematriaMatchScope === "session" ? "active" : ""}" data-gematria-scope-btn="session">Active Session Only</button>
        </div>
        <div class="chip-row match-cloud" id="gematria-matches" style="margin-top:16px;">
          ${renderGematriaMatchGroups(current)}
        </div>
      </article>

      ${renderActiveSessionDetail()}

      <article class="panel span-6">
        <h2>Σ Sessions List</h2>
        <div class="section-desc">Select or create collections of phrases. Click a session to make it active.</div>
        <form class="form-grid" style="grid-template-columns: 1fr auto; margin-bottom: 14px;" data-session-form>
          <input name="name" data-session-draft value="${escapeAttr(appState.gematriaSessionDraft)}" placeholder="New session name..." />
          <button class="primary" type="submit">+</button>
        </form>
        <div class="stack" style="max-height: 280px; overflow-y: auto;">
          ${renderSessionLists()}
        </div>
      </article>

      <article class="panel span-6">
        <h2>⌬ Saved Phrases Archive</h2>
        <div class="section-desc">All words stored in your local database</div>
        <div class="chip-row" id="gematria-archive" style="max-height: 280px; overflow-y: auto; align-content: flex-start;">
          ${renderGematriaArchive()}
        </div>
      </article>
    </section>
  `;
}

function renderCycles() {
  const result = computeTemporalComparison(appState.cycleForm.baseDate, appState.cycleForm.targetDate);
  const baseSaveState = getDateSaveState("base");
  const targetSaveState = getDateSaveState("target");
  return `
    <section class="grid">
      ${renderActiveStrip("⟳ Active Cycle", result ? result.numbers : [])}
      <article class="panel span-8">
        <h2>⟳ Temporal Cycle Comparison</h2>
        <div class="section-desc">Compare date ranges and calculate days, years, and anniversaries</div>
        <form class="stack" data-cycle-form>
          <div class="form-grid two">
            <div class="slot-card">
              <label>Base Date Label<input name="baseLabel" data-cycle-field="baseLabel" value="${escapeAttr(appState.cycleForm.baseLabel)}" placeholder="e.g. birth, today" /></label>
              <div class="slot-input-row">
                <input type="date" name="baseDate" data-cycle-field="baseDate" value="${escapeAttr(appState.cycleForm.baseDate)}" required />
                <button type="button" class="${baseSaveState.saved ? "active" : ""}" data-date-toggle="base" title="Toggle Save">${baseSaveState.saved ? "−" : "+"}</button>
              </div>
              <select data-date-select="base">${renderSavedDateOptions(appState.cycleForm.baseSavedId)}</select>
            </div>
            <div class="slot-card">
              <label>Target Date Label<input name="targetLabel" data-cycle-field="targetLabel" value="${escapeAttr(appState.cycleForm.targetLabel)}" placeholder="e.g. event, target" /></label>
              <div class="slot-input-row">
                <input type="date" name="targetDate" data-cycle-field="targetDate" value="${escapeAttr(appState.cycleForm.targetDate)}" required />
                <button type="button" class="${targetSaveState.saved ? "active" : ""}" data-date-toggle="target" title="Toggle Save">${targetSaveState.saved ? "−" : "+"}</button>
              </div>
              <select data-date-select="target">${renderSavedDateOptions(appState.cycleForm.targetSavedId)}</select>
            </div>
          </div>
        </form>
        ${result ? `
          <div class="stats-grid" style="margin-top:16px;">
            <div class="stat-card"><span>Total Days Difference</span><strong>${activeNumberChip(result.span.totalDays)} days</strong></div>
            <div class="stat-card"><span>Years + Days (Y+D)</span><strong>${renderTemporalSpan(result.span)}</strong></div>
          </div>
        ` : `<p>Enter valid dates above...</p>`}
        ${result ? `
          <div class="mini-grid" style="margin-top:16px;">
            <article class="mini-card">
              <div class="subline">◴ Base Anniversary: ${escapeHtml(appState.cycleForm.baseLabel)}</div>
              <div style="margin-top: 8px;">
                <p style="margin: 2px 0;">Previous: <strong>${result.baseAnniversary.previous.date}</strong></p>
                <p style="margin: 2px 0; font-size: 0.9rem; color: var(--muted);">Days since: ${activeNumberChip(result.baseAnniversary.previous.daysSince)}</p>
              </div>
              <div style="margin-top: 12px; border-top: 1px solid rgba(159, 255, 208, 0.08); padding-top: 8px;">
                <p style="margin: 2px 0;">Next: <strong>${result.baseAnniversary.next.date}</strong></p>
                <p style="margin: 2px 0; font-size: 0.9rem; color: var(--muted);">Days until: ${activeNumberChip(result.baseAnniversary.next.daysUntil)}</p>
              </div>
            </article>
            <article class="mini-card">
              <div class="subline">◷ Target Anniversary: ${escapeHtml(appState.cycleForm.targetLabel)}</div>
              <div style="margin-top: 8px;">
                <p style="margin: 2px 0;">Previous: <strong>${result.targetAnniversary.previous.date}</strong></p>
                <p style="margin: 2px 0; font-size: 0.9rem; color: var(--muted);">Days since: ${activeNumberChip(result.targetAnniversary.previous.daysSince)}</p>
              </div>
              <div style="margin-top: 12px; border-top: 1px solid rgba(159, 255, 208, 0.08); padding-top: 8px;">
                <p style="margin: 2px 0;">Next: <strong>${result.targetAnniversary.next.date}</strong></p>
                <p style="margin: 2px 0; font-size: 0.9rem; color: var(--muted);">Days until: ${activeNumberChip(result.targetAnniversary.next.daysUntil)}</p>
              </div>
            </article>
          </div>
        ` : ""}
      </article>
      <article class="panel span-4">
        <h2>⌬ Saved Dates Database</h2>
        <div class="section-desc">Apply saved dates to form slots</div>
        <div class="history-grid">
          ${renderSavedDates()}
        </div>
      </article>
      <article class="panel span-12" style="margin-top: 18px;">
        <h2>⌬ Saved Date Differences & Cross-References</h2>
        <div class="section-desc">Pairwise differences between all saved dates, matched automatically against active frequencies</div>
        ${renderTemporalMatrix()}
      </article>
    </section>
  `;
}

function renderAtlas() {
  const result = computeLocationComparison(appState.locationForm);
  const originSaveState = getLocationSaveState("origin");
  const destinationSaveState = getLocationSaveState("destination");
  return `
    <section class="grid">
      ${renderAtlasActiveStrip(result)}
      <article class="panel span-8">
        <h2>⌖ Location Distance Calculator</h2>
        <div class="section-desc">Calculate distance metrics between origin and destination coordinates</div>
        <form class="stack" data-location-form>
          <div class="form-grid two">
            <div class="slot-card">
              <label>Origin Label<input name="originLabel" data-location-field="originLabel" value="${escapeAttr(appState.locationForm.originLabel)}" placeholder="origin" /></label>
              <div class="slot-inline">
                <label>φ Latitude<input name="originLat" data-location-field="originLat" value="${escapeAttr(appState.locationForm.originLat)}" required /></label>
                <label>λ Longitude<input name="originLon" data-location-field="originLon" value="${escapeAttr(appState.locationForm.originLon)}" required /></label>
              </div>
              <div class="slot-input-row">
                <input name="originName" data-location-field="originName" value="${escapeAttr(appState.locationForm.originName)}" placeholder="City, State / Country..." required />
                <button type="button" class="${originSaveState.saved ? "active" : ""}" data-location-toggle="origin" title="Toggle Save">${originSaveState.saved ? "−" : "+"}</button>
              </div>
              <select data-location-select="origin">${renderSavedLocationOptions(appState.locationForm.originSavedId)}</select>
              <button type="button" data-geocode-target="origin" style="margin-top:4px;">Geocode Name → φ λ</button>
            </div>
            <div class="slot-card">
              <label>Destination Label<input name="destinationLabel" data-location-field="destinationLabel" value="${escapeAttr(appState.locationForm.destinationLabel)}" placeholder="destination" /></label>
              <div class="slot-inline">
                <label>φ Latitude<input name="destinationLat" data-location-field="destinationLat" value="${escapeAttr(appState.locationForm.destinationLat)}" required /></label>
                <label>λ Longitude<input name="destinationLon" data-location-field="destinationLon" value="${escapeAttr(appState.locationForm.destinationLon)}" required /></label>
              </div>
              <div class="slot-input-row">
                <input name="destinationName" data-location-field="destinationName" value="${escapeAttr(appState.locationForm.destinationName)}" placeholder="City, State / Country..." required />
                <button type="button" class="${destinationSaveState.saved ? "active" : ""}" data-location-toggle="destination" title="Toggle Save">${destinationSaveState.saved ? "−" : "+"}</button>
              </div>
              <select data-location-select="destination">${renderSavedLocationOptions(appState.locationForm.destinationSavedId)}</select>
              <button type="button" data-geocode-target="destination" style="margin-top:4px;">Geocode Name → φ λ</button>
            </div>
          </div>
        </form>
        <div class="subline status">${escapeHtml(appState.locationLookupStatus || " ")}</div>
      </article>
      <article class="panel span-4">
        <h2>⌬ Saved Locations Database</h2>
        <div class="section-desc">Apply saved locations to form slots</div>
        <div class="history-grid">
          ${renderSavedLocations()}
        </div>
      </article>
      <article class="panel span-12" style="margin-top: 18px;">
        <h2>⌬ Global Distance Matrix & Cross-References</h2>
        <div class="section-desc">Pairwise differences and distances between all saved locations, matched automatically against active frequencies</div>
        ${renderGlobalDistanceMatrix()}
      </article>
    </section>
  `;
}

function renderNexus() {
  const targetNumber = getNexusTargetNumber();
  const trails = collectNexusTrails(targetNumber);
  const clusters = collectNexusClusters();
  return `
    <section class="grid">
      ${renderActiveStrip("⊚ Frequencies", clusters.map((item) => item.number))}
      <article class="panel span-12">
        <h2>⊚ Number Search</h2>
        <div class="section-desc">Search for a number to find all its associations, coordinates, and occurrences in the database</div>
        <label>Search Number<input data-nexus-input value="${escapeAttr(appState.nexusQuery)}" placeholder="${appState.activeNumber ?? "number"}" /></label>
        <div class="stats-grid" style="margin-top:12px;">
          <div class="stat-card"><span>Target Number</span><strong># ${targetNumber ?? "∅"}</strong></div>
          <div class="stat-card"><span>Trails Found</span><strong>◎ ${trails.length}</strong></div>
          <div class="stat-card"><span>Recurring Clusters</span><strong>⌬ ${clusters.length}</strong></div>
        </div>
      </article>
      <article class="panel span-8">
        <h2>↯ Trails: Occurrences of ${targetNumber || "Active Number"}</h2>
        <div class="section-desc">Occurrences of the number ${targetNumber || "∅"} in journal entries, date differences, location distances, and planet positions</div>
        <div class="history-grid nexus-grid">
          ${renderNexusTrails(trails)}
        </div>
      </article>
      <article class="panel span-4">
        <h2>⌬ Global Recurrence Clusters</h2>
        <div class="section-desc">Recurring numbers that appear multiple times across different records in the app, sorted by frequency</div>
        <div class="history-grid nexus-grid">
          ${renderNexusClusters(clusters)}
        </div>
      </article>
    </section>
  `;
}

function renderEntryRow(entry) {
  const expanded = entry.id === appState.selectedJournalId;
  const excerpt = entry.note.length > 88 ? `${entry.note.slice(0, 88)}…` : entry.note;
  return `
    <article class="entry-row ${entry.id === appState.selectedJournalId ? "active" : ""}" data-entry-id="${entry.id}">
      <div class="entry-bar">
        <div class="entry-bar-main">
          <div class="entry-meta">${formatDateTime(entry.timestamp)}</div>
          <div class="entry-snippet">${escapeHtml(excerpt)}</div>
        </div>
        <div class="entry-pills">
          <span class="tag entry-astro-pill">${PLANET_SYMBOLS.sun} ${activeNumberChip(entry.snapshot.sun)} ${zodiacBand(entry.snapshot.sun)}</span>
          <span class="tag entry-astro-pill">${PLANET_SYMBOLS.moon} ${activeNumberChip(entry.snapshot.moon)} ${zodiacBand(entry.snapshot.moon)}</span>
        </div>
      </div>
      ${expanded ? renderEntryDetail(entry) : ""}
    </article>
  `;
}

function renderEntryDetail(entry) {
  return `
    <div class="entry-detail stack">
      <div class="entry-detail-copy">
        <div class="subline">${escapeHtml(entry.title)}</div>
        <p>${escapeHtml(entry.note)}</p>
      </div>
      <div class="chip-row">
        ${PLANET_ORDER.map((planet) => `<span class="tag entry-astro-pill">${PLANET_SYMBOLS[planet]} ${activeNumberChip(entry.snapshot[planet])} ${zodiacBand(entry.snapshot[planet])}</span>`).join("")}
        <span class="tag entry-astro-pill">◌ ${activeNumberChip(Math.round(entry.snapshot.moonDistanceKm))}</span>
      </div>
    </div>
  `;
}

function renderAstroMatrix(snapshot) {
  const headers = PLANET_ORDER.map((planet) => `<th>${PLANET_SYMBOLS[planet]}</th>`).join("");
  const rows = PLANET_ORDER.map((rowPlanet) => `
    <tr>
      <th>${PLANET_SYMBOLS[rowPlanet]}</th>
      ${PLANET_ORDER.map((columnPlanet) => renderAstroCell(snapshot, rowPlanet, columnPlanet)).join("")}
    </tr>
  `).join("");
  return `
    <div class="astro-matrix-wrap">
      <table class="astro-matrix">
        <thead>
          <tr>
            <th>◎</th>
            ${headers}
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function renderAstroCell(snapshot, rowPlanet, columnPlanet) {
  if (rowPlanet === columnPlanet) {
    const longitude = snapshot[rowPlanet];
    return `
      <td class="astro-cell astro-cell-diag">
        <div class="astro-cell-stack">
          <span class="planet-glyph">${PLANET_SYMBOLS[rowPlanet]}</span>
          <span>${activeNumberChip(longitude)}</span>
          <span class="astro-sign">${zodiacBand(longitude)}</span>
        </div>
      </td>
    `;
  }

  const separation = round2(angularSeparation(snapshot[rowPlanet], snapshot[columnPlanet]));
  const symbol = aspectHint(separation).split(" ")[0];
  return `
    <td class="astro-cell">
      <div class="astro-cell-stack">
        <span class="astro-aspect">${symbol}</span>
        <span>${activeNumberChip(separation)}</span>
      </div>
    </td>
  `;
}

function renderGematriaCards(current) {
  if (current.__numericQuery !== undefined) {
    return `<span class="tag compact-cipher-tag"># ${activeNumberChip(current.__numericQuery)}</span>`;
  }
  return GEMATRIA_CIPHERS
    .map((cipher) => `<span class="tag compact-cipher-tag">${renderCipherSymbol(cipher)} ${activeNumberChip(current[cipher] ?? 0)}</span>`)
    .join("");
}

function renderGematriaLive() {
  const current = getGematriaCurrent();
  const preview = document.getElementById("gematria-preview");
  const matches = document.getElementById("gematria-matches");
  const archive = document.getElementById("gematria-archive");
  const toggleContainer = document.getElementById("gematria-session-toggle-container");
  
  if (preview) preview.innerHTML = renderGematriaCards(current);
  if (matches) matches.innerHTML = renderGematriaMatchGroups(current);
  if (archive) archive.innerHTML = renderGematriaArchive();
  
  if (toggleContainer) {
    const session = getSelectedSession();
    const normalizedInput = normalizePhrase(appState.gematriaInput);
    const inSession = session ? session.words.includes(normalizedInput) : false;
    const toggleText = inSession ? "− Remove Current Word from Active Session" : "+ Add Current Word to Active Session";
    const toggleClass = inSession ? "phrase-toggle-btn in-session" : "phrase-toggle-btn not-in-session";
    toggleContainer.innerHTML = session 
      ? `<button type="button" class="${toggleClass}" data-session-phrase-toggle="${escapeAttr(normalizedInput)}">${toggleText}</button>`
      : `<button type="button" class="phrase-toggle-btn" disabled style="opacity: 0.5;">Select or create a session to add words</button>`;
  }
}

function renderGematriaMatchGroups(current) {
  const context = getGematriaMatchContext(current);
  if (!context.matches.length) return `<span class="tag ghost">∅</span>`;
  return context.matches
    .map(
      (match) => `
        <button class="tag ${match.strict ? "match-strict" : "match-cross"} ${normalizePhrase(match.word) === normalizePhrase(appState.gematriaInput) ? "active" : ""}" data-gem-word="${escapeAttr(match.word)}">
          ${escapeHtml(match.word)} ${renderCipherSymbol(match.cipher)} ${activeNumberChip(match.value)}
        </button>
      `
    )
    .join("");
}

function renderGematriaArchive() {
  return domainState.gematriaDb
    .slice()
    .sort()
    .map((word) => `<button class="tag ${normalizePhrase(word) === normalizePhrase(appState.gematriaInput) ? "active" : ""}" data-gem-word="${escapeAttr(word)}">${escapeHtml(word)}</button>`)
    .join("");
}

function renderSessionOptions() {
  return [`<option value="">∅</option>`, ...domainState.gematriaSessions
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((session) => `<option value="${session.id}" ${session.id === appState.gematriaSessionId ? "selected" : ""}>${escapeHtml(session.name)}</option>`)]
    .join("");
}

function renderSessionLists() {
  if (!domainState.gematriaSessions.length) return `<p class="subline">No sessions created yet</p>`;
  return domainState.gematriaSessions
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((session) => {
      const isActive = session.id === appState.gematriaSessionId;
      return `
        <div class="session-list-item ${isActive ? "active" : ""}">
          <button type="button" class="session-list-item-btn" data-session-select="${session.id}">
            ${isActive ? "◉" : "○"} ${escapeHtml(session.name)} (${session.words.length} phrases)
          </button>
          <div class="session-list-item-actions">
            <button type="button" style="border-color: var(--danger); color: var(--danger);" data-session-delete="${session.id}" title="Delete session">Delete</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function getGematriaCurrent() {
  const numericQuery = getGematriaNumericQuery();
  if (numericQuery !== null) return { __numericQuery: numericQuery };
  return calculateCiphers(appState.gematriaInput || "matrix code");
}

function getGematriaNumericQuery() {
  const value = appState.gematriaInput.trim();
  if (!/^-?\d+(\.\d+)?$/.test(value)) return null;
  return absRounded(value);
}

function renderEventTagOptions(current) {
  const tags = new Set(["all"]);
  domainState.journal.forEach((entry) => entry.tags.forEach((tag) => tags.add(tag)));
  return Array.from(tags)
    .map((tag) => `<option value="${escapeAttr(tag)}" ${tag === current ? "selected" : ""}>${tag === "all" ? "All event tags" : escapeHtml(tag)}</option>`)
    .join("");
}

function handleJournalCreate(formData) {
  const timestamp = new Date().toISOString();
  const entry = enrichJournalEntry({
    id: crypto.randomUUID(),
    timestamp,
    title: String(formData.get("title")),
    note: String(formData.get("note")),
  });
  domainState.journal = [entry, ...domainState.journal];
  saveStorage(STORAGE_KEYS.journal, domainState.journal.map(stripJournalEntry));
  appState.selectedJournalId = entry.id;
  appState.activeTab = "logbook";
  appState.journalDraft = { timestamp: new Date().toISOString(), title: "", note: "" };
  renderApp();
}

function handleAlarmCreate(formData) {
  const entry = {
    id: crypto.randomUUID(),
    label: String(formData.get("label")),
    subject: String(formData.get("subject")),
    trigger: String(formData.get("trigger")),
    orb: Number(formData.get("orb")),
    sound: String(formData.get("sound") || "default"),
    enabled: true,
  };
  domainState.alarms = [entry, ...domainState.alarms];
  saveStorage(STORAGE_KEYS.alarms, domainState.alarms);
  syncAndroidBackgroundState();
  renderApp();
}

function handleGematriaAdd(formData) {
  const phrase = normalizePhrase(String(formData.get("word") || ""));
  if (!phrase) return;
  if (/^-?\d+(\.\d+)?$/.test(phrase)) {
    appState.gematriaInput = phrase;
    renderGematriaLive();
    return;
  }
  if (!domainState.gematriaDb.includes(phrase)) {
    domainState.gematriaDb = [...domainState.gematriaDb, phrase];
    saveStorage(STORAGE_KEYS.gematria, domainState.gematriaDb);
  }
  appState.gematriaInput = phrase;
  renderGematriaLive();
}

function handleSessionCreate(formData) {
  const name = normalizePhrase(String(formData.get("name") || ""));
  if (!name) return;
  const session = { id: crypto.randomUUID(), name, words: [] };
  domainState.gematriaSessions = [...domainState.gematriaSessions, session];
  saveStorage(STORAGE_KEYS.gematriaSessions, domainState.gematriaSessions);
  appState.gematriaSessionId = session.id;
  appState.gematriaSessionDraft = "";
  appState.expandedSessions.add(session.id);
  renderApp();
}

function getSelectedSession() {
  return domainState.gematriaSessions.find((session) => session.id === appState.gematriaSessionId) ?? null;
}

function toggleSessionExpanded(id) {
  if (appState.expandedSessions.has(id)) appState.expandedSessions.delete(id);
  else appState.expandedSessions.add(id);
}

function toggleSessionPhrase(word) {
  const phrase = normalizePhrase(word);
  const session = getSelectedSession();
  if (!session || !phrase || /^-?\d+(\.\d+)?$/.test(phrase)) return;
  
  const isRemoving = session.words.includes(phrase);
  if (!isRemoving && !domainState.gematriaDb.includes(phrase)) {
    domainState.gematriaDb = [...domainState.gematriaDb, phrase];
    saveStorage(STORAGE_KEYS.gematria, domainState.gematriaDb);
  }

  domainState.gematriaSessions = domainState.gematriaSessions.map((item) => {
    if (item.id !== session.id) return item;
    return item.words.includes(phrase)
      ? { ...item, words: item.words.filter((entry) => entry !== phrase) }
      : { ...item, words: [...item.words, phrase].sort() };
  });
  saveStorage(STORAGE_KEYS.gematriaSessions, domainState.gematriaSessions);
  renderApp();
}

function deleteSession(id) {
  domainState.gematriaSessions = domainState.gematriaSessions.filter((session) => session.id !== id);
  saveStorage(STORAGE_KEYS.gematriaSessions, domainState.gematriaSessions);
  if (appState.gematriaSessionId === id) appState.gematriaSessionId = "";
  appState.expandedSessions.delete(id);
  renderApp();
}

function getDateSaveState(slot) {
  const date = appState.cycleForm[`${slot}Date`];
  const match = domainState.dateDb.find((item) => item.date === date);
  return { saved: Boolean(match), match };
}

function toggleSavedDate(slot) {
  const date = appState.cycleForm[`${slot}Date`];
  if (!date) return;
  const existing = domainState.dateDb.find((item) => item.date === date);
  if (existing) {
    domainState.dateDb = domainState.dateDb.filter((item) => item.id !== existing.id);
    if (appState.cycleForm.baseSavedId === existing.id) appState.cycleForm.baseSavedId = "";
    if (appState.cycleForm.targetSavedId === existing.id) appState.cycleForm.targetSavedId = "";
  } else {
    domainState.dateDb = [
      ...domainState.dateDb,
      {
        id: crypto.randomUUID(),
        label: normalizePhrase(appState.cycleForm[`${slot}Label`]) || date,
        date,
      },
    ];
  }
  saveStorage(STORAGE_KEYS.dateDb, domainState.dateDb);
  syncCycleSavedSelection(`${slot}Date`);
  renderApp();
}

function applySavedDate(id, slot) {
  if (!id) {
    if (slot === "oracle") {
      appState.oracleDate = todayIso();
      renderApp();
      return;
    }
    appState.cycleForm[`${slot}SavedId`] = "";
    renderApp();
    return;
  }
  const entry = domainState.dateDb.find((item) => item.id === id);
  if (!entry) return;
  if (slot === "oracle") {
    appState.oracleDate = entry.date;
    renderApp();
    return;
  }
  appState.cycleForm[`${slot}Date`] = entry.date;
  appState.cycleForm[`${slot}Label`] = entry.label;
  appState.cycleForm[`${slot}SavedId`] = entry.id;
  renderApp();
}

function syncCycleSavedSelection(field) {
  const slot = field.startsWith("target") ? "target" : "base";
  const date = appState.cycleForm[`${slot}Date`];
  const label = appState.cycleForm[`${slot}Label`];
  const match = domainState.dateDb.find((item) => item.date === date);
  appState.cycleForm[`${slot}SavedId`] = match?.id ?? "";
  if (field.endsWith("Label") && match) {
    domainState.dateDb = domainState.dateDb.map((item) => (item.id === match.id ? { ...item, label: normalizePhrase(label) || item.label } : item));
    saveStorage(STORAGE_KEYS.dateDb, domainState.dateDb);
  }
}

function renderSavedDateOptions(selectedId) {
  return [`<option value="">∅</option>`, ...domainState.dateDb
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((item) => `<option value="${item.id}" ${item.id === selectedId ? "selected" : ""}>${escapeHtml(item.label)} :: ${item.date}</option>`)]
    .join("");
}

function renderSavedDates() {
  if (!domainState.dateDb.length) return `<p class="subline">No saved dates yet</p>`;
  return domainState.dateDb
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((item) => `
      <article class="mini-card">
        <div class="subline">${escapeHtml(item.label)}</div>
        <strong>${escapeHtml(item.date)}</strong>
        <div class="chip-row">
          <button data-date-apply="${item.id}" data-date-target="base">Base</button>
          <button data-date-apply="${item.id}" data-date-target="target">Target</button>
          <button data-date-apply="${item.id}" data-date-target="oracle">Oracle</button>
        </div>
      </article>
    `)
    .join("");
}

function computeTemporalComparison(baseDate, targetDate) {
  const span = safeDateDistance(baseDate, targetDate);
  const baseAnniversary = safeAnniversaryDistance(baseDate, targetDate);
  const targetAnniversary = safeAnniversaryDistance(targetDate, baseDate);
  if (!span || !baseAnniversary || !targetAnniversary) return null;
  const numbers = [
    span.totalDays,
    span.years,
    span.months,
    span.days,
    baseAnniversary.previous.daysSince,
    baseAnniversary.next.daysUntil,
    baseAnniversary.next.cycleNumber,
    targetAnniversary.previous.daysSince,
    targetAnniversary.next.daysUntil,
    targetAnniversary.next.cycleNumber,
  ];
  return { span, baseAnniversary, targetAnniversary, numbers };
}

function renderTemporalSpan(span) {
  const parts = [`${trimNumber(span.years)}Y`];
  if (span.months) parts.push(`${trimNumber(span.months)}M`);
  if (span.days || parts.length === 1) parts.push(`${trimNumber(span.days)}D`);
  return parts.join(" ");
}

function collectTemporalMatches(activeNumber) {
  const comparisons = [];
  for (let i = 0; i < domainState.dateDb.length; i += 1) {
    for (let j = i + 1; j < domainState.dateDb.length; j += 1) {
      const left = domainState.dateDb[i];
      const right = domainState.dateDb[j];
      const comparison = computeTemporalComparison(left.date, right.date);
      if (!comparison) continue;
      const metrics = [
        { key: "◷", value: comparison.span.totalDays },
        { key: "Y", value: comparison.span.years },
        { key: "M", value: comparison.span.months },
        { key: "D", value: comparison.span.days },
        { key: "◴-", value: comparison.baseAnniversary.previous.daysSince },
        { key: "◴+", value: comparison.baseAnniversary.next.daysUntil },
        { key: "◷-", value: comparison.targetAnniversary.previous.daysSince },
        { key: "◷+", value: comparison.targetAnniversary.next.daysUntil },
      ];
      metrics.forEach((metric) => {
        const rounded = Math.round(Number(metric.value));
        if (activeNumber !== null && String(rounded) !== String(activeNumber)) return;
        comparisons.push({
          left: `${left.label} :: ${left.date}`,
          right: `${right.label} :: ${right.date}`,
          metric: metric.key,
          value: metric.value,
        });
      });
    }
  }
  return comparisons;
}

function renderTemporalMatches(matches) {
  if (!matches.length) return `<p>∅</p>`;
  return matches
    .slice(0, 120)
    .map((item) => `
      <article class="mini-card">
        <div class="subline">${escapeHtml(item.left)}</div>
        <strong>${escapeHtml(item.right)}</strong>
        <p>${escapeHtml(item.metric)} ${activeNumberChip(item.value)}</p>
      </article>
    `)
    .join("");
}

function getLocationSaveState(slot) {
  const name = normalizePhrase(appState.locationForm[`${slot}Name`]);
  const lat = Number(appState.locationForm[`${slot}Lat`]);
  const lon = Number(appState.locationForm[`${slot}Lon`]);
  const match = domainState.locationDb.find((item) => normalizePhrase(item.name) === name && round2(item.lat) === round2(lat) && round2(item.lon) === round2(lon));
  return { saved: Boolean(match), match };
}

function toggleSavedLocation(slot) {
  const state = getLocationSaveState(slot);
  if (state.saved) {
    domainState.locationDb = domainState.locationDb.filter((item) => item.id !== state.match.id);
    if (appState.locationForm.originSavedId === state.match.id) appState.locationForm.originSavedId = "";
    if (appState.locationForm.destinationSavedId === state.match.id) appState.locationForm.destinationSavedId = "";
  } else {
    const lat = Number(appState.locationForm[`${slot}Lat`]);
    const lon = Number(appState.locationForm[`${slot}Lon`]);
    if (Number.isNaN(lat) || Number.isNaN(lon)) return;
    domainState.locationDb = [
      ...domainState.locationDb,
      {
        id: crypto.randomUUID(),
        label: normalizePhrase(appState.locationForm[`${slot}Label`]) || normalizePhrase(appState.locationForm[`${slot}Name`]) || slot,
        name: appState.locationForm[`${slot}Name`],
        lat: round2(lat),
        lon: round2(lon),
      },
    ];
  }
  saveStorage(STORAGE_KEYS.locationDb, domainState.locationDb);
  syncLocationSavedSelection(`${slot}Name`);
  renderApp();
}

function applySavedLocation(id, slot) {
  if (!id) {
    appState.locationForm[`${slot}SavedId`] = "";
    renderApp();
    return;
  }
  const entry = domainState.locationDb.find((item) => item.id === id);
  if (!entry) return;
  appState.locationForm[`${slot}Label`] = entry.label;
  appState.locationForm[`${slot}Name`] = entry.name;
  appState.locationForm[`${slot}Lat`] = String(entry.lat);
  appState.locationForm[`${slot}Lon`] = String(entry.lon);
  appState.locationForm[`${slot}SavedId`] = entry.id;
  renderApp();
}

function syncLocationSavedSelection(field) {
  const slot = field.startsWith("destination") ? "destination" : "origin";
  const state = getLocationSaveState(slot);
  appState.locationForm[`${slot}SavedId`] = state.match?.id ?? "";
  if (field.endsWith("Label") && state.match) {
    domainState.locationDb = domainState.locationDb.map((item) => (item.id === state.match.id ? { ...item, label: normalizePhrase(appState.locationForm[`${slot}Label`]) || item.label } : item));
    saveStorage(STORAGE_KEYS.locationDb, domainState.locationDb);
  }
}

function renderSavedLocationOptions(selectedId) {
  return [`<option value="">∅</option>`, ...domainState.locationDb
    .slice()
    .sort((a, b) => a.label.localeCompare(b.label))
    .map((item) => `<option value="${item.id}" ${item.id === selectedId ? "selected" : ""}>${escapeHtml(item.label)} :: ${escapeHtml(item.name)}</option>`)]
    .join("");
}

function renderSavedLocations() {
  if (!domainState.locationDb.length) return `<p class="subline">No saved locations yet</p>`;
  return domainState.locationDb
    .slice()
    .sort((a, b) => a.label.localeCompare(b.label))
    .map((item) => `
      <article class="mini-card">
        <div class="subline">${escapeHtml(item.label)}</div>
        <strong>${escapeHtml(item.name)}</strong>
        <p>${activeNumberChip(item.lat)} φ ${activeNumberChip(item.lon)} λ</p>
        <div class="chip-row">
          <button data-location-apply="${item.id}" data-location-target="origin">Origin</button>
          <button data-location-apply="${item.id}" data-location-target="destination">Dest</button>
        </div>
      </article>
    `)
    .join("");
}

function computeLocationComparison(form) {
  const result = safeLocationDistance(form);
  if (!result) return null;
  return {
    ...result,
    numbers: [
      result.arcDegrees,
      result.longitudeDegrees,
      result.latitudeDegrees,
      result.kilometers,
      result.miles,
      result.origin.lat,
      result.origin.lon,
      result.destination.lat,
      result.destination.lon,
    ],
  };
}

function collectLocationMatches(activeNumber) {
  const comparisons = [];
  for (let i = 0; i < domainState.locationDb.length; i += 1) {
    for (let j = i + 1; j < domainState.locationDb.length; j += 1) {
      const origin = domainState.locationDb[i];
      const destination = domainState.locationDb[j];
      const comparison = computeLocationComparison({
        originName: origin.name,
        originLat: origin.lat,
        originLon: origin.lon,
        destinationName: destination.name,
        destinationLat: destination.lat,
        destinationLon: destination.lon,
      });
      if (!comparison) continue;
      const metrics = [
        { key: "∠", value: comparison.arcDegrees },
        { key: "λ", value: comparison.longitudeDegrees },
        { key: "φ", value: comparison.latitudeDegrees },
        { key: "㎞", value: comparison.kilometers },
        { key: "mi", value: comparison.miles },
      ];
      metrics.forEach((metric) => {
        const rounded = Math.round(Number(metric.value));
        if (activeNumber !== null && String(rounded) !== String(activeNumber)) return;
        comparisons.push({
          left: `${origin.label} :: ${origin.name}`,
          right: `${destination.label} :: ${destination.name}`,
          metric: metric.key,
          value: metric.value,
        });
      });
    }
  }
  return comparisons;
}

function renderLocationMatches(matches) {
  if (!matches.length) return `<p>∅</p>`;
  return matches
    .slice(0, 120)
    .map((item) => `
      <article class="mini-card">
        <div class="subline">${escapeHtml(item.left)}</div>
        <strong>${escapeHtml(item.right)}</strong>
        <p>${escapeHtml(item.metric)} ${activeNumberChip(item.value)}</p>
      </article>
    `)
    .join("");
}

function collectNexusTrails(activeNumber) {
  if (activeNumber === null) return [];
  const hits = [];
  const active = String(activeNumber);
  const oracleSnapshot = finalizeSnapshot(getAstroSnapshot(`${appState.oracleDate || todayIso()}T12:00:00Z`));

  PLANET_ORDER.forEach((planet) => {
    pushNumberHit(hits, active, {
      domain: "◉",
      label: `${PLANET_SYMBOLS[planet]} ${zodiacBand(oracleSnapshot[planet])}`,
      value: oracleSnapshot[planet],
      detail: formatDate(appState.oracleDate ? parseIsoDate(appState.oracleDate) : parseIsoDate(todayIso())),
    });
  });
  pushNumberHit(hits, active, {
    domain: "◉",
    label: "◌",
    value: oracleSnapshot.moonDistanceKm,
    detail: "moon distance",
  });

  domainState.journal.forEach((entry) => {
    PLANET_ORDER.forEach((planet) => {
      pushNumberHit(hits, active, {
        domain: "✎",
        label: `${PLANET_SYMBOLS[planet]} ${zodiacBand(entry.snapshot[planet])}`,
        value: entry.snapshot[planet],
        detail: `${formatDate(entryDate(entry))} :: ${entry.note.slice(0, 44)}`,
      });
    });
    pushNumberHit(hits, active, {
      domain: "✎",
      label: "◌",
      value: entry.snapshot.moonDistanceKm,
      detail: `${formatDate(entryDate(entry))} :: ${entry.title}`,
    });
  });

  domainState.gematriaDb.forEach((word) => {
    const values = calculateCiphers(word);
    GEMATRIA_CIPHERS.forEach((cipher) => {
      pushNumberHit(hits, active, {
        domain: "⌘",
        label: `${renderCipherSymbol(cipher)} ${word}`,
        value: values[cipher],
        detail: word,
      });
    });
  });

  domainState.dateDb.forEach((left, index) => {
    pushNumberHit(hits, active, {
      domain: "⟳",
      label: left.label,
      value: dayOfYear(left.date),
      detail: `${left.date} doy`,
    });
    domainState.dateDb.slice(index + 1).forEach((right) => {
      const comparison = computeTemporalComparison(left.date, right.date);
      if (!comparison) return;
      [
        ["◷", comparison.span.totalDays],
        ["Y", comparison.span.years],
        ["M", comparison.span.months],
        ["D", comparison.span.days],
        ["◴-", comparison.baseAnniversary.previous.daysSince],
        ["◴+", comparison.baseAnniversary.next.daysUntil],
        ["◷-", comparison.targetAnniversary.previous.daysSince],
        ["◷+", comparison.targetAnniversary.next.daysUntil],
      ].forEach(([label, value]) => {
        pushNumberHit(hits, active, {
          domain: "⟳",
          label,
          value,
          detail: `${left.label} :: ${right.label}`,
        });
      });
    });
  });

  domainState.locationDb.forEach((place, index) => {
    pushNumberHit(hits, active, {
      domain: "⌖",
      label: `${place.label} φ`,
      value: place.lat,
      detail: place.name,
    });
    pushNumberHit(hits, active, {
      domain: "⌖",
      label: `${place.label} λ`,
      value: place.lon,
      detail: place.name,
    });
    domainState.locationDb.slice(index + 1).forEach((other) => {
      const comparison = computeLocationComparison({
        originName: place.name,
        originLat: place.lat,
        originLon: place.lon,
        destinationName: other.name,
        destinationLat: other.lat,
        destinationLon: other.lon,
      });
      if (!comparison) return;
      [
        ["∠", comparison.arcDegrees],
        ["λ", comparison.longitudeDegrees],
        ["φ", comparison.latitudeDegrees],
        ["㎞", comparison.kilometers],
        ["mi", comparison.miles],
      ].forEach(([label, value]) => {
        pushNumberHit(hits, active, {
          domain: "⌖",
          label,
          value,
          detail: `${place.label} :: ${other.label}`,
        });
      });
    });
  });

  domainState.alarms.forEach((alarm) => {
    pushNumberHit(hits, active, {
      domain: "⌁",
      label: `${PLANET_SYMBOLS[alarm.subject] ?? "◎"} ${renderTriggerSymbol(alarm.trigger)}`,
      value: alarm.orb,
      detail: alarm.label,
    });
  });

  return hits;
}

function pushNumberHit(hits, active, item) {
  if (!Number.isFinite(Number(item.value))) return;
  if (String(absRounded(item.value)) !== active) return;
  hits.push({ ...item, rounded: absRounded(item.value) });
}

function getNexusTargetNumber() {
  const query = appState.nexusQuery.trim();
  if (/^-?\d+(\.\d+)?$/.test(query)) return String(absRounded(query));
  return appState.activeNumber;
}

function renderNexusTrails(trails) {
  if (!trails.length) return `<p>∅</p>`;
  return trails
    .map((item) => `
      <article class="mini-card nexus-card">
        <div class="subline">${escapeHtml(item.domain)} :: ${escapeHtml(item.label)}</div>
        <strong>${activeNumberChip(item.value)}</strong>
        <p>${escapeHtml(item.detail)}</p>
      </article>
    `)
    .join("");
}

function collectNexusClusters() {
  const registry = new Map();
  const add = (domain, value, detail) => {
    const rounded = Math.round(Number(value));
    if (!Number.isFinite(rounded)) return;
    const current = registry.get(rounded) ?? { number: rounded, count: 0, domains: new Set(), samples: [] };
    current.count += 1;
    current.domains.add(domain);
    if (current.samples.length < 3) current.samples.push(detail);
    registry.set(rounded, current);
  };

  const oracleSnapshot = finalizeSnapshot(getAstroSnapshot(`${appState.oracleDate || todayIso()}T12:00:00Z`));
  PLANET_ORDER.forEach((planet) => add("◉", oracleSnapshot[planet], `${PLANET_SYMBOLS[planet]} ${zodiacBand(oracleSnapshot[planet])}`));
  add("◉", oracleSnapshot.moonDistanceKm, "moon distance");

  domainState.journal.forEach((entry) => {
    PLANET_ORDER.forEach((planet) => add("✎", entry.snapshot[planet], `${PLANET_SYMBOLS[planet]} ${formatDate(entryDate(entry))}`));
    add("✎", entry.snapshot.moonDistanceKm, entry.title);
  });

  domainState.gematriaDb.forEach((word) => {
    const values = calculateCiphers(word);
    GEMATRIA_CIPHERS.forEach((cipher) => add("⌘", values[cipher], `${renderCipherSymbol(cipher)} ${word}`));
  });

  domainState.dateDb.forEach((left, index) => {
    add("⟳", dayOfYear(left.date), `${left.label} doy`);
    domainState.dateDb.slice(index + 1).forEach((right) => {
      const comparison = computeTemporalComparison(left.date, right.date);
      if (!comparison) return;
      [comparison.span.totalDays, comparison.span.years, comparison.span.months, comparison.span.days, comparison.baseAnniversary.previous.daysSince, comparison.baseAnniversary.next.daysUntil, comparison.targetAnniversary.previous.daysSince, comparison.targetAnniversary.next.daysUntil]
        .forEach((value) => add("⟳", value, `${left.label} :: ${right.label}`));
    });
  });

  domainState.locationDb.forEach((place, index) => {
    add("⌖", place.lat, `${place.label} φ`);
    add("⌖", place.lon, `${place.label} λ`);
    domainState.locationDb.slice(index + 1).forEach((other) => {
      const comparison = computeLocationComparison({
        originName: place.name,
        originLat: place.lat,
        originLon: place.lon,
        destinationName: other.name,
        destinationLat: other.lat,
        destinationLon: other.lon,
      });
      if (!comparison) return;
      [comparison.arcDegrees, comparison.longitudeDegrees, comparison.latitudeDegrees, comparison.kilometers, comparison.miles]
        .forEach((value) => add("⌖", value, `${place.label} :: ${other.label}`));
    });
  });

  domainState.alarms.forEach((alarm) => add("⌁", alarm.orb, alarm.label));

  return Array.from(registry.values())
    .filter((item) => item.count > 1)
    .sort((a, b) => {
      if (b.domains.size !== a.domains.size) return b.domains.size - a.domains.size;
      if (b.count !== a.count) return b.count - a.count;
      return a.number - b.number;
    })
    .slice(0, 36)
    .map((item) => ({
      ...item,
      domains: Array.from(item.domains),
    }));
}

function renderNexusClusters(clusters) {
  if (!clusters.length) return `<p>∅</p>`;
  return clusters
    .map((item) => `
      <article class="mini-card nexus-card ${String(item.number) === appState.activeNumber ? "active" : ""}">
        <div class="subline">${escapeHtml(item.domains.join(" "))}</div>
        <strong>${activeNumberChip(item.number)}</strong>
        <p>${item.count} :: ${item.samples.map((sample) => escapeHtml(sample)).join(" / ")}</p>
      </article>
    `)
    .join("");
}

async function resolveLocation(target) {
  const nameField = target === "origin" ? "originName" : "destinationName";
  const latField = target === "origin" ? "originLat" : "destinationLat";
  const lonField = target === "origin" ? "originLon" : "destinationLon";
  const query = normalizePhrase(appState.locationForm[nameField]);
  if (!query) return;

  appState.locationLookupStatus = "…";
  renderApp();

  try {
    const cached = domainState.geocodeCache[query];
    const result = cached ?? (await geocodeLocation(query));
    domainState.geocodeCache[query] = result;
    saveStorage(STORAGE_KEYS.geocodeCache, domainState.geocodeCache);
    appState.locationForm[latField] = String(result.lat);
    appState.locationForm[lonField] = String(result.lon);
    syncLocationSavedSelection(nameField);
    appState.locationLookupStatus = `${target === "origin" ? "◎" : "◉"} ${trimNumber(result.lat)} ${trimNumber(result.lon)}`;
  } catch {
    appState.locationLookupStatus = "∅";
  }

  renderApp();
}

async function geocodeLocation(query) {
  const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("geocode_failed");
  const results = await response.json();
  if (!Array.isArray(results) || !results[0]) throw new Error("geocode_empty");
  return {
    lat: round2(Number(results[0].lat)),
    lon: round2(Number(results[0].lon)),
  };
}

function syncAndroidBackgroundState() {
  if (!NATIVE_NOTIFICATIONS) return;
  try {
    const snapshot = finalizeSnapshot(getAstroSnapshot(new Date().toISOString()));
    NATIVE_NOTIFICATIONS.syncAlarms(JSON.stringify(domainState.alarms));
    NATIVE_NOTIFICATIONS.syncSnapshot(JSON.stringify({
      timestamp: new Date().toISOString(),
      bodies: Object.fromEntries(PLANET_ORDER.map((planet) => [planet, snapshot[planet]])),
    }));
  } catch {
    // no-op in browser
  }
}

function handleExport(kind) {
  switch (kind) {
    case "journal-json":
      downloadText(`journal-${appState.journalExportFrom || todayIso()}.json`, exportJournalJson(), "application/json");
      return;
    case "journal-md":
      downloadText(`journal-${appState.journalExportFrom || todayIso()}.md`, exportJournalMarkdown(), "text/markdown");
      return;
    case "gematria-json":
      downloadText("gematria-db.json", JSON.stringify({
        words: domainState.gematriaDb,
        sessions: domainState.gematriaSessions,
      }, null, 2), "application/json");
      return;
    case "gematria-txt":
      downloadText("gematria-db.txt", domainState.gematriaDb.join("\n"), "text/plain");
      return;
    default:
  }
}

function exportJournalEntries() {
  const fromDate = appState.journalExportFrom ? parseIsoDate(appState.journalExportFrom) : null;
  return domainState.journal
    .filter((entry) => !fromDate || entryDate(entry) >= fromDate)
    .slice()
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

function exportJournalJson() {
  return JSON.stringify(exportJournalEntries().map((entry) => ({
    timestamp: entry.timestamp,
    title: entry.title,
    note: entry.note,
    tags: entry.tags,
    snapshot: {
      moonDistanceKm: entry.snapshot.moonDistanceKm,
      bodies: Object.fromEntries(PLANET_ORDER.map((planet) => [planet, entry.snapshot[planet]])),
    },
  })), null, 2);
}

function exportJournalMarkdown() {
  return exportJournalEntries()
    .map((entry) => {
      const bodyPills = PLANET_ORDER.map((planet) => `${PLANET_SYMBOLS[planet]} ${trimNumber(entry.snapshot[planet])} ${zodiacBand(entry.snapshot[planet])}`).join(" | ");
      return `## ${entry.title}\n\n- ${formatDateTime(entry.timestamp)}\n- ${PLANET_SYMBOLS.sun} ${trimNumber(entry.snapshot.sun)} ${zodiacBand(entry.snapshot.sun)}\n- ${PLANET_SYMBOLS.moon} ${trimNumber(entry.snapshot.moon)} ${zodiacBand(entry.snapshot.moon)}\n- ◌ ${trimNumber(entry.snapshot.moonDistanceKm)} km\n- ${bodyPills}\n\n${entry.note}\n`;
    })
    .join("\n");
}

function downloadText(filename, text, type) {
  if (NATIVE_NOTIFICATIONS?.exportFile) {
    try {
      NATIVE_NOTIFICATIONS.exportFile(filename, type, text);
      return;
    } catch {
      // fall through to browser path
    }
  }
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  document.body.appendChild(link);
  link.href = url;
  link.download = filename;
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function consumeAndroidLaunchPayload() {
  if (!NATIVE_NOTIFICATIONS?.consumeLaunchPayload) return;
  try {
    const raw = NATIVE_NOTIFICATIONS.consumeLaunchPayload();
    if (raw) applyAndroidLaunchPayload(raw);
  } catch {
    // no-op in browser
  }
}

function applyAndroidLaunchPayload(rawPayload) {
  try {
    const payload = typeof rawPayload === "string" ? JSON.parse(rawPayload) : rawPayload;
    if (!payload || payload.type !== "journal") return;
    appState.activeTab = "logbook";
    appState.journalDraft = {
      timestamp: payload.timestamp || new Date().toISOString(),
      title: payload.title || "",
      note: payload.note || "",
    };
  } catch {
    // no-op
  }
}

function finalizeSnapshot(snapshot) {
  const next = { ...snapshot };
  next.angular = buildAngularSeparations(next);
  next.tags = inferTags(next);
  return next;
}

function buildAngularSeparations(snapshot) {
  const focusPairs = [["moon", "sun"], ["moon", "mercury"], ["moon", "venus"], ["moon", "mars"], ["moon", "jupiter"], ["moon", "saturn"]];
  return focusPairs.map(([a, b]) => {
    const separation = angularSeparation(snapshot[a], snapshot[b]);
    return {
      a,
      b,
      separation: round2(separation),
      aspectHint: aspectHint(separation),
    };
  });
}

function inferTags(snapshot) {
  const tags = [];
  if (snapshot.moon >= 180 && snapshot.moon <= 210) tags.push("moon_libra_corridor");
  if (snapshot.angular.find((item) => item.a === "moon" && item.b === "jupiter" && item.separation <= 3)) tags.push("moon_conjunct_jupiter");
  if (snapshot.angular.find((item) => item.a === "moon" && item.b === "mars" && item.separation <= 3)) tags.push("moon_conjunct_mars");
  if (snapshot.angular.find((item) => item.a === "moon" && item.b === "sun" && item.separation <= 8)) tags.push("sun_moon_alignment");
  return tags;
}

function enrichJournalEntry(entry) {
  const snapshot = finalizeSnapshot(getAstroSnapshot(entry.timestamp));
  return {
    ...entry,
    snapshot,
    tags: snapshot.tags,
  };
}

function stripJournalEntry(entry) {
  const { snapshot, tags, ...rest } = entry;
  return rest;
}

function filterJournal(entries, filters) {
  const keyword = filters.keyword.trim().toLowerCase();
  let next = entries.filter((entry) => {
    const keywordMatch =
      !keyword ||
      entry.title.toLowerCase().includes(keyword) ||
      entry.note.toLowerCase().includes(keyword) ||
      entry.tags.some((tag) => tag.toLowerCase().includes(keyword)) ||
      journalAstroSearchText(entry).includes(keyword);
    const activeMatch =
      appState.activeNumber === null ||
      collectFocusNumbers(entry.snapshot).some((value) => String(absRounded(value)) === appState.activeNumber) ||
      entry.title.includes(appState.activeNumber) ||
      entry.note.includes(appState.activeNumber);
    return keywordMatch && activeMatch;
  });

  next.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  return next;
}

function journalAstroSearchText(entry) {
  const parts = PLANET_ORDER.flatMap((planet) => {
    const sign = zodiacBand(entry.snapshot[planet]);
    return [
      PLANET_SYMBOLS[planet],
      planet,
      sign,
      zodiacName(sign),
      `${planet} ${zodiacName(sign)}`,
      `${PLANET_SYMBOLS[planet]} ${sign}`,
      `${planet} in ${zodiacName(sign)}`,
    ];
  });
  parts.push(formatDate(entryDate(entry)));
  parts.push(weekdayName(entryDate(entry)));
  return parts.join(" ").toLowerCase();
}

function calculateCiphers(text) {
  const letters = cleanLetters(text);
  if (!letters) return {};
  const chars = [...letters].map((char) => char.charCodeAt(0) - 97);
  return {
    ordinal: chars.reduce((sum, index) => sum + index + 1, 0),
    reverse_ordinal: chars.reduce((sum, index) => sum + (26 - index), 0),
    reduction: chars.reduce((sum, index) => sum + (index % 9) + 1, 0),
    reverse_reduction: chars.reduce((sum, index) => sum + ((25 - index) % 9) + 1, 0),
    primes: chars.reduce((sum, index) => sum + PRIMES[index], 0),
    reverse_primes: chars.reduce((sum, index) => sum + PRIMES[25 - index], 0),
    septenary: chars.reduce((sum, index) => sum + SEPTENARY[index], 0),
    extended: chars.reduce((sum, index) => sum + EXTENDED[index], 0),
    reverse_extended: chars.reduce((sum, index) => sum + EXTENDED[25 - index], 0),
  };
}

function findGematriaMatches(words, value, enabledCiphers, excludePhrase = "") {
  const excluded = normalizePhrase(excludePhrase);
  return words.flatMap((word) => {
    if (normalizePhrase(word) === excluded) return [];
    const ciphers = calculateCiphers(word);
    return enabledCiphers
      .filter((cipher) => ciphers[cipher] === value)
      .map((cipher) => ({ word, cipher, value }));
  });
}

function getGematriaMatchContext(current) {
  const seen = new Set();
  const pool = getGematriaMatchPool();
  const numericQuery = getGematriaNumericQuery();
  if (numericQuery !== null) {
    const matches = findGematriaMatches(pool, numericQuery, GEMATRIA_CIPHERS)
      .filter((match) => {
        const key = `${match.word}::${match.cipher}::${match.value}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((match) => ({ ...match, sourceCipher: null, strict: false }));
    return { matches };
  }
  const activeValue = appState.activeNumber === null ? null : Number(appState.activeNumber);
  const sourcePairs = activeValue === null
    ? GEMATRIA_CIPHERS
        .filter((cipher) => Number.isFinite(current[cipher]))
        .map((cipher) => ({ cipher, value: current[cipher] }))
    : GEMATRIA_CIPHERS
        .filter((cipher) => current[cipher] === activeValue)
        .map((cipher) => ({ cipher, value: activeValue }));

  if (activeValue !== null && appState.gematriaMode === "strict" && sourcePairs.length === 0) {
    return { matches: [] };
  }

  const fallbackPairs = activeValue === null ? [] : [{ cipher: null, value: activeValue }];
  const pairs = sourcePairs.length ? sourcePairs : fallbackPairs;

  const matches = pairs.flatMap((pair) => {
    const targetCiphers =
      appState.gematriaMode === "strict" && pair.cipher
        ? [pair.cipher]
        : GEMATRIA_CIPHERS;

    return findGematriaMatches(pool, pair.value, targetCiphers, appState.gematriaInput)
      .map((match) => ({
        ...match,
        sourceCipher: pair.cipher,
        strict: pair.cipher ? match.cipher === pair.cipher : false,
      }))
      .filter((match) => {
        const key = `${match.word}::${match.cipher}::${match.value}::${match.sourceCipher ?? "any"}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  });

  return { matches };
}

function getGematriaMatchPool() {
  if (appState.gematriaMatchScope !== "session") {
    const allSessionWords = domainState.gematriaSessions.flatMap((s) => s.words);
    return [...new Set([...domainState.gematriaDb, ...allSessionWords])];
  }
  return getSelectedSession()?.words ?? [];
}

function renderCipherSymbol(cipher) {
  const map = {
    ordinal: "A1",
    reverse_ordinal: "Z1",
    reduction: "R9",
    reverse_reduction: "Я9",
    primes: "P#",
    reverse_primes: "ꟼ#",
    septenary: "S7",
    extended: "E↑",
    reverse_extended: "Ǝ↑",
  };
  return map[cipher] ?? cipher;
}

function renderTriggerSymbol(trigger) {
  const map = {
    conjunction: "☌",
    "degree-step": "1°",
    ingress: "⇢",
    opposition: "☍",
  };
  return map[trigger] ?? trigger;
}

function renderSoundSymbol(sound) {
  const map = {
    default: "◌",
    alarm: "⏰",
    ring: "☎",
    silent: "∅",
  };
  return map[sound] ?? "◌";
}

function sendTestNotification(alarm) {
  if (!NATIVE_NOTIFICATIONS) return;
  try {
    NATIVE_NOTIFICATIONS.requestPermission();
    NATIVE_NOTIFICATIONS.showNotification(
      alarm.label || "signal",
      `${PLANET_SYMBOLS[alarm.subject] ?? "◎"} ${renderTriggerSymbol(alarm.trigger)} ${alarm.orb}`,
      alarm.sound || "default"
    );
  } catch {
    // no-op in browser
  }
}

function safeDateDistance(baseDate, targetDate) {
  const start = parseIsoDate(baseDate);
  const end = parseIsoDate(targetDate);
  if (!start || !end) return null;
  const forward = start <= end ? [start, end] : [end, start];
  const [left, right] = forward;
  const totalDays = Math.round((right - left) / 86400000);
  let cursor = new Date(left);
  let years = 0;
  while (addYears(cursor, 1) <= right) {
    cursor = addYears(cursor, 1);
    years += 1;
  }
  let months = 0;
  while (addMonths(cursor, 1) <= right) {
    cursor = addMonths(cursor, 1);
    months += 1;
  }
  const days = Math.round((right - cursor) / 86400000);
  return { totalDays, years, months, days };
}

function safeAnniversaryDistance(baseDate, targetDate) {
  const base = parseIsoDate(baseDate);
  const target = parseIsoDate(targetDate);
  if (!base || !target) return null;
  const currentYearAnniversary = makeAnniversary(base, target.getUTCFullYear());
  let previous = currentYearAnniversary;
  let next = currentYearAnniversary;
  if (currentYearAnniversary < target) next = makeAnniversary(base, target.getUTCFullYear() + 1);
  if (currentYearAnniversary > target) previous = makeAnniversary(base, target.getUTCFullYear() - 1);
  if (currentYearAnniversary < target) previous = currentYearAnniversary;
  if (currentYearAnniversary > target) next = currentYearAnniversary;
  return {
    previous: {
      date: formatDate(previous),
      daysSince: Math.round((target - previous) / 86400000),
    },
    next: {
      date: formatDate(next),
      daysUntil: Math.round((next - target) / 86400000),
      cycleNumber: next.getUTCFullYear() - base.getUTCFullYear(),
    },
  };
}

function safeLocationDistance(form) {
  const originLat = Number(form.originLat);
  const originLon = Number(form.originLon);
  const destinationLat = Number(form.destinationLat);
  const destinationLon = Number(form.destinationLon);
  if ([originLat, originLon, destinationLat, destinationLon].some((value) => Number.isNaN(value))) return null;
  const arcDegrees = centralAngleDegrees(originLat, originLon, destinationLat, destinationLon);
  const kilometers = round2(arcDegrees * 111.195);
  const miles = round2(kilometers * 0.621371);
  return {
    origin: { name: form.originName, lat: round2(originLat), lon: round2(originLon) },
    destination: { name: form.destinationName, lat: round2(destinationLat), lon: round2(destinationLon) },
    arcDegrees: round2(arcDegrees),
    latitudeDegrees: round2(Math.abs(originLat - destinationLat)),
    longitudeDegrees: round2(Math.abs(originLon - destinationLon)),
    kilometers,
    miles,
  };
}

function centralAngleDegrees(lat1, lon1, lat2, lon2) {
  const p1 = toRad(lat1);
  const p2 = toRad(lat2);
  const dLon = toRad(lon2 - lon1);
  const value = Math.acos(
    Math.sin(p1) * Math.sin(p2) +
      Math.cos(p1) * Math.cos(p2) * Math.cos(dLon)
  );
  return toDeg(Number.isNaN(value) ? 0 : value);
}

function activeNumberChip(value) {
  const numeric = Number(value);
  const display = Number.isFinite(numeric) ? trimNumber(numeric) : String(value);
  const active = Number.isFinite(numeric) && String(absRounded(numeric)) === appState.activeNumber;
  return `<button class="number-chip ${active ? "active" : ""}" data-number="${Number.isFinite(numeric) ? absRounded(numeric) : escapeAttr(display)}">${display}</button>`;
}

function metricChip(label, value, suffix = "") {
  return `<span class="tag compact-cipher-tag">${label} ${activeNumberChip(value)}${suffix}</span>`;
}

function renderActiveStrip(label, values, id = "") {
  const chips = [...new Set(values.filter((value) => Number.isFinite(Number(value))).map((value) => round2(Number(value))))]
    .map((value) => activeNumberChip(value))
    .join("");
  return `
    <article class="panel span-12 active-strip" ${id ? `id="${id}"` : ""}>
      <div class="active-number-board">
        <span class="pill">${label}</span>
        <button class="pill active-pill" data-clear-active>ACTIVE :: ${appState.activeNumber ?? "∅"}</button>
        ${chips}
      </div>
    </article>
  `;
}

function renderOracleActiveStrip(snapshot) {
  const chips = PLANET_ORDER
    .map((planet) => `<span class="tag entry-astro-pill">${PLANET_SYMBOLS[planet]} ${zodiacBand(snapshot[planet])} ${activeNumberChip(snapshot[planet])}</span>`)
    .join("");
  return `
    <article class="panel span-12 active-strip">
      <div class="active-number-board">
        <span class="pill">◉</span>
        <button class="pill active-pill" data-clear-active>ACTIVE :: ${appState.activeNumber ?? "∅"}</button>
        ${chips}
      </div>
    </article>
  `;
}

function renderAtlasActiveStrip(result) {
  const chips = result
    ? [
        metricChip("∠", result.arcDegrees),
        metricChip("∠λ", result.longitudeDegrees),
        metricChip("∠φ", result.latitudeDegrees),
        metricChip("㎞", result.kilometers),
        metricChip("mi", result.miles),
        `<span class="tag compact-cipher-tag">◎ ${activeNumberChip(result.origin.lat)} / ${activeNumberChip(result.origin.lon)}</span>`,
        `<span class="tag compact-cipher-tag">◉ ${activeNumberChip(result.destination.lat)} / ${activeNumberChip(result.destination.lon)}</span>`,
      ].join("")
    : "";
  return `
    <article class="panel span-12 active-strip">
      <div class="active-number-board">
        <span class="pill">⌖</span>
        <button class="pill active-pill" data-clear-active>ACTIVE :: ${appState.activeNumber ?? "∅"}</button>
        ${chips}
      </div>
    </article>
  `;
}

function zodiacBand(longitude) {
  const signs = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
  const normalized = normalizeLongitude(longitude);
  const signIndex = Math.floor(normalized / 30);
  return `${signs[signIndex]}`;
}

function collectFocusNumbers(snapshot) {
  return [snapshot.moonDistanceKm, ...PLANET_ORDER.map((planet) => snapshot[planet]), ...snapshot.angular.map((item) => item.separation)];
}

function angularSeparation(a, b) {
  const diff = Math.abs(normalizeLongitude(a) - normalizeLongitude(b));
  return diff > 180 ? 360 - diff : diff;
}

function aspectHint(separation) {
  const exacts = [
    { aspect: "☌", angle: 0 },
    { aspect: "⚹", angle: 60 },
    { aspect: "□", angle: 90 },
    { aspect: "△", angle: 120 },
    { aspect: "☍", angle: 180 },
  ];
  let best = { aspect: "∿", delta: Infinity };
  exacts.forEach((item) => {
    const delta = Math.abs(separation - item.angle);
    if (delta < best.delta) best = { aspect: item.aspect, delta };
  });
  return `${best.aspect} ± ${trimNumber(best.delta)}°`;
}

function normalizeLongitude(value) {
  return ((value % 360) + 360) % 360;
}

function zodiacName(sign) {
  const map = {
    "♈": "aries",
    "♉": "taurus",
    "♊": "gemini",
    "♋": "cancer",
    "♌": "leo",
    "♍": "virgo",
    "♎": "libra",
    "♏": "scorpio",
    "♐": "sagittarius",
    "♑": "capricorn",
    "♒": "aquarius",
    "♓": "pisces",
  };
  return map[sign] ?? sign;
}

function formatDateTime(value) {
  return new Date(value).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", hour12: false });
}

function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

function parseIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function addYears(date, years) {
  return makeAnniversary(date, date.getUTCFullYear() + years);
}

function addMonths(date, months) {
  const copy = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, date.getUTCDate()));
  if (copy.getUTCDate() !== date.getUTCDate()) {
    return new Date(Date.UTC(copy.getUTCFullYear(), copy.getUTCMonth() + 1, 0));
  }
  return copy;
}

function makeAnniversary(base, year) {
  const month = base.getUTCMonth();
  const day = base.getUTCDate();
  const draft = new Date(Date.UTC(year, month, day));
  if (draft.getUTCMonth() !== month) return new Date(Date.UTC(year, month + 1, 0));
  return draft;
}

function todayIso() {
  return formatLocalDateInput(new Date());
}

function oracleMomentIso() {
  const selected = appState.oracleDate || todayIso();
  const now = new Date();
  if (selected === todayIso()) return now.toISOString();
  return `${selected}T12:00:00Z`;
}

function toLocalInputValue(isoString) {
  return formatLocalDateTimeInput(new Date(isoString));
}

function formatLocalDateInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatLocalDateTimeInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function entryDate(entry) {
  return new Date(entry.timestamp);
}

function weekdayName(date) {
  return date.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" }).toLowerCase();
}

function dayOfYear(value) {
  const date = typeof value === "string" ? parseIsoDate(value) : value;
  if (!date) return NaN;
  const start = new Date(Date.UTC(date.getUTCFullYear(), 0, 0));
  return Math.round((date - start) / 86400000);
}

function cleanLetters(value) {
  return value.toLowerCase().replace(/[^a-z]/g, "");
}

function normalizePhrase(value) {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

function trimNumber(value) {
  return Number(value).toFixed(2).replace(/\.00$/, "");
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

function absRounded(value) {
  return Math.abs(Math.round(Number(value)));
}

function escapeAttr(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

function escapeHtml(value) {
  return escapeAttr(value).replaceAll(">", "&gt;");
}

function toRad(value) {
  return (value * Math.PI) / 180;
}

function toDeg(value) {
  return (value * 180) / Math.PI;
}

function loadStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

let lastMatchesSnapshot = null;
let lastMatchesDate = null;
let lastMatchesGematriaWord = null;
let lastMatchesGematriaCiphers = null;

function findMatchesForNumber(num) {
  const rounded = Math.round(Number(num));
  const matches = [];
  if (!Number.isFinite(rounded)) return matches;

  // 1. Active number
  if (appState.activeNumber !== null && String(rounded) === String(appState.activeNumber)) {
    matches.push(`<span class="match-badge match-badge-active">Active #${rounded}</span>`);
  }

  // 2. Gematria values
  const gemWord = appState.gematriaInput || "matrix code";
  // We check if it is not numeric itself
  if (gemWord && !/^-?\d+(\.\d+)?$/.test(gemWord.trim())) {
    try {
      if (lastMatchesGematriaWord !== gemWord) {
        lastMatchesGematriaCiphers = calculateCiphers(gemWord);
        lastMatchesGematriaWord = gemWord;
      }
      const ciphers = lastMatchesGematriaCiphers;
      appState.enabledCiphers.forEach((cipher) => {
        if (ciphers[cipher] === rounded) {
          matches.push(`<span class="match-badge match-badge-gematria" title="Gematria: '${gemWord}'">${renderCipherSymbol(cipher)}: ${rounded}</span>`);
        }
      });
    } catch (e) {
      // ignore
    }
  }

  // 3. Astro planet positions (from oracle snapshot)
  try {
    const oracleIso = oracleMomentIso();
    if (!lastMatchesSnapshot || lastMatchesDate !== oracleIso) {
      lastMatchesSnapshot = finalizeSnapshot(getAstroSnapshot(oracleIso));
      lastMatchesDate = oracleIso;
    }
    const snapshot = lastMatchesSnapshot;
    const planets = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"];
    planets.forEach((planet) => {
      if (snapshot[planet] !== undefined && Math.round(snapshot[planet]) === rounded) {
        matches.push(`<span class="match-badge match-badge-astro">${PLANET_SYMBOLS[planet] || planet}: ${rounded}°</span>`);
      }
    });
  } catch (e) {
    // ignore
  }

  return matches;
}

let cachedGeoMatrixKey = null;
let cachedGeoMatrixHtml = null;

function getGeoMatrixCacheKey() {
  const locs = domainState.locationDb.map((l) => `${l.id}-${l.lat}-${l.lon}`).join(",");
  const ciphers = Array.from(appState.enabledCiphers).sort().join(",");
  return `${locs}|${appState.activeNumber}|${appState.gematriaInput}|${ciphers}|${appState.oracleDate}`;
}

function renderGlobalDistanceMatrix() {
  const key = getGeoMatrixCacheKey();
  if (cachedGeoMatrixHtml !== null && cachedGeoMatrixKey === key) {
    return cachedGeoMatrixHtml;
  }

  const locations = domainState.locationDb;
  if (locations.length < 2) {
    const result = `<p class="subline">Save at least 2 locations in the database to view the distance matrix.</p>`;
    cachedGeoMatrixKey = key;
    cachedGeoMatrixHtml = result;
    return result;
  }

  const rows = [];
  for (let i = 0; i < locations.length; i += 1) {
    for (let j = i + 1; j < locations.length; j += 1) {
      const locA = locations[i];
      const locB = locations[j];
      const comparison = safeLocationDistance({
        originName: locA.name,
        originLat: locA.lat,
        originLon: locA.lon,
        destinationName: locB.name,
        destinationLat: locB.lat,
        destinationLon: locB.lon,
      });
      if (!comparison) continue;

      const arcMatches = findMatchesForNumber(comparison.arcDegrees);
      const latMatches = findMatchesForNumber(comparison.latitudeDegrees);
      const lonMatches = findMatchesForNumber(comparison.longitudeDegrees);
      const kmMatches = findMatchesForNumber(comparison.kilometers);
      const miMatches = findMatchesForNumber(comparison.miles);

      rows.push(`
        <tr>
          <td>
            <strong>${escapeHtml(locA.label)}</strong> ↔ <strong>${escapeHtml(locB.label)}</strong>
            <div class="subline">${escapeHtml(locA.name)} to ${escapeHtml(locB.name)}</div>
          </td>
          <td>
            <div>${activeNumberChip(comparison.arcDegrees)}°</div>
            ${arcMatches.length ? `<div style="margin-top:4px;">${arcMatches.join("")}</div>` : ""}
          </td>
          <td>
            <div>φ ${activeNumberChip(comparison.latitudeDegrees)}° ${latMatches.join("")}</div>
            <div style="margin-top:6px;">λ ${activeNumberChip(comparison.longitudeDegrees)}° ${lonMatches.join("")}</div>
          </td>
          <td>
            <div>${activeNumberChip(comparison.kilometers)} ㎞ ${kmMatches.join("")}</div>
            <div style="margin-top:6px;">${activeNumberChip(comparison.miles)} mi ${miMatches.join("")}</div>
          </td>
        </tr>
      `);
    }
  }

  const resultHtml = `
    <div class="matrix-table-wrap">
      <table class="matrix-table">
        <thead>
          <tr>
            <th>Location Pair</th>
            <th>Arc Separation</th>
            <th>Coordinate Diff</th>
            <th>Physical Distance</th>
          </tr>
        </thead>
        <tbody>
          ${rows.join("")}
        </tbody>
      </table>
    </div>
  `;
  cachedGeoMatrixKey = key;
  cachedGeoMatrixHtml = resultHtml;
  return resultHtml;
}

let cachedTemporalMatrixKey = null;
let cachedTemporalMatrixHtml = null;

function getTemporalMatrixCacheKey() {
  const dates = domainState.dateDb.map((d) => `${d.id}-${d.date}`).join(",");
  const ciphers = Array.from(appState.enabledCiphers).sort().join(",");
  return `${dates}|${appState.activeNumber}|${appState.gematriaInput}|${ciphers}|${appState.oracleDate}`;
}

function renderTemporalMatrix() {
  const key = getTemporalMatrixCacheKey();
  if (cachedTemporalMatrixHtml !== null && cachedTemporalMatrixKey === key) {
    return cachedTemporalMatrixHtml;
  }

  const dates = domainState.dateDb;
  if (dates.length < 2) {
    const result = `<p class="subline">Save at least 2 dates in the database to view the temporal matrix.</p>`;
    cachedTemporalMatrixKey = key;
    cachedTemporalMatrixHtml = result;
    return result;
  }

  const rows = [];
  for (let i = 0; i < dates.length; i += 1) {
    for (let j = i + 1; j < dates.length; j += 1) {
      const left = dates[i];
      const right = dates[j];
      const comparison = computeTemporalComparison(left.date, right.date);
      if (!comparison) continue;

      const totalDaysMatches = findMatchesForNumber(comparison.span.totalDays);
      const prevAnnivMatches = findMatchesForNumber(comparison.baseAnniversary.previous.daysSince);
      const nextAnnivMatches = findMatchesForNumber(comparison.baseAnniversary.next.daysUntil);

      rows.push(`
        <tr>
          <td>
            <strong>${escapeHtml(left.label)}</strong> ↔ <strong>${escapeHtml(right.label)}</strong>
            <div class="subline">${left.date} to ${right.date}</div>
          </td>
          <td>
            <div>${activeNumberChip(comparison.span.totalDays)} Days</div>
            ${totalDaysMatches.length ? `<div style="margin-top:4px;">${totalDaysMatches.join("")}</div>` : ""}
          </td>
          <td>
            <div>${renderTemporalSpan(comparison.span)}</div>
          </td>
          <td>
            <div>Prev: ${activeNumberChip(comparison.baseAnniversary.previous.daysSince)} days ${prevAnnivMatches.join("")}</div>
            <div style="margin-top:6px;">Next: ${activeNumberChip(comparison.baseAnniversary.next.daysUntil)} days ${nextAnnivMatches.join("")}</div>
          </td>
        </tr>
      `);
    }
  }

  const resultHtml = `
    <div class="matrix-table-wrap">
      <table class="matrix-table">
        <thead>
          <tr>
            <th>Date Pair</th>
            <th>Total Days</th>
            <th>Years & Days</th>
            <th>Base Anniversary Dist.</th>
          </tr>
        </thead>
        <tbody>
          ${rows.join("")}
        </tbody>
      </table>
    </div>
  `;
  cachedTemporalMatrixKey = key;
  cachedTemporalMatrixHtml = resultHtml;
  return resultHtml;
}

function renderActiveSessionDetail() {
  const session = getSelectedSession();
  if (!session) {
    return `
      <article class="panel span-6">
        <h2>⌬ Active Session</h2>
        <div class="section-desc">No active session selected</div>
        <p class="subline" style="margin-top: 14px;">Select a session from the list or create a new one to begin tracking word lists.</p>
      </article>
    `;
  }
  
  const wordsHtml = session.words.length
    ? session.words.map((word) => `
        <div class="session-word-row">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <button class="tag ${normalizePhrase(word) === normalizePhrase(appState.gematriaInput) ? "active" : ""}" data-gem-word="${escapeAttr(word)}">${escapeHtml(word)}</button>
            <button type="button" style="padding: 2px 8px; border-radius: 8px; font-size: 0.75rem; border-color: var(--danger); color: var(--danger);" data-session-phrase-toggle="${escapeAttr(word)}" title="Remove from session">Remove</button>
          </div>
          <div class="chip-row compact-cipher-row" style="margin-top: 6px;">
            ${renderGematriaCards(calculateCiphers(word))}
          </div>
        </div>
      `).join("")
    : `<p class="subline">No words in this session yet. Type a word in the input below to add it directly.</p>`;

  return `
    <article class="panel span-6 session-active-card">
      <h2>⌬ Active Session: ${escapeHtml(session.name)}</h2>
      <div class="section-desc">Managing phrases and values in this active session</div>
      <div class="stack" style="max-height: 240px; overflow-y: auto; padding-right: 4px; margin-top: 14px; margin-bottom: 14px;">
        ${wordsHtml}
      </div>
      <form class="form-grid" style="grid-template-columns: 1fr auto; border-top: 1px solid var(--line); padding-top: 14px;" data-session-add-word-form>
        <input name="word" placeholder="Add word directly to session..." required autocapitalize="off" autocomplete="off" />
        <button class="primary" type="submit">+</button>
      </form>
    </article>
  `;
}

function renderZodiacWheel(snapshot) {
  const cx = 190;
  const cy = 190;
  const outerR = 170;
  const innerR = 135;
  
  const signs = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
  const dividerLines = [];
  const signLabels = [];
  const degreeLabels = [];
  
  for (let i = 0; i < 12; i += 1) {
    const angle = i * 30;
    const rad = toRad(180 - angle);
    
    const x1 = cx + innerR * Math.cos(rad);
    const y1 = cy - innerR * Math.sin(rad);
    const x2 = cx + outerR * Math.cos(rad);
    const y2 = cy - outerR * Math.sin(rad);
    dividerLines.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--line)" stroke-width="1.2" />`);
    
    const dx = cx + 182 * Math.cos(rad);
    const dy = cy - 182 * Math.sin(rad);
    degreeLabels.push(`<text x="${dx}" y="${dy}" fill="var(--muted)" font-size="9" text-anchor="middle" dominant-baseline="central">${angle}°</text>`);
    
    const midAngle = angle + 15;
    const midRad = toRad(180 - midAngle);
    const sx = cx + 152 * Math.cos(midRad);
    const sy = cy - 152 * Math.sin(midRad);
    signLabels.push(`<text x="${sx}" y="${sy}" fill="var(--gold)" font-size="16" text-anchor="middle" dominant-baseline="central">${signs[i]}</text>`);
  }
  
  const aspectLines = [];
  for (let i = 0; i < PLANET_ORDER.length; i += 1) {
    for (let j = i + 1; j < PLANET_ORDER.length; j += 1) {
      const p1 = PLANET_ORDER[i];
      const p2 = PLANET_ORDER[j];
      const lon1 = snapshot[p1];
      const lon2 = snapshot[p2];
      if (lon1 === undefined || lon2 === undefined) continue;
      const sep = angularSeparation(lon1, lon2);
      
      let color = null;
      let dash = null;
      if (Math.abs(sep - 180) <= 8) {
        color = "var(--gold)"; 
      } else if (Math.abs(sep - 120) <= 8) {
        color = "var(--accent)"; 
      } else if (Math.abs(sep - 90) <= 8) {
        color = "var(--danger)"; 
      } else if (Math.abs(sep - 60) <= 6) {
        color = "var(--eye)"; 
        dash = "3,3";
      }
      
      if (color) {
        const rad1 = toRad(180 - lon1);
        const rad2 = toRad(180 - lon2);
        const x1 = cx + 105 * Math.cos(rad1);
        const y1 = cy - 105 * Math.sin(rad1);
        const x2 = cx + 105 * Math.cos(rad2);
        const y2 = cy - 105 * Math.sin(rad2);
        aspectLines.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="1.2" opacity="0.5" ${dash ? `stroke-dasharray="${dash}"` : ""} />`);
      }
    }
  }
  
  const planetElements = [];
  const sortedPlanets = PLANET_ORDER
    .map(p => ({ name: p, lon: snapshot[p] }))
    .filter(p => p.lon !== undefined)
    .sort((a, b) => a.lon - b.lon);
    
  const labelRadii = new Array(sortedPlanets.length).fill(85);
  for (let i = 0; i < sortedPlanets.length; i += 1) {
    const nextIdx = (i + 1) % sortedPlanets.length;
    let diff = Math.abs(sortedPlanets[nextIdx].lon - sortedPlanets[i].lon);
    if (diff > 180) diff = 360 - diff;
    if (diff < 12) {
      labelRadii[nextIdx] = labelRadii[i] === 85 ? 65 : 85;
    }
  }
  
  sortedPlanets.forEach((p, idx) => {
    const symbol = PLANET_SYMBOLS[p.name] || p.name;
    const rad = toRad(180 - p.lon);
    const color = p.name === "sun" ? "var(--gold)" : (p.name === "moon" ? "var(--eye)" : "var(--text)");
    
    const r = labelRadii[idx] === 85 ? 112 : 90;
    const lx = cx + r * Math.cos(rad);
    const ly = cy - r * Math.sin(rad);
    
    planetElements.push(`
      <text x="${lx}" y="${ly}" fill="${color}" font-size="18" text-anchor="middle" dominant-baseline="central" cursor="pointer" data-number="${Math.round(p.lon)}" title="${p.name} at ${Math.round(p.lon)}°">
        ${symbol}
      </text>
    `);
  });

  return `
    <svg width="380" height="380" viewBox="0 0 380 380" style="max-width: 100%; height: auto;">
      <circle cx="${cx}" cy="${cy}" r="${outerR}" stroke="var(--line)" stroke-width="1.5" fill="rgba(8, 28, 18, 0.15)" />
      <circle cx="${cx}" cy="${cy}" r="${innerR}" stroke="var(--line)" stroke-width="1.5" fill="rgba(2, 16, 10, 0.3)" />
      
      ${dividerLines.join("")}
      ${degreeLabels.join("")}
      ${signLabels.join("")}
      ${aspectLines.join("")}
      ${planetElements.join("")}
      
      <circle cx="${cx}" cy="${cy}" r="8" fill="rgba(7, 24, 18, 0.8)" stroke="var(--line)" stroke-width="1" />
    </svg>
  `;
}
