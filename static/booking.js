const LANG = window.INITIAL_LANG || "ru";

const I18N = {
  ru: {
    locale: "ru-RU",
    currency: "дин",
    months: [
      "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
      "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
    ],
    checkingSlots: "Проверка свободных окон...",
    loading: "Загрузка...",
    slotsForDate: (d) => `Свободные окна на ${d}:`,
    noSlots: "На этот день свободных окон не осталось.",
    atTime: "в",
    bookingFailed: "Не удалось создать запись",
    networkError: "Ошибка сети. Попробуйте ещё раз.",
    lblService: "Услуга",
    lblDateTime: "Дата и время",
    lblPrice: "Стоимость",
    lblName: "Имя",
    lblPhone: "Телефон",
    lblTelegram: "Telegram",
    lblAddress: "Адрес",
    addressVal: "Браће Радић 12, Суботица",
    gcalTitle: (s) => `Стрижка: ${s} — Peterburg`,
    gcalDetails: (p) => `Стоимость: ${p}`,
    formatDuration: (mins) => {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      if (h === 0) return `${m} мин`;
      const hLabel = h === 1 ? "час" : (h >= 2 && h <= 4 ? "часа" : "часов");
      return m === 0 ? `${h} ${hLabel}` : `${h} ${hLabel} ${m} мин`;
    },
    services: {}
  },
  en: {
    locale: "en-US",
    currency: "RSD",
    months: [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ],
    checkingSlots: "Checking available slots...",
    loading: "Loading...",
    slotsForDate: (d) => `Available slots on ${d}:`,
    noSlots: "No available slots left for this day.",
    atTime: "at",
    bookingFailed: "Could not complete booking",
    networkError: "Network error. Please try again.",
    lblService: "Service",
    lblDateTime: "Date & Time",
    lblPrice: "Price",
    lblName: "Name",
    lblPhone: "Phone",
    lblTelegram: "Telegram",
    lblAddress: "Address",
    addressVal: "Braće Radić 12, Subotica",
    gcalTitle: (s) => `Haircut: ${s} — Peterburg`,
    gcalDetails: (p) => `Price: ${p}`,
    formatDuration: (mins) => {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      if (h === 0) return `${m} min`;
      return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
    },
    services: {
      1: {
        category: "MEN'S HAIRCUTS",
        name: "Men's Haircut",
        subtitle: "(from classic to short)",
        description: "Performed using scissors, razor blade, and various clippers. Includes hair wash before and after the haircut, plus styling with paste/clay."
      },
      2: {
        category: "MEN'S HAIRCUTS",
        name: "Men's Long Haircut",
        subtitle: "",
        description: "Performed using scissors, razor blade, and various clippers. Includes hair wash before and after the haircut, plus styling with paste/clay."
      },
      3: {
        category: "MEN'S HAIRCUTS",
        name: "Beard Shaping",
        subtitle: "",
        description: ""
      },
      4: {
        category: "MEN'S HAIRCUTS",
        name: "Combo: Men's Haircut + Beard Shaping",
        subtitle: "",
        description: ""
      },
      5: {
        category: "MEN'S HAIRCUTS",
        name: "Combo: Men's Long Haircut + Beard Shaping",
        subtitle: "",
        description: ""
      },
      6: {
        category: "WOMEN'S HAIRCUTS",
        name: "Women's Haircut",
        subtitle: "(Pinterest reference recreation)",
        description: "Performed using scissors and a razor blade. Includes hair wash before and after the haircut and blow-dry shaping."
      },
      7: {
        category: "WOMEN'S HAIRCUTS",
        name: "Men's-Style Haircut for Women",
        subtitle: "",
        description: "Performed using scissors, razor blade, and various clippers. I will help you choose and adapt a men's haircut to suit female head proportions. Includes hair wash before and after, plus styling with professional products."
      },
      8: {
        category: "WOMEN'S HAIRCUTS",
        name: "Bangs Trim",
        subtitle: "",
        description: ""
      },
      9: {
        category: "WOMEN'S HAIRCUTS",
        name: 'Women\'s Haircut "I Don\'t Know What I Want"',
        subtitle: "",
        description: "30 min consultation + 1 hr 30 min haircut. Haircut selection based on face shape, hair type, and cranial bone structure. A shape crafted for the best version of you."
      },
      10: {
        category: "CARE & SPA",
        name: "Scalp Peeling & Head Massage",
        subtitle: "",
        description: "A relaxing therapeutic SPA care and massage treatment aimed at solving scalp and hair issues and improving your emotional state. Performed with professional cosmetics. Relieves headaches and muscle tension, improves skin tone, normalizes sebaceous glands, stimulates blood circulation, provides a lifting and anti-aging effect, and helps prevent hair loss while stimulating growth."
      }
    }
  },
  sr: {
    locale: "sr-Latn-RS",
    currency: "din",
    months: [
      "Januar", "Februar", "Mart", "April", "Maj", "Jun",
      "Jul", "Avgust", "Septembar", "Oktobar", "Novembar", "Decembar"
    ],
    checkingSlots: "Provera slobodnih termina...",
    loading: "Učitavanje...",
    slotsForDate: (d) => `Slobodni termini za ${d}:`,
    noSlots: "Za ovaj dan više nema slobodnih termina.",
    atTime: "u",
    bookingFailed: "Nije moguće završiti zakazivanje",
    networkError: "Greška mreže. Pokušajte ponovo.",
    lblService: "Usluga",
    lblDateTime: "Datum i vreme",
    lblPrice: "Cena",
    lblName: "Ime",
    lblPhone: "Telefon",
    lblTelegram: "Telegram",
    lblAddress: "Adresa",
    addressVal: "Braće Radić 12, Subotica",
    gcalTitle: (s) => `Šišanje: ${s} — Peterburg`,
    gcalDetails: (p) => `Cena: ${p}`,
    formatDuration: (mins) => {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      if (h === 0) return `${m} min`;
      const hLabel = h === 1 ? "sat" : "sata";
      return m === 0 ? `${h} ${hLabel}` : `${h} ${hLabel} ${m} min`;
    },
    services: {
      1: {
        category: "MUŠKO ŠIŠANJE",
        name: "Muško šišanje",
        subtitle: "(od klasike do kratkog)",
        description: "Šišanje se izvodi makazama, britvom i različitim mašinicama. Usluga uključuje pranje kose pre i posle šišanja, kao i stilizovanje pastom/glinom."
      },
      2: {
        category: "MUŠKO ŠIŠANJE",
        name: "Muško duže šišanje",
        subtitle: "",
        description: "Šišanje se izvodi makazama, britvom i različitim mašinicama. Usluga uključuje pranje kose pre i posle šišanja, kao i stilizovanje pastom/glinom."
      },
      3: {
        category: "MUŠKO ŠIŠANJE",
        name: "Oblikovanje brade",
        subtitle: "",
        description: ""
      },
      4: {
        category: "MUŠKO ŠIŠANJE",
        name: "Komplet: Muško šišanje + oblikovanje brade",
        subtitle: "",
        description: ""
      },
      5: {
        category: "MUŠKO ŠIŠANJE",
        name: "Komplet: Muško duže šišanje + oblikovanje brade",
        subtitle: "",
        description: ""
      },
      6: {
        category: "ŽENSKO ŠIŠANJE",
        name: "Žensko šišanje",
        subtitle: "(po referenci sa Pinteresta)",
        description: "Šišanje se izvodi makazama i britvom. Usluga uključuje pranje kose pre i posle šišanja i feniranje po formi."
      },
      7: {
        category: "ŽENSKO ŠIŠANJE",
        name: "Muški stil šišanja za žene",
        subtitle: "",
        description: "Šišanje se izvodi makazama, britvom i različitim mašinicama. Pomoći ću vam da odaberete i prilagodite mušku frizuru karakteristikama ženske glave. Usluga uključuje pranje kose pre i posle šišanja i stilizovanje profesionalnim preparatima."
      },
      8: {
        category: "ŽENSKO ŠIŠANJE",
        name: "Šišanje šiški",
        subtitle: "",
        description: ""
      },
      9: {
        category: "ŽENSKO ŠIŠANJE",
        name: "Žensko šišanje „Ne znam šta želim“",
        subtitle: "",
        description: "Konsultacija 30 min + šišanje 1 sat 30 min. Odabir frizure prema obliku lica, tipu kose i strukturi glave. Forma šišanja za najbolju verziju vas."
      },
      10: {
        category: "NEGA & SPA",
        name: "Piling i masaža glave",
        subtitle: "",
        description: "Opuštajući terapeutski SPA tretman nege i masaže, usmeren na rešavanje problema kože glave i kose i poboljšanje opšteg stanja. Radi se profesionalnom kozmetikom. Ublažava glavobolje i mišićne spazme, poboljšava tonus kože, normalizuje rad lojnih žlezda, podstiče cirkulaciju, ima lifting i anti-age efekat, rešava problem opadanja kose i stimuliše njen rast."
      }
    }
  }
};

