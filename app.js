"use strict";

const password = "1212";
const sessionKey = `nazlim:letter-open:${location.pathname}`;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const gate = document.querySelector("#gate");
const form = document.querySelector("#gate-form");
const passwordField = document.querySelector("#password");
const errorMessage = document.querySelector("#password-error");

function rememberOpenLetter() {
  try {
    sessionStorage.setItem(sessionKey, "yes");
  } catch {
    // The letter can still open when the browser blocks session storage.
  }
}

function wasLetterOpened() {
  try {
    return sessionStorage.getItem(sessionKey) === "yes";
  } catch {
    return false;
  }
}

function renderCounterNumber(element, value, animate) {
  const digits = String(value).padStart(2, "0");

  if (element.children.length !== digits.length) {
    element.replaceChildren(...Array.from(digits, (digit) => {
      const span = document.createElement("span");
      span.textContent = digit;
      return span;
    }));
    return;
  }

  for (const [index, digit] of Array.from(element.children).entries()) {
    if (digit.textContent === digits[index]) continue;

    digit.textContent = digits[index];
    if (animate && digit.animate) {
      digit.animate(
        [{ transform: "translateY(0.35em)", opacity: 0.45 }, { transform: "translateY(0)", opacity: 1 }],
        { duration: 220, easing: "ease-out" },
      );
    }
  }
}

function startCounter() {
  const startTime = Date.parse(document.querySelector(".hero-date time").dateTime);
  const counter = document.querySelector(".counter");
  const days = document.querySelector('[data-counter="days"]');
  const hours = document.querySelector('[data-counter="hours"]');
  const minutes = document.querySelector('[data-counter="minutes"]');
  const seconds = document.querySelector('[data-counter="seconds"]');

  function updateCounter(animateChanges = true) {
    const elapsed = Math.max(0, Math.floor((Date.now() - startTime) / 1000));
    const bounds = counter.getBoundingClientRect();
    const animate = animateChanges && !reducedMotion.matches && !document.hidden
      && bounds.bottom > 0 && bounds.top < window.innerHeight;

    renderCounterNumber(days, Math.floor(elapsed / 86400), animate);
    renderCounterNumber(hours, Math.floor(elapsed / 3600) % 24, animate);
    renderCounterNumber(minutes, Math.floor(elapsed / 60) % 60, animate);
    renderCounterNumber(seconds, elapsed % 60, animate);
  }

  updateCounter(false);
  window.setInterval(updateCounter, 1000);
  document.addEventListener("visibilitychange", () => updateCounter(false));
  window.addEventListener("pageshow", () => updateCounter(false));
}

function enableHeart() {
  const bud = document.querySelector("#peony-bud");
  const heart = document.querySelector("#heart-pop");
  const status = document.querySelector("#heart-status");

  bud.addEventListener("click", () => {
    if (!heart.hidden) return;

    heart.hidden = false;
    status.textContent = "Bir kalp belirdi.";

    window.setTimeout(() => {
      heart.hidden = true;
      status.textContent = "";
    }, reducedMotion.matches ? 900 : 1100);
  });
}

/* ---------- İnatçılık Kontrol Merkezi ---------- */

const stubbornKey = "nazlim:inatcilik:v1";
const stubbornWhoKey = "nazlim:inatcilik:kim";

// Paylaşılan kayıt: Firebase Realtime Database REST adresi (GET ile okunur, PUT ile yazılır).
// Boş kalırsa değer sadece bu cihazda tutulur.
const sharedStoreUrl = "https://nazlim-4493a-default-rtdb.europe-west1.firebasedatabase.app/inatcilik.json";
const sharedPollMs = 4000;
const historyLimit = 6;

const stubbornLevels = [
  { min: 100, name: "Maksimum", mood: "Nazlı modu tamamen açık. Bugün kimse ikna edemez." },
  { min: 81, name: "Kritik", mood: "Kritik seviye. İkna ekibi yola çıktı." },
  { min: 61, name: "Ciddi", mood: "Ciddi inat. Yaklaşırken çikolata getirmek şart." },
  { min: 41, name: "Orta", mood: "Orta inat. Müzakereye açık ama pazarlık zor." },
  { min: 21, name: "Hafif", mood: "Hafif nazlı. Bir “yaaa” uzaklıkta." },
  { min: 1, name: "Pamuk", mood: "Pamuk gibi. Ne desen “tamam” diyor." },
  { min: 0, name: "Sıfır", mood: "İnat sıfır. Sarılma vakti. :)" },
];

