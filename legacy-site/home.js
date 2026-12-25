/* Homepage: motion and the booking panel. Rates here must match lib/package-data.ts. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Heading words ---------- */
  $$("[data-words]").forEach((h) => {
    const words = h.textContent.trim().split(/\s+/);
    h.textContent = "";
    words.forEach((w, i) => {
      const box = document.createElement("span");
      const inner = document.createElement("span");
      box.className = "tv-w";
      inner.style.setProperty("--i", i);
      inner.textContent = w;
      box.append(inner);
      h.append(box, " ");
    });
  });

  /* ---------- Fades. Something that drops back below the screen fades out, and in again later. ---------- */
  const fades = $$("[data-fade], [data-words]");
  const io = new IntersectionObserver((list) => list.forEach((e) => {
    if (e.isIntersecting) e.target.classList.add("in");
    else if (e.boundingClientRect.top > innerHeight) e.target.classList.remove("in");
  }), { rootMargin: "80px 80px -7% 80px" });
  fades.forEach((el) => io.observe(el));

  /* ---------- Hero: video and depth ---------- */
  const stage = $(".tv-stage");
  const video = $(".tv-screen video");
  if (calm) { video.removeAttribute("autoplay"); video.pause(); }
  else {
    new IntersectionObserver(([e]) => { if (e.isIntersecting) video.play().catch(() => {}); else video.pause(); }).observe(video);
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      stage.addEventListener("pointermove", (e) => {
        const b = stage.getBoundingClientRect();
        goal.y = ((e.clientX - b.left) / b.width - 0.5) * 5;
        goal.x = ((e.clientY - b.top) / b.height - 0.5) * -3.5;
        tick();
      });
      stage.addEventListener("pointerleave", () => { goal.x = goal.y = 0; tick(); });
    }
  }
  const goal = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  let running = false;
  const pics = $$("[data-depth]");
  function frame() {
    now.x += (goal.x - now.x) * 0.08;
    now.y += (goal.y - now.y) * 0.08;
    const gone = Math.min(1, Math.max(0, scrollY / stage.offsetHeight));
    stage.style.setProperty("--rx", (now.x + gone * 7).toFixed(3));
    stage.style.setProperty("--ry", now.y.toFixed(3));
    stage.style.setProperty("--sc", (1 - gone * 0.08).toFixed(4));
    pics.forEach((p) => {
      const b = p.getBoundingClientRect();
      if (b.bottom < -100 || b.top > innerHeight + 100) return;
      p.style.setProperty("--py", Math.min(1, Math.max(0, (innerHeight - b.top) / (innerHeight + b.height))).toFixed(3));
    });
    if (Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) > 0.01) requestAnimationFrame(frame);
    else running = false;
  }
  function tick() { if (!running && !calm) { running = true; requestAnimationFrame(frame); } }
  addEventListener("scroll", tick, { passive: true });
  addEventListener("resize", tick);
  tick();

  /* ---------- Garden sound ---------- */
  const sound = $(".tv-sound");
  let audio;
  sound.addEventListener("click", () => {
    audio = audio || Object.assign(new Audio("assets/ambient.mp3"), { loop: true, volume: 0.5 });
    const play = audio.paused;
    if (play) audio.play().catch(() => {}); else audio.pause();
    sound.setAttribute("aria-pressed", String(play));
    sound.setAttribute("aria-label", play ? "Turn garden sound off" : "Turn garden sound on");
  });

  /* ---------- Horizontal auto scroll. Still swipes by hand; rests while touched, hovered or focused. ---------- */
  $$(".tv-auto").forEach((box) => {
    const track = $(".tv-track", box);
    const set = $(".tv-set", track);
    const back = box.dataset.dir === "right";
    if (calm) return;
    for (let i = 0; i < 2; i++) {
      const copy = set.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      track.append(copy);
    }
    let pos = 0, held = false, seen = false, last = 0, timer;
    const hold = () => { held = true; clearTimeout(timer); };
    const free = (wait) => { clearTimeout(timer); timer = setTimeout(() => { pos = box.scrollLeft; held = false; }, wait); };
    box.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hold(); });
    box.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") free(150); });
    box.addEventListener("touchstart", hold, { passive: true });
    box.addEventListener("touchend", () => free(1600), { passive: true });
    box.addEventListener("touchcancel", () => free(1600), { passive: true });
    box.addEventListener("wheel", (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { hold(); free(900); } }, { passive: true });
    box.addEventListener("focusin", hold);
    box.addEventListener("focusout", () => free(150));
    const move = (t) => {
      if (!seen) return;
      const w = set.offsetWidth;
      const dt = Math.min(50, t - last);
      last = t;
      if (!held && w) {
        pos += (back ? -1 : 1) * dt * 0.04;
        if (pos >= w * 2) pos -= w;
        if (pos < 1) pos += w;
        box.scrollLeft = pos;
      }
      requestAnimationFrame(move);
    };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !seen) { seen = true; last = performance.now(); requestAnimationFrame(move); }
      seen = e.isIntersecting;
    }).observe(box);
  });

  /* ---------- FAQ ---------- */
  $$(".tv-q button").forEach((b) => b.addEventListener("click", () => {
    const open = b.closest(".tv-q").classList.toggle("is-open");
    b.setAttribute("aria-expanded", String(open));
  }));

  /* ================= Booking ================= */
  const PHONE = "94770682366";
  const USD = 308;
  const RATES = {
    Araliya: { "day-package": 12500, "night-package": 15500, "day-night-package": 26000 },
    Olu: { "day-package": 13500, "night-package": 16500, "day-night-package": 28000 },
  };
  const NAMES = { "day-package": "Day", "night-package": "Night", "day-night-package": "Day & Night" };
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const book = $(".tv-book");
  const wash = $(".tv-wash");
  const form = $(".tv-form");
  const formEl = $("#tv-form");
  const err = $(".tv-err");
  const go = $("#tv-continue");
  const totalEl = $(".tv-total");
  const dock = $(".tv-dock");

  /* Today in Sri Lanka, whatever the visitor's own time zone */
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const add = (iso, n) => new Date(Date.parse(iso + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  const lkr = (n) => "LKR " + Math.round(n).toLocaleString("en-US");
  const pretty = (iso) => `${+iso.slice(8)} ${MONTHS[+iso.slice(5, 7) - 1]}`;
  const lastDay = add(today, 540);

  const s = { villa: "Araliya", pkg: "night-package", timing: "A", nights: 1, both: false, date: "", y: +today.slice(0, 4), m: +today.slice(5, 7) - 1 };
  const taken = { Araliya: null, Olu: null };

  const other = () => (s.villa === "Araliya" ? "Olu" : "Araliya");
  const isDay = () => s.pkg === "day-package";
  const nights = () => (isDay() ? 1 : s.nights);
  const price = () => (RATES[s.villa][s.pkg] + (s.both ? RATES[other()][s.pkg] : 0)) * nights();
  const villas = () => (s.both ? [s.villa, other()] : [s.villa]);
  /* A day visit leaves the evening free, so it only blocks stays that start in the daytime */
  const daytime = () => isDay() || (s.pkg === "day-night-package" && s.timing === "A");
  const isTaken = (d) => villas().some((v) => taken[v] && (taken[v].has(d) || (daytime() && taken[v].visits.has(d))));
  const stayFree = (d) => { for (let i = 0; i < nights(); i++) if (isTaken(add(d, i))) return false; return true; };
  const label = () => (s.both ? "Both villas" : "Villa " + s.villa);

  async function load(v, fresh) {
    try {
      const r = await fetch(`/api/calendar/availability?villa=${v}${fresh ? "&t=" + Date.now() : ""}`);
      if (!r.ok) throw new Error(String(r.status));
      const data = await r.json();
      taken[v] = new Set(data.blockedDates || []);
      taken[v].visits = new Set(data.dayVisits || []);
    } catch { taken[v] = null; }
    render();
  }

  let shown = price(), raf;
  function roll(to) {
    cancelAnimationFrame(raf);
    if (calm || shown === to) { shown = to; totalEl.textContent = lkr(to); return; }
    const from = shown, t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 550));
      shown = from + (to - from) * (1 - Math.pow(1 - k, 3));
      totalEl.textContent = lkr(k === 1 ? to : Math.round(shown / 100) * 100);
      if (k < 1) raf = requestAnimationFrame(step); else shown = to;
    };
    raf = requestAnimationFrame(step);
  }

  function calendar(dir) {
    const grid = $(".tv-days");
    const mm = String(s.m + 1).padStart(2, "0");
    const first = (new Date(Date.UTC(s.y, s.m, 1)).getUTCDay() + 6) % 7;
    const count = new Date(Date.UTC(s.y, s.m + 1, 0)).getUTCDate();
    $("#tv-month").textContent = `${MONTHS[s.m]} ${s.y}`;
    const active = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.d : "";
    grid.textContent = "";
    for (let n = 1; n <= count; n++) {
      const iso = `${s.y}-${mm}-${String(n).padStart(2, "0")}`;
      const b = document.createElement("button");
      const full = isTaken(iso);
      b.type = "button";
      b.className = "tv-day" + (full ? " taken" : "");
      b.textContent = n;
      b.dataset.d = iso;
      b.disabled = full || iso < today || iso > lastDay;
      b.setAttribute("aria-label", pretty(iso) + (full ? ", booked" : ""));
      if (n === 1) b.style.gridColumnStart = first + 1;
      const on = s.date && iso >= s.date && iso < add(s.date, nights());
      if (on) b.classList.add("on");
      b.setAttribute("aria-pressed", String(Boolean(on)));
      grid.append(b);
      if (iso === active) b.focus({ preventScroll: true });
    }
    $("#tv-prev").disabled = `${s.y}-${mm}` <= today.slice(0, 7);
    $("#tv-next").disabled = `${s.y}-${mm}` >= lastDay.slice(0, 7);
    if (dir) { grid.classList.remove("next", "prev"); void grid.offsetWidth; grid.classList.add(dir); }
    $(".tv-cal-note").textContent = villas().some((v) => !taken[v])
      ? "We will confirm the date with you on WhatsApp."
      : "Crossed-out dates are already booked.";
  }

  function render(dir) {
    book.dataset.villa = s.villa;
    $("#tv-book-title").textContent = s.both ? "Book both villas" : "Book Villa " + s.villa;
    $$("[data-villa-pick]").forEach((b) => {
      const on = b.dataset.villaPick === s.villa;
      if (b.hasAttribute("aria-pressed")) b.setAttribute("aria-pressed", String(on));
      if (b.dataset.on) b.textContent = on ? b.dataset.on : b.dataset.off;
    });
    $$(".tv-pkg").forEach((b) => {
      const on = b.dataset.pkg === s.pkg;
      b.setAttribute("aria-checked", String(on));
      b.tabIndex = on ? 0 : -1;
      $("strong", b).textContent = lkr(RATES[s.villa][b.dataset.pkg] + (s.both ? RATES[other()][b.dataset.pkg] : 0));
    });
    $("#tv-times").hidden = s.pkg !== "day-night-package";
    $("#tv-nights").hidden = isDay();
    $$("[data-timing]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.timing === s.timing)));
    $("#tv-n").textContent = s.nights;
    $("#tv-less").disabled = s.nights <= 1;
    $("#tv-moren").disabled = s.nights >= 14;
    $("#tv-other").textContent = `Add Villa ${other()} too, for up to four guests`;
    if (s.date && !stayFree(s.date)) s.date = "";
    calendar(dir);
    roll(price());
    const stay = isDay() ? "" : `, ${s.nights} ${s.nights === 1 ? "night" : "nights"}`;
    $("#tv-line").textContent = `${label()}, ${NAMES[s.pkg]}${stay}${s.date ? ", " + pretty(s.date) : ""}`;
    $("#tv-usd").textContent = `About $${Math.round(price() / USD)}, for ${s.both ? "four" : "two"} guests`;
    go.textContent = s.date ? "Continue" : "Choose a date";
    $("b", dock).textContent = lkr(price());
    $("span", dock).firstChild.textContent = `${label()}, ${NAMES[s.pkg]}`;
  }

  function pickVilla(v, side) {
    if (v !== s.villa) {
      const old = getComputedStyle(book).getPropertyValue("--tint");
      s.villa = v;
      err.textContent = "";
      render();
      if (!calm) {
        const tint = getComputedStyle(book).getPropertyValue("--tint");
        book.style.background = old;
        wash.style.setProperty("--wash", tint);
        wash.style.setProperty("--wx", side || (v === "Olu" ? "75%" : "25%"));
        wash.classList.remove("go"); void wash.offsetWidth; wash.classList.add("go");
      }
    }
  }
  wash.addEventListener("animationend", () => { book.style.background = ""; wash.classList.remove("go"); });

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-villa-pick]");
    if (!b) return;
    pickVilla(b.dataset.villaPick);
    if (b.hasAttribute("data-go")) $("#book").scrollIntoView({ behavior: calm ? "auto" : "smooth" });
  });

  const pkgs = $$(".tv-pkg");
  pkgs.forEach((b, i) => {
    b.addEventListener("click", () => { s.pkg = b.dataset.pkg; err.textContent = ""; render(); });
    b.addEventListener("keydown", (e) => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const n = pkgs[(i + d + pkgs.length) % pkgs.length];
      n.click(); n.focus();
    });
  });
  $$("[data-timing]").forEach((b) => b.addEventListener("click", () => { s.timing = b.dataset.timing; render(); }));
  const setNights = (d) => {
    const had = s.date;
    s.nights = Math.min(14, Math.max(1, s.nights + d));
    render();
    err.textContent = had && !s.date ? "That many nights runs into a booked date. Please choose another date." : "";
  };
  $("#tv-less").addEventListener("click", () => setNights(-1));
  $("#tv-moren").addEventListener("click", () => setNights(1));
  $("#tv-both").addEventListener("change", (e) => {
    const had = s.date;
    s.both = e.target.checked;
    render();
    err.textContent = had && !s.date ? "The other villa is booked on that date. Please choose another date." : "";
  });
  $(".tv-days").addEventListener("click", (e) => {
    const b = e.target.closest(".tv-day");
    if (!b || b.disabled) return;
    if (!stayFree(b.dataset.d)) { err.textContent = `Those ${s.nights} nights run into a booked date. Please choose another date.`; return; }
    s.date = b.dataset.d;
    err.textContent = "";
    render();
  });
  const month = (d) => {
    s.m += d;
    if (s.m < 0) { s.m = 11; s.y--; }
    if (s.m > 11) { s.m = 0; s.y++; }
    render(d > 0 ? "next" : "prev");
  };
  $("#tv-prev").addEventListener("click", () => month(-1));
  $("#tv-next").addEventListener("click", () => month(1));

  const openForm = (open) => {
    form.classList.toggle("is-open", open);
    go.setAttribute("aria-expanded", String(open));
    go.hidden = open;
  };
  const toCalendar = () => {
    const c = $(".tv-cal");
    c.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
  };
  go.addEventListener("click", () => {
    if (!s.date) { toCalendar(); return; }
    openForm(true);
    setTimeout(() => $("#tv-name").focus({ preventScroll: true }), calm ? 0 : 350);
  });

  function message(name, note) {
    const stay = isDay() ? "10:00 AM to 3:00 PM"
      : s.pkg === "night-package" ? "5:00 PM to 9:00 AM"
      : s.timing === "B" ? "5:00 PM to 3:00 PM next day" : "11:00 AM to 9:00 AM next day";
    return [
      "Hello Tranquil Terrace, I would like to book:",
      `*${label()}*, ${NAMES[s.pkg]} package`,
      `Check-in: ${pretty(s.date)} ${s.date.slice(0, 4)}`,
      isDay() ? "" : `Check-out: ${pretty(add(s.date, s.nights))} ${add(s.date, s.nights).slice(0, 4)} (${s.nights} ${s.nights === 1 ? "night" : "nights"})`,
      `Time: ${stay}`,
      `Total: ${lkr(price())}`,
      `Name: ${name}`,
      note ? `Note: ${note}` : "",
    ].filter(Boolean).join("\n");
  }

  formEl.addEventListener("input", () => { err.textContent = ""; });
  formEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("#tv-name").value.trim();
    const phone = $("#tv-phone").value.trim();
    const note = $("#tv-note").value.trim();
    const send = $("#tv-send");
    err.textContent = "";
    if (!s.date) { err.textContent = "Please choose a date first."; toCalendar(); return; }
    if (name.length < 2) { err.textContent = "Please enter your name."; $("#tv-name").focus(); return; }
    if (phone.replace(/\D/g, "").length < 7) { err.textContent = "Please enter a valid phone number."; $("#tv-phone").focus(); return; }
    send.disabled = true;
    send.textContent = "Sending";
    const done = () => { send.disabled = false; send.textContent = "Send on WhatsApp"; };
    const url = `https://wa.me/${PHONE}?text=${encodeURIComponent(message(name, note))}`;
    /* Open the tab now, while the browser still allows it */
    const tab = window.open("", "_blank");
    for (const v of villas()) {
      try {
        const r = await fetch("/api/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(10000) : undefined,
          body: JSON.stringify({
            guestName: name, phone, villaName: "Villa " + v, packageId: s.pkg, timingOption: s.timing,
            checkin: s.date, checkout: isDay() ? s.date : add(s.date, s.nights), guests: 2,
            specialRequest: [s.both ? "Both villas requested." : "", note].join(" ").trim(),
            website: $("#tv-website").value,
          }),
        });
        if ([400, 409, 429].includes(r.status)) {
          const d = await r.json().catch(() => ({}));
          if (tab) tab.close();
          done();
          err.textContent = d.error || "That date is not available. Please choose another date or villa.";
          if (r.status === 409) load(v, true);
          return;
        }
      } catch { /* A network problem never blocks the guest: WhatsApp still opens */ }
    }
    if (tab) tab.location.href = url; else location.href = url;
    done();
  });

  /* ---------- Phone booking bar: hidden over the hero, the booking panel and the footer ---------- */
  const covers = new Map();
  const dockIo = new IntersectionObserver((list) => {
    list.forEach((e) => covers.set(e.target, e.isIntersecting));
    dock.classList.toggle("show", ![...covers.values()].some(Boolean));
  });
  [stage, $(".tv-duo"), book, $(".tt-footer")].forEach((el) => el && dockIo.observe(el));

  render();
  load("Araliya");
  load("Olu");
})();