const T = I18N[LANG] || I18N.ru;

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

function localizeService(srv) {
  const tr = T.services && T.services[srv.id];
  if (!tr) return srv;
  return {
    ...srv,
    category: tr.category,
    name: tr.name,
    subtitle: tr.subtitle,
    description: tr.description,
  };
}

function formatDuration(mins) {
  return T.formatDuration(mins);
}

function formatPrice(rsd) {
  return rsd.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " " + T.currency;
}

function formatTime(mins) {
  const h = String(Math.floor(mins / 60)).padStart(2, "0");
  const m = String(mins % 60).padStart(2, "0");
  return `${h}:${m}`;
}

function formatDateLocal(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(T.locale, { day: "numeric", month: "long", weekday: "short" });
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
  state.services = (data.services || []).map(localizeService);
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
  document.getElementById("cal-month-label").textContent = `${T.months[viewMonth - 1]} ${viewYear}`;
  const grid = document.getElementById("cal-grid");
  grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:20px; color:var(--cream-muted);">${T.checkingSlots}</div>`;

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
  document.getElementById("slots-title").textContent = T.slotsForDate(formatDateLocal(isoDate));
  slotsSection.classList.remove("hidden");
  slotsGrid.innerHTML = `<div style="grid-column:1/-1; color:var(--cream-muted); font-size:0.85rem;">${T.loading}</div>`;

  const res = await fetch(
    `/api/availability/day?service_id=${state.selectedService.id}&date=${isoDate}`
  );
  const data = await res.json();
  const slots = data.slots || [];

  if (slots.length === 0) {
    slotsGrid.innerHTML = `<div style="grid-column:1/-1; color:var(--cream-muted);">${T.noSlots}</div>`;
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
      <span style="color: var(--gold-light);">📅 ${formatDateLocal(state.selectedDate)} ${T.atTime} ${formatTime(startMin)}</span>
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
        marketing_opt_in: Boolean(document.getElementById("marketing-opt-in")?.checked),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      errEl.textContent = data.error || T.bookingFailed;
      errEl.classList.remove("hidden");
      return;
    }

    const bk = data.booking;
    const srvTitle = state.selectedService ? state.selectedService.name : bk.service_name;
    document.getElementById("confirmation-details").innerHTML = `
      <div><strong>${T.lblService}:</strong> ${srvTitle}</div>
      <div><strong>${T.lblDateTime}:</strong> ${formatDateLocal(bk.date)}, ${formatTime(bk.start_min)} – ${formatTime(bk.end_min)}</div>
      <div><strong>${T.lblPrice}:</strong> ${formatPrice(bk.price_rsd)}</div>
      <div><strong>${T.lblName}:</strong> ${bk.client_name}</div>
      <div><strong>${T.lblPhone}:</strong> ${bk.client_phone}</div>
      <div><strong>${T.lblTelegram}:</strong> ${bk.client_telegram}</div>
      <div><strong>${T.lblAddress}:</strong> ${T.addressVal}</div>
    `;

    document.getElementById("download-ics-btn").href = data.ics_url;

    const [y, m, d] = bk.date.split("-");
    const sh = String(Math.floor(bk.start_min / 60)).padStart(2, "0");
    const sm = String(bk.start_min % 60).padStart(2, "0");
    const eh = String(Math.floor(bk.end_min / 60)).padStart(2, "0");
    const em = String(bk.end_min % 60).padStart(2, "0");
    const datesParam = `${y}${m}${d}T${sh}${sm}00/${y}${m}${d}T${eh}${em}00`;
    const gcalUrl = new URL("https://calendar.google.com/calendar/render");
    gcalUrl.searchParams.set("action", "TEMPLATE");
    gcalUrl.searchParams.set("text", T.gcalTitle(srvTitle));
    gcalUrl.searchParams.set("dates", datesParam);
    gcalUrl.searchParams.set("location", "Peterburg — Butik za šišanje, Braće Radić 12, Subotica");
    gcalUrl.searchParams.set("details", T.gcalDetails(formatPrice(bk.price_rsd)));
    gcalUrl.searchParams.set("ctz", "Europe/Belgrade");
    document.getElementById("google-cal-btn").href = gcalUrl.toString();

    setStep(4);
  } catch (err) {
    errEl.textContent = T.networkError;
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