function levelFor(value) {
  return stubbornLevels.find((level) => value >= level.min);
}

// Türkçe bulunma eki: %72’de, %40’ta, %30’da ...
function locativeSuffix(value) {
  if (value === 0) return "’da";
  if (value === 100) return "’de";
  const ones = ["", "de", "de", "te", "te", "te", "da", "de", "de", "da"];
  const tens = ["", "da", "de", "da", "ta", "de", "ta", "te", "de", "da"];
  const last = value % 10;
  return `’${last ? ones[last] : tens[Math.floor(value / 10)]}`;
}

const dateFormatter = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "Europe/Istanbul",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const shortDateFormatter = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "Europe/Istanbul",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function formatDate(date, formatter = dateFormatter) {
  const parts = Object.fromEntries(formatter.formatToParts(date).map((part) => [part.type, part.value]));
  const day = [parts.day, parts.month, parts.year].filter(Boolean).join(" ");
  return `${day}, ${parts.hour}.${parts.minute}`;
}

const relativeFormatter = new Intl.RelativeTimeFormat("tr", { numeric: "auto" });

function formatRelative(date) {
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const steps = [[60, "second"], [60, "minute"], [24, "hour"], [7, "day"], [4.345, "week"], [12, "month"], [Infinity, "year"]];
  let amount = seconds;

  for (const [size, unit] of steps) {
    if (Math.abs(amount) < size) {
      if (unit === "second") return "az önce";
      return relativeFormatter.format(Math.round(amount), unit);
    }
    amount /= size;
  }
  return "";
}

function clampValue(value) {
  return Math.min(100, Math.max(0, value));
}

function normalizeStubbornState(saved) {
  if (!saved || !Number.isFinite(saved.value)) return null;
  const history = Array.isArray(saved.history) ? saved.history : Object.values(saved.history ?? {});
  return {
    value: clampValue(Math.round(saved.value)),
    updatedAt: typeof saved.updatedAt === "string" ? saved.updatedAt : null,
    by: typeof saved.by === "string" ? saved.by : "",
    history: history
      .filter((entry) => entry && Number.isFinite(entry.value) && typeof entry.at === "string")
      .slice(0, historyLimit),
  };
}

function readStubbornState() {
  try {
    return normalizeStubbornState(JSON.parse(localStorage.getItem(stubbornKey)));
  } catch {
    return null;
  }
}

function readWho() {
  try {
    return localStorage.getItem(stubbornWhoKey) === "Futan" ? "Futan" : "Nazlı";
  } catch {
    return "Nazlı";
  }
}

function writeWho(who) {
  try {
    localStorage.setItem(stubbornWhoKey, who);
  } catch {
    // Seçim sadece bu oturumda kalır.
  }
}

const sharedUrl = sharedStoreUrl;

// Combines two histories, newest first, without duplicates.
function mergeHistory(...lists) {
  const seen = new Map();
  for (const entry of lists.flat()) seen.set(`${entry.at}|${entry.value}`, entry);
  return [...seen.values()]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, historyLimit);
}

