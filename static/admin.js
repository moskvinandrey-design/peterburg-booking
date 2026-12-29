const adminState = {
  startDate: getMonday(new Date()),
  viewDays: 7,
  paintMode: "work", // "work" or "off"
  schedule: { working_blocks: [], bookings: [], external_busy: [] },
  dragging: false,
  dragDate: null,
  dragStartMin: null,
  dragEndMin: null,
  activeBookingId: null,
};

function toIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseIsoDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addDays(iso, n) {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + n);
  return toIsoDate(d);
}

function getMonday(d) {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = (copy.getDay() + 6) % 7;
  copy.setDate(copy.getDate() - day);
  return toIsoDate(copy);
}

function formatTime(mins) {
  const h = String(Math.floor(mins / 60)).padStart(2, "0");
  const m = String(mins % 60).padStart(2, "0");
  return `${h}:${m}`;
}

function formatShortDay(iso) {
  const d = parseIsoDate(iso);
  const wd = d.toLocaleDateString("ru-RU", { weekday: "short" });
  const dm = d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
  return `${wd}, ${dm}`;
}

function showBanner(id, msg, isError = false) {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.className = isError ? "error-banner" : "success-banner";
  el.classList.remove("hidden");
}

async function checkAuth() {
  const res = await fetch("/api/admin/me");
  const data = await res.json();
  if (data.authenticated) {
    document.getElementById("login-view").classList.add("hidden");
    document.getElementById("admin-view").classList.remove("hidden");
    initAdminData();
  } else {
    document.getElementById("login-view").classList.remove("hidden");
    document.getElementById("admin-view").classList.add("hidden");
  }
}

document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = document.getElementById("login-error");
  errEl.classList.add("hidden");
  const pin = document.getElementById("pin-input").value;
  const res = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin }),
  });
  if (!res.ok) {
    const data = await res.json();
    errEl.textContent = data.error || "Ошибка входа";
    errEl.classList.remove("hidden");
    return;
  }
  document.getElementById("pin-input").value = "";
  await // Report
let reportInitialized = false;

function formatPriceRsd(val) {
  return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " дин";
}

function initReportDefaults() {
  if (!reportInitialized) {
    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    document.getElementById("rep-start").value = toIsoDate(firstOfMonth);
    document.getElementById("rep-end").value = toIsoDate(lastOfMonth);
    reportInitialized = true;
  }
  loadReport();
}

