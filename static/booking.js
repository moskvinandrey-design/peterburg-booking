const state = {
  services: [],
  selectedService: null,
  viewYear: new Date().getFullYear(),
  viewMonth: new Date().getMonth() + 1,
  availableDays: {},
  selectedDate: null,
  selectedStartMin: null,
  step: 1,
};

const MONTH_NAMES = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
];

function formatDuration(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} мин`;
  const hLabel = h === 1 ? "час" : (h >= 2 && h <= 4 ? "часа" : "часов");
  if (m === 0) return `${h} ${hLabel}`;
  return `${h} ${hLabel} ${m} мин`;
}

function formatPrice(rsd) {
  return rsd.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " дин";
}

function formatTime(mins) {
  const h = String(Math.floor(mins / 60)).padStart(2, "0");
  const m = String(mins % 60).padStart(2, "0");
  return `${h}:${m}`;
}

function formatDateRu(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("ru-RU", { day: "numeric", month: "long", weekday: "short" });
}

function setStep(step) {
  state.step = step;
  for (let i = 1; i <= 4; i++) {
    document.getElementById(`step-${i}`).classList.toggle("hidden", i !== step);
  }
  document.querySelectorAll(".step-pill").forEach((el) => {
    const s = Number(el.dataset.step);
    el.classList.remove("active", "done");
    if (s === step) el.classList.add("active");
    else if (s < step && step <= 3) el.classList.add("done");
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".step-pill").forEach((el) => {
  el.addEventListener("click", () => {
    const target = Number(el.dataset.step);
    if (target < state.step && state.step <= 3) {
      setStep(target);
    }
  });
});

async function loadServices() {
  const res = await fetch("/api/services");
  const data = await res.json();
  state.services = data.services || [];
  renderServices();
}

function renderServices() {
  const container = document.getElementById("services-container");
  container.innerHTML = "";
  const categories = [...new Set(state.services.map((s) => s.category))];

  categories.forEach((cat) => {
    const divider = document.createElement("div");
    divider.className = "category-divider";
    divider.innerHTML = `<span class="category-title">${cat}</span>`;
    container.appendChild(divider);

    const list = document.createElement("div");
    list.className = "service-list";

    state.services
      .filter((s) => s.category === cat)
      .forEach((srv) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "service-card";
        card.innerHTML = `
          <div class="service-top">
            <div>
              <div class="service-name">${srv.name}</div>
              ${srv.subtitle ? `<div class="service-subtitle">${srv.subtitle}</div>` : ""}
            </div>
            <div class="service-badges">
              <span class="duration-badge">🕒 ${formatDuration(srv.duration_min)}</span>
              <span class="price-badge">${formatPrice(srv.price_rsd)}</span>
            </div>
          </div>
          ${srv.description ? `<div class="service-desc">${srv.description}</div>` : ""}
        `;
        card.addEventListener("click", () => selectService(srv));
        list.appendChild(card);
      });

    container.appendChild(list);
  });
}

async function selectService(srv) {
  state.selectedService = srv;
  state.selectedDate = null;
  state.selectedStartMin = null;
  const now = new Date();
  state.viewYear = now.getFullYear();
  state.viewMonth = now.getMonth() + 1;

  document.getElementById("summary-step-2").innerHTML = `
    <div>
      <strong>${srv.name}</strong><br/>
      <span style="color: var(--cream-muted); font-size:0.8rem;">🕒 ${formatDuration(srv.duration_min)}</span>
    </div>
    <span class="price-badge">${formatPrice(srv.price_rsd)}</span>
  `;
  document.getElementById("slots-section").classList.add("hidden");
  setStep(2);
  await loadMonthAvailability();
}

async function loadMonthAvailability() {
  const { selectedService, viewYear, viewMonth } = state;
  if (!selectedService) return;
  document.getElementById("cal-month-label").textContent = `${MONTH_NAMES[viewMonth - 1]} ${viewYear}`;
  const grid = document.getElementById("cal-grid");
  grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:20px; color:var(--cream-muted);">Проверка свободных окон...</div>`;

  const res = await fetch(
    `/api/availability/month?service_id=${selectedService.id}&year=${viewYear}&month=${viewMonth}`
  );
  const data = await res.json();
  state.availableDays = data.days || {};
  renderCalendar();
}