async function fetchSharedState() {
  const response = await fetch(sharedUrl, { cache: "no-store", headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return normalizeStubbornState(await response.json());
}

async function pushSharedState(state) {
  const response = await fetch(sharedUrl, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(state),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
}

function writeStubbornState(state) {
  try {
    localStorage.setItem(stubbornKey, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function setupStubbornControl() {
  const svgNS = "http://www.w3.org/2000/svg";
  const dial = document.querySelector("#stubborn-dial");
  const knob = document.querySelector("#knob");
  const fill = document.querySelector("#dial-fill");
  const thumb = document.querySelector("#dial-thumb");
  const valueText = document.querySelector("#knob-value");
  const levelText = document.querySelector("#stubborn-level");
  const moodText = document.querySelector("#stubborn-mood");
  const memoryText = document.querySelector("#stubborn-memory");
  const savedText = document.querySelector("#stubborn-saved");
  const updatedText = document.querySelector("#stubborn-updated");
  const relativeText = document.querySelector("#stubborn-relative");
  const historyList = document.querySelector("#stubborn-history");
  const historyEmpty = document.querySelector("#stubborn-history-empty");
  const savedFlash = document.querySelector("#stubborn-saved-flash");
  const liveText = document.querySelector("#stubborn-live");
  const whoButtons = document.querySelectorAll("[data-who]");

  const center = { x: 160, y: 170 };

  // Ticks around the arc and grip notches on the knob.
  const ticks = document.querySelector("#dial-ticks");
  for (let i = 0; i <= 20; i += 1) {
    const angle = (-90 + i * 9) * (Math.PI / 180);
    const inner = i % 5 === 0 ? 146 : 149;
    const line = document.createElementNS(svgNS, "line");
    line.setAttribute("x1", center.x + inner * Math.sin(angle));
    line.setAttribute("y1", center.y - inner * Math.cos(angle));
    line.setAttribute("x2", center.x + 156 * Math.sin(angle));
    line.setAttribute("y2", center.y - 156 * Math.cos(angle));
    if (i % 5 === 0) line.classList.add("major");
    ticks.append(line);
  }

  const grip = document.querySelector("#knob-grip");
  for (let i = 0; i < 36; i += 1) {
    const angle = i * 10 * (Math.PI / 180);
    const line = document.createElementNS(svgNS, "line");
    line.setAttribute("x1", center.x + 76 * Math.sin(angle));
    line.setAttribute("y1", center.y - 76 * Math.cos(angle));
    line.setAttribute("x2", center.x + 86 * Math.sin(angle));
    line.setAttribute("y2", center.y - 86 * Math.cos(angle));
    grip.append(line);
  }

  const stored = readStubbornState();
  let state = stored ?? { value: 100, updatedAt: null, by: "", history: [] };
  let value = state.value;
  let shownStep = Math.round(value);
  let tween = 0;
  let introPlayed = false;
  let keySaveTimer = 0;
  let who = readWho();
  let busy = false; // true while the user is turning the knob

  function renderMemory(snapshot) {
    if (snapshot?.updatedAt) {
      const when = new Date(snapshot.updatedAt);
      const greeting = who === "Futan" ? "Tekrar hoş geldin Futan." : "Tekrar hoş geldin Nazlım.";
      memoryText.replaceChildren(
        `${greeting} En son `,
        Object.assign(document.createElement("strong"), { textContent: `%${snapshot.value}${locativeSuffix(snapshot.value)}` }),
        ` bırakmıştık. (${formatDate(when)})`,
      );
    } else {
      memoryText.textContent = "İlk ölçüm. İnatçılık, her zamanki gibi maksimum seviyede başlıyor.";
    }
  }

  function renderWho() {
    for (const button of whoButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.who === who));
    }
  }

  function setLive(status) {
    if (!liveText) return;
    const labels = {
      local: "Bu cihazda ölçüm",
      connecting: "Bağlanıyor…",
      live: "Canlı bağlantı",
      offline: "Bağlantı yok, tekrar deneniyor",
    };
    liveText.textContent = labels[status];
    liveText.closest(".control-kicker").dataset.status = status;
  }

  renderMemory(stored);
  renderWho();

  function render(nextValue) {
    value = clampValue(nextValue);
    const rounded = Math.round(value);
    const angle = -90 + value * 1.8;
    const radians = angle * (Math.PI / 180);
    const level = levelFor(rounded);

    knob.setAttribute("transform", `rotate(${angle} ${center.x} ${center.y})`);
    fill.style.strokeDasharray = `${value} 100`;
    thumb.setAttribute("cx", center.x + 130 * Math.sin(radians));
    thumb.setAttribute("cy", center.y - 130 * Math.cos(radians));
    valueText.textContent = `%${rounded}`;
    levelText.textContent = level.name;
    moodText.textContent = level.mood;
    dial.dataset.level = level.name;
    dial.setAttribute("aria-valuenow", rounded);
    dial.setAttribute("aria-valuetext", `%${rounded}, ${level.name.toLocaleLowerCase("tr")}`);

    if (rounded !== shownStep) {
      if (Math.floor(rounded / 5) !== Math.floor(shownStep / 5) && dial.classList.contains("is-dragging")) {
        navigator.vibrate?.(6);
      }
      shownStep = rounded;
    }
  }

  function renderSaved() {
    savedText.textContent = `%${state.value}`;

    if (state.updatedAt) {
      const when = new Date(state.updatedAt);
      updatedText.textContent = formatDate(when);
      relativeText.textContent = formatRelative(when);
    } else {
      updatedText.textContent = "Henüz yok";
      relativeText.textContent = "";
    }

    historyList.replaceChildren(...state.history.map((entry) => {
      const item = document.createElement("li");
      const amount = document.createElement("span");
      const when = document.createElement("time");
      amount.className = "history-value";
      amount.textContent = `%${entry.value}`;
      const name = document.createElement("span");
      name.className = "history-level";
      name.textContent = entry.by ? `${entry.by} · ${levelFor(entry.value).name}` : levelFor(entry.value).name;
      when.dateTime = entry.at;
      when.textContent = formatDate(new Date(entry.at), shortDateFormatter);
      item.append(amount, name, when);
      return item;
    }));
    historyEmpty.hidden = state.history.length > 0;
  }

  let flashTimer = 0;
  function flash(message) {
    savedFlash.textContent = message;
    savedFlash.classList.add("is-visible");
    window.clearTimeout(flashTimer);
    flashTimer = window.setTimeout(() => savedFlash.classList.remove("is-visible"), 2200);
  }

  let pendingPush = null;
  let pushing = false;

  async function flushShared() {
    if (!sharedUrl || pushing || !pendingPush) return;
    pushing = true;
    let snapshot = pendingPush;
    pendingPush = null;
    try {
      const remote = await fetchSharedState().catch(() => null);
      if (remote?.history?.length) {
        snapshot = { ...snapshot, history: mergeHistory(snapshot.history, remote.history) };
        if (snapshot === state || snapshot.updatedAt === state.updatedAt) {
          state = snapshot;
          writeStubbornState(state);
          renderSaved();
        }
      }
      await pushSharedState(snapshot);
      setLive("live");
      flash(`Kaydedildi: %${snapshot.value}`);
    } catch {
      setLive("offline");
      flash("Sunucuya ulaşılamadı. Bu cihazda saklandı, sonra tekrar denenecek.");
      if (!pendingPush) pendingPush = snapshot;
      window.setTimeout(flushShared, 5000);
    } finally {
      pushing = false;
      if (pendingPush) flushShared();
    }
  }

  function save() {
    const rounded = Math.round(value);
    if (state.updatedAt && rounded === state.value) return;

    const now = new Date().toISOString();
    state = {
      value: rounded,
      updatedAt: now,
      by: who,
      history: [{ value: rounded, at: now, by: who }, ...state.history].slice(0, historyLimit),
    };
    const ok = writeStubbornState(state);
    renderSaved();

    if (sharedUrl) {
      pendingPush = state;
      flushShared();
    } else {
      flash(ok ? `Kaydedildi: %${rounded}` : "Bu tarayıcı kaydetmeye izin vermedi.");
    }
  }

  // A newer state from the server (the other person turned the knob).
  function applyRemote(remote, { announce }) {
    if (!remote?.updatedAt) return;
    if (state.updatedAt && Date.parse(remote.updatedAt) <= Date.parse(state.updatedAt)) return;

    state = { ...remote, history: mergeHistory(remote.history, state.history) };
    writeStubbornState(state);
    renderSaved();
    if (!busy) animateTo(state.value, 700);
    if (announce && remote.by && remote.by !== who) {
      flash(`${remote.by} inatçılığı %${remote.value} yaptı.`);
    }
  }

  function connectShared() {
    if (!sharedUrl) {
      setLive("local");
      return;
    }

    setLive("connecting");

    fetchSharedState()
      .then((remote) => {
        setLive("live");
        if (remote?.updatedAt) {
          renderMemory(remote);
          applyRemote(remote, { announce: false });
        }
        // This device has a newer value than the server (or the server is empty): send it up.
        if (state.updatedAt && (!remote?.updatedAt || Date.parse(state.updatedAt) > Date.parse(remote.updatedAt))) {
          pendingPush = state;
          flushShared();
        }
      })
      .catch(() => setLive("offline"));

    // Check for the other person's changes every few seconds while the page is open.
    async function poll() {
      if (document.hidden || pushing || busy) return;
      try {
        const remote = await fetchSharedState();
        setLive("live");
        applyRemote(remote, { announce: true });
      } catch {
        setLive("offline");
      }
    }

    window.setInterval(poll, sharedPollMs);
    document.addEventListener("visibilitychange", poll);
    window.addEventListener("focus", poll);
  }

  for (const button of whoButtons) {
    button.addEventListener("click", () => {
      who = button.dataset.who;
      writeWho(who);
      renderWho();
    });
  }

  function stopTween() {
    window.cancelAnimationFrame(tween);
    tween = 0;
  }

  function animateTo(target, duration, from = value) {
    stopTween();
    target = clampValue(target);

    if (reducedMotion.matches || duration <= 0) {
      render(target);
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      const start = performance.now();
      const step = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - (1 - progress) ** 3;
        render(from + (target - from) * eased);
        if (progress < 1) {
          tween = window.requestAnimationFrame(step);
        } else {
          tween = 0;
          resolve();
        }
      };
      tween = window.requestAnimationFrame(step);
    });
  }

  // Pointer rotation: the knob follows the change in angle, so it never jumps across the bottom.
  function pointerAngle(event) {
    const box = dial.getBoundingClientRect();
    const scale = box.width / 320;
    const cx = box.left + center.x * scale;
    const cy = box.top + center.y * scale;
    const dx = event.clientX - cx;
    const dy = event.clientY - cy;
    return {
      angle: Math.atan2(dx, -dy) * (180 / Math.PI),
      distance: Math.hypot(dx, dy) / scale,
    };
  }

  let drag = null;

  dial.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    stopTween();
    const { angle, distance } = pointerAngle(event);

    // Tapping on the arc jumps straight to that spot.
    if (distance > 108) {
      const clamped = Math.max(-90, Math.min(90, angle));
      animateTo((clamped + 90) / 1.8, 260);
    }

    drag = { pointer: event.pointerId, last: angle, startValue: value };
    busy = true;
    dial.setPointerCapture(event.pointerId);
    dial.classList.add("is-dragging");
    dial.focus({ preventScroll: true });
    event.preventDefault();
  });

  dial.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    const { angle } = pointerAngle(event);
    let delta = angle - drag.last;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    drag.last = angle;
    if (tween) stopTween();
    render(value + delta / 1.8);
  });

  function endDrag(event) {
    if (!drag || event.pointerId !== drag.pointer) return;
    drag = null;
    dial.classList.remove("is-dragging");
    // Let the jump animation finish before saving.
    window.setTimeout(() => {
      busy = false;
      save();
    }, tween ? 280 : 0);
  }

  dial.addEventListener("pointerup", endDrag);
  dial.addEventListener("pointercancel", endDrag);

  dial.addEventListener("keydown", (event) => {
    const steps = {
      ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10,
    };
    let target;
    if (event.key in steps) target = Math.round(value) + steps[event.key];
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = 100;
    else return;

    event.preventDefault();
    stopTween();
    render(target);
    busy = true;
    window.clearTimeout(keySaveTimer);
    keySaveTimer = window.setTimeout(() => {
      busy = false;
      save();
    }, 500);
  });

  for (const button of document.querySelectorAll(".control-button")) {
    button.addEventListener("click", async () => {
      const target = button.dataset.set !== undefined
        ? Number(button.dataset.set)
        : Math.round(value) + Number(button.dataset.step);
      await animateTo(target, 450);
      save();
    });
  }

  render(value);
  renderSaved();
  connectShared();
  window.setInterval(() => {
    if (state.updatedAt) relativeText.textContent = formatRelative(new Date(state.updatedAt));
  }, 30000);

  return {
    // The knob spins up to the saved level the first time the page is shown.
    playIntro() {
      if (introPlayed) return;
      introPlayed = true;
      if (reducedMotion.matches) return;
      const target = value;
      dial.classList.add("is-intro");
      animateTo(target, 1500, 0).then(() => dial.classList.remove("is-intro"));
    },
  };
}