async function loadReport() {
  const start = document.getElementById("rep-start").value;
  const end = document.getElementById("rep-end").value;
  if (!start || !end) return;

  const res = await fetch(`/api/admin/report?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`);
  if (res.status === 401) return checkAuth();
  const data = await res.json();

  document.getElementById("report-results").classList.remove("hidden");
  document.getElementById("rep-total-count").textContent = data.count || 0;
  document.getElementById("rep-total-sum").textContent = formatPriceRsd(data.total_rsd || 0);
  document.getElementById("rep-tfoot-sum").textContent = formatPriceRsd(data.total_rsd || 0);

  const exportBtn = document.getElementById("rep-export-btn");
  exportBtn.href = `/api/admin/report.csv?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
  exportBtn.classList.remove("hidden");

  const tbody = document.getElementById("rep-tbody");
  tbody.innerHTML = "";
  const items = data.bookings || [];
  if (items.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--cream-muted); padding:18px;">За выбранный период записей не найдено.</td></tr>`;
    return;
  }

  items.forEach((b) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${formatShortDay(b.date)}</td>
      <td>${formatTime(b.start_min)} – ${formatTime(b.end_min)}</td>
      <td>
        <strong>${b.client_name}</strong><br/>
        <span style="font-size:0.75rem; color:var(--cream-muted);">${b.client_phone} · ${b.client_telegram}</span>
      </td>
      <td>${b.service_name}</td>
      <td style="white-space:nowrap; font-weight:700; color:var(--gold-light);">${formatPriceRsd(b.price_rsd)}</td>
    `;
    tbody.appendChild(tr);
  });
}

document.getElementById("report-form").addEventListener("submit", (e) => {
  e.preventDefault();
  loadReport();
});

document.getElementById("rep-today").addEventListener("click", () => {
  const iso = toIsoDate(new Date());
  document.getElementById("rep-start").value = iso;
  document.getElementById("rep-end").value = iso;
  loadReport();
});

document.getElementById("rep-week").addEventListener("click", () => {
  const mon = getMonday(new Date());
  document.getElementById("rep-start").value = mon;
  document.getElementById("rep-end").value = addDays(mon, 6);
  loadReport();
});

document.getElementById("rep-month").addEventListener("click", () => {
  const now = new Date();
  document.getElementById("rep-start").value = toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1));
  document.getElementById("rep-end").value = toIsoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0));
  loadReport();
});

checkAuth();
});

document.getElementById("logout-btn").addEventListener("click", async () => {
  await fetch("/api/admin/logout", { method: "POST" });
  await // Report
let reportInitialized = false;

function formatPriceRsd(val) {
  return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " дин";
}

function initReportDefaults() {
  if (!reportInitialized) {
    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    document.getElementById("rep-start").value = toIsoDate(firstOfMonth);
    document.getElementById("rep-end").value = toIsoDate(lastOfMonth);
    reportInitialized = true;
  }
  loadReport();
}

async function loadReport() {
  const start = document.getElementById("rep-start").value;
  const end = document.getElementById("rep-end").value;
  if (!start || !end) return;

  const res = await fetch(`/api/admin/report?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`);
  if (res.status === 401) return checkAuth();
  const data = await res.json();

  document.getElementById("report-results").classList.remove("hidden");
  document.getElementById("rep-total-count").textContent = data.count || 0;
  document.getElementById("rep-total-sum").textContent = formatPriceRsd(data.total_rsd || 0);
  document.getElementById("rep-tfoot-sum").textContent = formatPriceRsd(data.total_rsd || 0);

  const exportBtn = document.getElementById("rep-export-btn");
  exportBtn.href = `/api/admin/report.csv?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
  exportBtn.classList.remove("hidden");

  const tbody = document.getElementById("rep-tbody");
  tbody.innerHTML = "";
  const items = data.bookings || [];
  if (items.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--cream-muted); padding:18px;">За выбранный период записей не найдено.</td></tr>`;
    return;
  }

  items.forEach((b) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${formatShortDay(b.date)}</td>
      <td>${formatTime(b.start_min)} – ${formatTime(b.end_min)}</td>
      <td>
        <strong>${b.client_name}</strong><br/>
        <span style="font-size:0.75rem; color:var(--cream-muted);">${b.client_phone} · ${b.client_telegram}</span>
      </td>
      <td>${b.service_name}</td>
      <td style="white-space:nowrap; font-weight:700; color:var(--gold-light);">${formatPriceRsd(b.price_rsd)}</td>
    `;
    tbody.appendChild(tr);
  });
}

document.getElementById("report-form").addEventListener("submit", (e) => {
  e.preventDefault();
  loadReport();
});

document.getElementById("rep-today").addEventListener("click", () => {
  const iso = toIsoDate(new Date());
  document.getElementById("rep-start").value = iso;
  document.getElementById("rep-end").value = iso;
  loadReport();
});

document.getElementById("rep-week").addEventListener("click", () => {
  const mon = getMonday(new Date());
  document.getElementById("rep-start").value = mon;
  document.getElementById("rep-end").value = addDays(mon, 6);
  loadReport();
});

document.getElementById("rep-month").addEventListener("click", () => {
  const now = new Date();
  document.getElementById("rep-start").value = toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1));
  document.getElementById("rep-end").value = toIsoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0));
  loadReport();
});

checkAuth();
});

// Tabs
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.tab;
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
    ["schedule", "duplicate", "report", "sync", "settings"].forEach((t) => {
      document.getElementById(`tab-${t}`).classList.toggle("hidden", t !== target);
    });
    if (target === "sync") loadSyncSettings();
    if (target === "report") initReportDefaults();
  });
});

async function initAdminData() {
  document.getElementById("dup-src-start").value = adminState.startDate;
  document.getElementById("dup-tgt-start").value = addDays(adminState.startDate, 7);
  await loadSchedule();
}

async function loadSchedule() {
  const { startDate, viewDays } = adminState;
  const res = await fetch(`/api/admin/schedule?start=${startDate}&days=${viewDays}`);
  if (res.status === 401) return // Report
let reportInitialized = false;

function formatPriceRsd(val) {
  return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " дин";
}

function initReportDefaults() {
  if (!reportInitialized) {
    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    document.getElementById("rep-start").value = toIsoDate(firstOfMonth);
    document.getElementById("rep-end").value = toIsoDate(lastOfMonth);
    reportInitialized = true;
  }
  loadReport();
}

async function loadReport() {
  const start = document.getElementById("rep-start").value;
  const end = document.getElementById("rep-end").value;
  if (!start || !end) return;

  const res = await fetch(`/api/admin/report?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`);
  if (res.status === 401) return checkAuth();
  const data = await res.json();

  document.getElementById("report-results").classList.remove("hidden");
  document.getElementById("rep-total-count").textContent = data.count || 0;
  document.getElementById("rep-total-sum").textContent = formatPriceRsd(data.total_rsd || 0);
  document.getElementById("rep-tfoot-sum").textContent = formatPriceRsd(data.total_rsd || 0);

  const exportBtn = document.getElementById("rep-export-btn");
  exportBtn.href = `/api/admin/report.csv?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
  exportBtn.classList.remove("hidden");

  const tbody = document.getElementById("rep-tbody");
  tbody.innerHTML = "";
  const items = data.bookings || [];
  if (items.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--cream-muted); padding:18px;">За выбранный период записей не найдено.</td></tr>`;
    return;
  }

  items.forEach((b) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${formatShortDay(b.date)}</td>
      <td>${formatTime(b.start_min)} – ${formatTime(b.end_min)}</td>
      <td>
        <strong>${b.client_name}</strong><br/>
        <span style="font-size:0.75rem; color:var(--cream-muted);">${b.client_phone} · ${b.client_telegram}</span>
      </td>
      <td>${b.service_name}</td>
      <td style="white-space:nowrap; font-weight:700; color:var(--gold-light);">${formatPriceRsd(b.price_rsd)}</td>
    `;
    tbody.appendChild(tr);
  });
}

document.getElementById("report-form").addEventListener("submit", (e) => {
  e.preventDefault();
  loadReport();
});

document.getElementById("rep-today").addEventListener("click", () => {
  const iso = toIsoDate(new Date());
  document.getElementById("rep-start").value = iso;
  document.getElementById("rep-end").value = iso;
  loadReport();
});

document.getElementById("rep-week").addEventListener("click", () => {
  const mon = getMonday(new Date());
  document.getElementById("rep-start").value = mon;
  document.getElementById("rep-end").value = addDays(mon, 6);
  loadReport();
});

document.getElementById("rep-month").addEventListener("click", () => {
  const now = new Date();
  document.getElementById("rep-start").value = toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1));
  document.getElementById("rep-end").value = toIsoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0));
  loadReport();
});

checkAuth();
  adminState.schedule = await res.json();
  renderScheduleGrid();
}

function renderScheduleGrid() {
  const grid = document.getElementById("schedule-grid");
  grid.className = adminState.viewDays === 1 ? "schedule-grid day-mode" : "schedule-grid";
  grid.innerHTML = "";

  const endDate = addDays(adminState.startDate, adminState.viewDays - 1);
  document.getElementById("period-label").textContent =
    adminState.viewDays === 1
      ? formatShortDay(adminState.startDate)
      : `${formatShortDay(adminState.startDate)} — ${formatShortDay(endDate)}`;

  const todayIso = toIsoDate(new Date());
  const dates = [];
  for (let i = 0; i < adminState.viewDays; i++) {
    dates.push(addDays(adminState.startDate, i));
  }

  // Header Row
  const corner = document.createElement("div");
  corner.className = "grid-head-cell";
  corner.textContent = "Время";
  grid.appendChild(corner);

  dates.forEach((iso) => {
    const head = document.createElement("div");
    head.className = "grid-head-cell" + (iso === todayIso ? " today" : "");
    head.textContent = formatShortDay(iso);
    grid.appendChild(head);
  });

  // Index working blocks, bookings, external busy
  const workMap = new Map();
  adminState.schedule.working_blocks.forEach((wb) => {
    if (!workMap.has(wb.date)) workMap.set(wb.date, []);
    workMap.get(wb.date).push([wb.start_min, wb.end_min]);
  });

  const extMap = new Map();
  adminState.schedule.external_busy.forEach((ex) => {
    if (!extMap.has(ex.date)) extMap.set(ex.date, []);
    extMap.get(ex.date).push([ex.start_min, ex.end_min]);
  });

  const bookingsByDate = new Map();
  adminState.schedule.bookings.forEach((bk) => {
    if (!bookingsByDate.has(bk.date)) bookingsByDate.set(bk.date, []);
    bookingsByDate.get(bk.date).push(bk);
  });

  // Grid rows: 08:00 (480) to 22:30 (1350) in 30-min steps
  for (let mins = 480; mins < 1380; mins += 30) {
    const isHour = mins % 60 === 0;
    const tCell = document.createElement("div");
    tCell.className = "time-label-cell" + (isHour ? " hour-top" : "");
    tCell.textContent = isHour ? formatTime(mins) : "";
    grid.appendChild(tCell);

    dates.forEach((iso) => {
      const cell = document.createElement("div");
      cell.className = "slot-cell" + (isHour ? " hour-top" : "");
      cell.dataset.date = iso;
      cell.dataset.min = String(mins);

      const workList = workMap.get(iso) || [];
      const isWorking = workList.some(([s, e]) => mins >= s && mins < e);
      if (isWorking) cell.classList.add("working");

      const extList = extMap.get(iso) || [];
      const isExt = extList.some(([s, e]) => mins >= s && mins < e);
      if (isExt) cell.classList.add("ext-busy");

      const dayBookings = bookingsByDate.get(iso) || [];
      const bk = dayBookings.find((b) => mins >= b.start_min && mins < b.end_min);
      if (bk) {
        cell.classList.add("booked");
        cell.dataset.bookingId = String(bk.id);
        if (mins === bk.start_min) {
          const chip = document.createElement("div");
          chip.className = "booking-chip";
          chip.textContent = `${formatTime(bk.start_min)} ${bk.client_name}`;
          cell.appendChild(chip);
        }
      }

      grid.appendChild(cell);
    });
  }
}

// Drag-to-paint logic (mouse + touch via Pointer Events)
const gridEl = document.getElementById("schedule-grid");

function updateSelectionHighlight() {
  const minS = Math.min(adminState.dragStartMin, adminState.dragEndMin);
  const maxE = Math.max(adminState.dragStartMin, adminState.dragEndMin);
  const cls = adminState.paintMode === "work" ? "selecting-work" : "selecting-off";

  gridEl.querySelectorAll(".slot-cell").forEach((cell) => {
    cell.classList.remove("selecting-work", "selecting-off");
    if (cell.dataset.date === adminState.dragDate) {
      const m = Number(cell.dataset.min);
      if (m >= minS && m <= maxE) {
        cell.classList.add(cls);
      }
    }
  });
}

gridEl.addEventListener("pointerdown", (e) => {
  const cell = e.target.closest(".slot-cell");
  if (!cell) return;

  if (cell.dataset.bookingId) {
    openBookingModal(Number(cell.dataset.bookingId));
    return;
  }

  adminState.dragging = true;
  adminState.dragDate = cell.dataset.date;
  adminState.dragStartMin = Number(cell.dataset.min);
  adminState.dragEndMin = Number(cell.dataset.min);
  updateSelectionHighlight();
});

window.addEventListener("pointermove", (e) => {
  if (!adminState.dragging) return;
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const cell = el ? el.closest(".slot-cell") : null;
  if (cell && cell.dataset.date === adminState.dragDate) {
    adminState.dragEndMin = Number(cell.dataset.min);
    updateSelectionHighlight();
  }
});

window.addEventListener("pointerup", async () => {
  if (!adminState.dragging) return;
  adminState.dragging = false;

  const startMin = Math.min(adminState.dragStartMin, adminState.dragEndMin);
  const endMin = Math.max(adminState.dragStartMin, adminState.dragEndMin) + 30;
  const targetDate = adminState.dragDate;
  const isWorking = adminState.paintMode === "work";

  gridEl.querySelectorAll(".slot-cell").forEach((c) => {
    c.classList.remove("selecting-work", "selecting-off");
  });

  await fetch("/api/admin/working-range", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      date: targetDate,
      start_min: startMin,
      end_min: endMin,
      is_working: isWorking,
    }),
  });
  await loadSchedule();
});

// Toolbar controls
document.getElementById("mode-work").addEventListener("click", () => {
  adminState.paintMode = "work";
  document.getElementById("mode-work").className = "mode-btn active-work";
  document.getElementById("mode-off").className = "mode-btn";
});

document.getElementById("mode-off").addEventListener("click", () => {
  adminState.paintMode = "off";
  document.getElementById("mode-off").className = "mode-btn active-off";
  document.getElementById("mode-work").className = "mode-btn";
});

document.getElementById("view-week").addEventListener("click", () => {
  adminState.viewDays = 7;
  adminState.startDate = getMonday(parseIsoDate(adminState.startDate));
  document.getElementById("view-week").className = "mode-btn active-work";
  document.getElementById("view-day").className = "mode-btn";
  loadSchedule();
});

document.getElementById("view-day").addEventListener("click", () => {
  adminState.viewDays = 1;
  document.getElementById("view-day").className = "mode-btn active-work";
  document.getElementById("view-week").className = "mode-btn";
  loadSchedule();
});

document.getElementById("prev-period").addEventListener("click", () => {
  adminState.startDate = addDays(adminState.startDate, -adminState.viewDays);
  loadSchedule();
});

document.getElementById("next-period").addEventListener("click", () => {
  adminState.startDate = addDays(adminState.startDate, adminState.viewDays);
  loadSchedule();
});

document.getElementById("today-btn").addEventListener("click", () => {
  adminState.startDate = adminState.viewDays === 7 ? getMonday(new Date()) : toIsoDate(new Date());
  loadSchedule();
});

// Booking Modal
function openBookingModal(id) {
  const bk = adminState.schedule.bookings.find((b) => b.id === id);
  if (!bk) return;
  adminState.activeBookingId = id;
  const tgHandle = bk.client_telegram.startsWith("@") ? bk.client_telegram.slice(1) : bk.client_telegram;
  document.getElementById("modal-body").innerHTML = `
    <div><strong>Услуга:</strong> ${bk.service_name} (${bk.duration_min} мин)</div>
    <div><strong>Дата и время:</strong> ${formatShortDay(bk.date)}, ${formatTime(bk.start_min)} – ${formatTime(bk.end_min)}</div>
    <div><strong>Стоимость:</strong> ${bk.price_rsd} дин</div>
    <div><strong>Клиент:</strong> ${bk.client_name}</div>
    <div><strong>Телефон:</strong> <a href="tel:${bk.client_phone}" style="color:var(--gold-light);">${bk.client_phone}</a></div>
    <div><strong>Telegram:</strong> <a href="https://t.me/${tgHandle}" target="_blank" style="color:var(--gold-light);">${bk.client_telegram}</a></div>
  `;
  document.getElementById("booking-modal").classList.remove("hidden");
}

document.getElementById("close-modal-btn").addEventListener("click", () => {
  document.getElementById("booking-modal").classList.add("hidden");
});

document.getElementById("cancel-booking-btn").addEventListener("click", async () => {
  if (!adminState.activeBookingId) return;
  await fetch(`/api/admin/bookings/${adminState.activeBookingId}`, { method: "DELETE" });
  document.getElementById("booking-modal").classList.add("hidden");
  await loadSchedule();
});

// Schedule Duplication
async function runDuplicate(payload) {
  const res = await fetch("/api/admin/duplicate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    showBanner("dup-status", data.error || "Ошибка дублирования", true);
    return;
  }
  showBanner(
    "dup-status",
    `Готово! Обновлено дней: ${data.updated_dates}, пропущено: ${data.skipped_dates}.`
  );
  await loadSchedule();
}

document.getElementById("quick-dup-week").addEventListener("click", () => {
  const mon = getMonday(parseIsoDate(adminState.startDate));
  runDuplicate({
    source_start: mon,
    source_days: 7,
    target_start: addDays(mon, 7),
    target_days: 7,
    overwrite: true,
  });
});

document.getElementById("quick-dup-month").addEventListener("click", () => {
  const mon = getMonday(parseIsoDate(adminState.startDate));
  runDuplicate({
    source_start: mon,
    source_days: 7,
    target_start: addDays(mon, 7),
    target_days: 30,
    overwrite: true,
  });
});

document.getElementById("quick-dup-day-week").addEventListener("click", () => {
  runDuplicate({
    source_start: adminState.startDate,
    source_days: 1,
    target_start: addDays(adminState.startDate, 1),
    target_days: 7,
    overwrite: true,
  });
});

document.getElementById("dup-form").addEventListener("submit", (e) => {
  e.preventDefault();
  runDuplicate({
    source_start: document.getElementById("dup-src-start").value,
    source_days: Number(document.getElementById("dup-src-days").value),
    target_start: document.getElementById("dup-tgt-start").value,
    target_days: Number(document.getElementById("dup-tgt-days").value),
    overwrite: document.getElementById("dup-overwrite").checked,
  });
});

// Calendar Sync
async function loadSyncSettings() {
  const res = await fetch("/api/admin/sync-settings");
  const data = await res.json();
  const feedUrl = `${window.location.origin}/api/calendar/feed.ics?token=${data.feed_token}`;
  document.getElementById("feed-url-input").value = feedUrl;
  document.getElementById("webcal-btn").href = feedUrl.replace(/^https?:\/\//, "webcal://");
  document.getElementById("ext-ical-url").value = data.external_ical_url || "";
  document.getElementById("last-sync-label").textContent = data.last_ical_sync
    ? `Последняя синхронизация: ${new Date(data.last_ical_sync).toLocaleString("ru-RU")}`
    : "";
}

document.getElementById("copy-feed-btn").addEventListener("click", async () => {
  const val = document.getElementById("feed-url-input").value;
  await navigator.clipboard.writeText(val);
  showBanner("sync-status", "Ссылка скопирована! Вставьте её в Apple или Google Календарь.");
});

document.getElementById("regen-token-btn").addEventListener("click", async () => {
  await fetch("/api/admin/regenerate-token", { method: "POST" });
  await loadSyncSettings();
  showBanner("sync-status", "Секретная ссылка обновлена.");
});

document.getElementById("sync-ical-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const url = document.getElementById("ext-ical-url").value.trim();
  const res = await fetch("/api/admin/sync-ical", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ external_ical_url: url }),
  });
  const data = await res.json();
  if (!res.ok) {
    showBanner("sync-status", data.error || "Ошибка синхронизации", true);
    return;
  }
  showBanner("sync-status", `Синхронизировано занятых интервалов: ${data.synced_segments}`);
  await loadSyncSettings();
  await loadSchedule();
});

// Settings: Change PIN
document.getElementById("pin-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const pin = document.getElementById("new-pin").value;
  const res = await fetch("/api/admin/pin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin }),
  });
  const data = await res.json();
  if (!res.ok) {
    showBanner("pin-status", data.error || "Ошибка", true);
    return;
  }
  document.getElementById("new-pin").value = "";
  showBanner("pin-status", "PIN-код успешно изменён!");
});

// Report
let reportInitialized = false;

function formatPriceRsd(val) {
  return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " дин";
}

function initReportDefaults() {
  if (!reportInitialized) {
    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    document.getElementById("rep-start").value = toIsoDate(firstOfMonth);
    document.getElementById("rep-end").value = toIsoDate(lastOfMonth);
    reportInitialized = true;
  }
  loadReport();
}

async function loadReport() {
  const start = document.getElementById("rep-start").value;
  const end = document.getElementById("rep-end").value;
  if (!start || !end) return;

  const res = await fetch(`/api/admin/report?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`);
  if (res.status === 401) return checkAuth();
  const data = await res.json();

  document.getElementById("report-results").classList.remove("hidden");
  document.getElementById("rep-total-count").textContent = data.count || 0;
  document.getElementById("rep-total-sum").textContent = formatPriceRsd(data.total_rsd || 0);
  document.getElementById("rep-tfoot-sum").textContent = formatPriceRsd(data.total_rsd || 0);

  const exportBtn = document.getElementById("rep-export-btn");
  exportBtn.href = `/api/admin/report.csv?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
  exportBtn.classList.remove("hidden");

  const tbody = document.getElementById("rep-tbody");
  tbody.innerHTML = "";
  const items = data.bookings || [];
  if (items.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--cream-muted); padding:18px;">За выбранный период записей не найдено.</td></tr>`;
    return;
  }

  items.forEach((b) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${formatShortDay(b.date)}</td>
      <td>${formatTime(b.start_min)} – ${formatTime(b.end_min)}</td>
      <td>
        <strong>${b.client_name}</strong><br/>
        <span style="font-size:0.75rem; color:var(--cream-muted);">${b.client_phone} · ${b.client_telegram}</span>
      </td>
      <td>${b.service_name}</td>
      <td style="white-space:nowrap; font-weight:700; color:var(--gold-light);">${formatPriceRsd(b.price_rsd)}</td>
    `;
    tbody.appendChild(tr);
  });
}

document.getElementById("report-form").addEventListener("submit", (e) => {
  e.preventDefault();
  loadReport();
});

document.getElementById("rep-today").addEventListener("click", () => {
  const iso = toIsoDate(new Date());
  document.getElementById("rep-start").value = iso;
  document.getElementById("rep-end").value = iso;
  loadReport();
});

document.getElementById("rep-week").addEventListener("click", () => {
  const mon = getMonday(new Date());
  document.getElementById("rep-start").value = mon;
  document.getElementById("rep-end").value = addDays(mon, 6);
  loadReport();
});

document.getElementById("rep-month").addEventListener("click", () => {
  const now = new Date();
  document.getElementById("rep-start").value = toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1));
  document.getElementById("rep-end").value = toIsoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0));
  loadReport();
});

checkAuth();