function renderCalendar() {
  const grid = document.getElementById("cal-grid");
  grid.innerHTML = "";
  const { viewYear, viewMonth, availableDays, selectedDate } = state;

  const firstDay = new Date(viewYear, viewMonth - 1, 1);
  // Monday=0 .. Sunday=6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();

  for (let i = 0; i < startOffset; i++) {
    const empty = document.createElement("div");
    empty.className = "cal-day empty";
    grid.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const iso = `${viewYear}-${String(viewMonth).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const slotsCount = availableDays[iso] || 0;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cal-day";
    btn.innerHTML = `<span>${day}</span>${slotsCount > 0 ? '<span class="cal-dot"></span>' : ""}`;

    if (slotsCount > 0) {
      btn.classList.add("available");
      if (iso === selectedDate) btn.classList.add("selected");
      btn.addEventListener("click", () => selectDate(iso));
    } else {
      btn.disabled = true;
    }
    grid.appendChild(btn);
  }
}

async function selectDate(isoDate) {
  state.selectedDate = isoDate;
  renderCalendar();

  const slotsSection = document.getElementById("slots-section");
  const slotsGrid = document.getElementById("slots-grid");
  document.getElementById("slots-title").textContent = `Свободные окна на ${formatDateRu(isoDate)}:`;
  slotsSection.classList.remove("hidden");
  slotsGrid.innerHTML = `<div style="grid-column:1/-1; color:var(--cream-muted); font-size:0.85rem;">Загрузка...</div>`;

  const res = await fetch(
    `/api/availability/day?service_id=${state.selectedService.id}&date=${isoDate}`
  );
  const data = await res.json();
  const slots = data.slots || [];

  if (slots.length === 0) {
    slotsGrid.innerHTML = `<div style="grid-column:1/-1; color:var(--cream-muted);">На этот день свободных окон не осталось.</div>`;
    return;
  }

  slotsGrid.innerHTML = "";
  slots.forEach((mins) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "slot-btn";
    btn.textContent = formatTime(mins);
    btn.addEventListener("click", () => selectSlot(mins));
    slotsGrid.appendChild(btn);
  });
}

function selectSlot(startMin) {
  state.selectedStartMin = startMin;
  const srv = state.selectedService;
  document.getElementById("booking-error").classList.add("hidden");
  document.getElementById("summary-step-3").innerHTML = `
    <div>
      <strong>${srv.name}</strong><br/>
      <span style="color: var(--gold-light);">📅 ${formatDateRu(state.selectedDate)} в ${formatTime(startMin)}</span>
      <span style="color: var(--cream-muted); font-size:0.8rem;"> (${formatDuration(srv.duration_min)})</span>
    </div>
    <span class="price-badge">${formatPrice(srv.price_rsd)}</span>
  `;
  setStep(3);
}

document.getElementById("back-to-services").addEventListener("click", () => setStep(1));
document.getElementById("back-to-calendar").addEventListener("click", () => setStep(2));

document.getElementById("prev-month").addEventListener("click", async () => {
  state.viewMonth -= 1;
  if (state.viewMonth < 1) {
    state.viewMonth = 12;
    state.viewYear -= 1;
  }
  await loadMonthAvailability();
});

document.getElementById("next-month").addEventListener("click", async () => {
  state.viewMonth += 1;
  if (state.viewMonth > 12) {
    state.viewMonth = 1;
    state.viewYear += 1;
  }
  await loadMonthAvailability();
});

document.getElementById("booking-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = document.getElementById("booking-error");
  errEl.classList.add("hidden");
  const submitBtn = document.getElementById("submit-booking");
  submitBtn.disabled = true;

  try {
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: state.selectedService.id,
        date: state.selectedDate,
        start_min: state.selectedStartMin,
        client_name: document.getElementById("client-name").value,
        client_phone: document.getElementById("client-phone").value,
        client_telegram: document.getElementById("client-telegram").value,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      errEl.textContent = data.error || "Не удалось создать запись";
      errEl.classList.remove("hidden");
      return;
    }

    const bk = data.booking;
    document.getElementById("confirmation-details").innerHTML = `
      <div><strong>Услуга:</strong> ${bk.service_name}</div>
      <div><strong>Дата и время:</strong> ${formatDateRu(bk.date)}, ${formatTime(bk.start_min)} – ${formatTime(bk.end_min)}</div>
      <div><strong>Стоимость:</strong> ${formatPrice(bk.price_rsd)}</div>
      <div><strong>Имя:</strong> ${bk.client_name}</div>
      <div><strong>Телефон:</strong> ${bk.client_phone}</div>
      <div><strong>Telegram:</strong> ${bk.client_telegram}</div>
      <div><strong>Адрес:</strong> Браће Радић 12, Суботица</div>
    `;

    document.getElementById("download-ics-btn").href = data.ics_url;

    // Build Google Calendar quick-add link
    const [y, m, d] = bk.date.split("-");
    const sh = String(Math.floor(bk.start_min / 60)).padStart(2, "0");
    const sm = String(bk.start_min % 60).padStart(2, "0");
    const eh = String(Math.floor(bk.end_min / 60)).padStart(2, "0");
    const em = String(bk.end_min % 60).padStart(2, "0");
    const datesParam = `${y}${m}${d}T${sh}${sm}00/${y}${m}${d}T${eh}${em}00`;
    const gcalUrl = new URL("https://calendar.google.com/calendar/render");
    gcalUrl.searchParams.set("action", "TEMPLATE");
    gcalUrl.searchParams.set("text", `Стрижка: ${bk.service_name} — Peterburg`);
    gcalUrl.searchParams.set("dates", datesParam);
    gcalUrl.searchParams.set("location", "Peterburg — Butik za šišanje, Braće Radić 12, Subotica");
    gcalUrl.searchParams.set("details", `Стоимость: ${formatPrice(bk.price_rsd)}`);
    gcalUrl.searchParams.set("ctz", "Europe/Belgrade");
    document.getElementById("google-cal-btn").href = gcalUrl.toString();

    setStep(4);
  } catch (err) {
    errEl.textContent = "Ошибка сети. Попробуйте ещё раз.";
    errEl.classList.remove("hidden");
  } finally {
    submitBtn.disabled = false;
  }
});

document.getElementById("new-booking-btn").addEventListener("click", () => {
  document.getElementById("booking-form").reset();
  setStep(1);
});

loadServices();