/* ---------- 30 Kasım sayacı ---------- */

function startSinceCounter() {
  const startTime = Date.parse(document.querySelector("#since-date").dateTime);
  const card = document.querySelector(".since-counter");
  const parts = ["days", "hours", "minutes", "seconds"].map((unit) => document.querySelector(`[data-since="${unit}"]`));

  function update(animateChanges = true) {
    const elapsed = Math.max(0, Math.floor((Date.now() - startTime) / 1000));
    const bounds = card.getBoundingClientRect();
    const animate = animateChanges && !reducedMotion.matches && !document.hidden
      && bounds.height > 0 && bounds.bottom > 0 && bounds.top < window.innerHeight;
    const values = [Math.floor(elapsed / 86400), Math.floor(elapsed / 3600) % 24, Math.floor(elapsed / 60) % 60, elapsed % 60];
    parts.forEach((element, index) => renderCounterNumber(element, values[index], animate));
  }

  update(false);
  window.setInterval(update, 1000);
  document.addEventListener("visibilitychange", () => update(false));
}

/* ---------- Sekmeler ---------- */

function setupTabs(focusTitle) {
  const tabs = document.querySelectorAll(".site-tab");
  const panels = document.querySelectorAll("[data-panel]");
  const video = document.querySelector("#nazli-video");
  const stubborn = setupStubbornControl();
  startSinceCounter();
  let current = null;

  function pageFromHash() {
    return location.hash === "#inatcilik" ? "inatcilik" : "mektup";
  }

  function show(page, moveFocus) {
    if (page === current) return;
    current = page;

    for (const panel of panels) panel.hidden = panel.dataset.panel !== page;
    for (const tab of tabs) {
      if (tab.dataset.page === page) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    }

    document.title = page === "inatcilik" ? "İnatçılık Kontrol Merkezi" : "Tanıştığımızdan beri";
    if (page !== "mektup" && video && !video.paused) video.pause();
    if (page === "inatcilik") stubborn.playIntro();

    window.scrollTo(0, 0);
    if (moveFocus) {
      const title = document.querySelector(page === "inatcilik" ? "#stubborn-title" : "#letter-title");
      title.focus({ preventScroll: true });
    }
  }

  for (const tab of tabs) {
    tab.addEventListener("click", (event) => {
      event.preventDefault();
      const page = tab.dataset.page;
      if (page === current) return;
      history.replaceState(null, "", `#${page}`);
      show(page, false);
    });
  }

  window.addEventListener("hashchange", () => show(pageFromHash(), true));

  const first = pageFromHash();
  if (focusTitle && first === "mektup") document.querySelector(".letter").classList.add("letter-entering");
  if (focusTitle && first === "inatcilik") document.querySelector(".stubborn").classList.add("stubborn-entering");
  show(first, focusTitle);
}

function openLetter(focusTitle) {
  const template = document.querySelector("#letter-template");
  gate.replaceWith(document.importNode(template.content, true));
  template.remove();
  startCounter();
  enableHeart();
  setupTabs(focusTitle);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (form.inert) return;

  if (passwordField.value !== password) {
    errorMessage.textContent = "Olmadı, bir daha dene. :)";
    passwordField.setAttribute("aria-invalid", "true");
    passwordField.focus();
    passwordField.select();
    return;
  }

  form.inert = true;
  rememberOpenLetter();

  const gateCard = gate.querySelector(".gate-card");
  if (!reducedMotion.matches && gateCard.animate) {
    await gateCard.animate(
      [{ opacity: 1, transform: "translateY(0) scale(1)" },
        { opacity: 0, transform: "translateY(-0.8rem) scale(0.985)" }],
      { duration: 240, easing: "ease-in", fill: "forwards" },
    ).finished.catch(() => {});
  }

  openLetter(true);
});

passwordField.addEventListener("input", () => {
  errorMessage.textContent = "";
  passwordField.removeAttribute("aria-invalid");
});

if (wasLetterOpened()) openLetter(false);
