(() => {
  "use strict";

  /* =====================================================
     Настройки
     ===================================================== */

  const WEDDING = {
    // Начало торжественной регистрации (Пенза, UTC+3)
    date: "2027-07-24T14:00:00+03:00",
    end: "2027-07-24T21:30:00+03:00",
    title: "Свадьба Валерии и Тимофея",
    venue: "Площадка «Для вас», Пенза, ул. Рахманинова, 3",

    // Чтобы форма отправляла ответы, вставьте endpoint Formspree,
    // например "https://formspree.io/f/xxxxxxxx". Пока пусто — работает демо-режим.
    rsvpEndpoint: "",
  };

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* =====================================================
     Конверт на входе
     ===================================================== */

  const envelope = document.getElementById("envelope");

  if (envelope && !envelope.hidden) {
    const envelopeButton = envelope.querySelector(".envelope__open");
    const pageShell = document.querySelector(".page");
    const skipLink = document.querySelector(".skip-link");
    const quickRsvpButton = document.getElementById("quick-rsvp");
    const inertTargets = [pageShell, skipLink, quickRsvpButton].filter(Boolean);
    let envelopeOpening = false;

    inertTargets.forEach((target) => target.setAttribute("inert", ""));
    document.documentElement.classList.add("envelope-open");

    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }

    window.scrollTo(0, 0);

    function finishEnvelope() {
      envelope.hidden = true;
      envelope.classList.remove("is-open", "is-leaving");
      document.documentElement.classList.remove("envelope-open");
      inertTargets.forEach((target) => target.removeAttribute("inert"));

      if ("scrollRestoration" in history) {
        history.scrollRestoration = "auto";
      }

      const main = document.getElementById("main");

      if (main) {
        main.setAttribute("tabindex", "-1");
        main.focus({ preventScroll: true });
      }
    }

    function openEnvelope() {
      if (envelopeOpening) return;
      envelopeOpening = true;
      envelope.classList.add("is-open");

      if (envelopeButton) {
        envelopeButton.disabled = true;
        envelopeButton.setAttribute("aria-hidden", "true");
      }

      if (reducedMotion) {
        finishEnvelope();
        return;
      }

      // Печать ломается, клапан открывается, карточка поднимается,
      // после чего конверт растворяется и открывает сайт.
      window.setTimeout(() => envelope.classList.add("is-leaving"), 1900);
      window.setTimeout(finishEnvelope, 2500);
    }

    if (envelopeButton) {
      envelopeButton.addEventListener("click", openEnvelope);
    }

    document.addEventListener("keydown", (event) => {
      if (envelope.hidden || envelopeOpening) return;
      if (event.key !== "Enter" && event.key !== " " && event.key !== "Spacebar") return;
      if (document.activeElement === envelopeButton) return;
      event.preventDefault();
      openEnvelope();
    });
  }

  /* =====================================================
     Склонение числительных
     ===================================================== */

  function plural(number, forms) {
    const mod10 = number % 10;
    const mod100 = number % 100;

    if (mod10 === 1 && mod100 !== 11) return forms[0];
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1];
    return forms[2];
  }

  /* =====================================================
     Обратный отсчёт: дней до свадьбы в календаре
     ===================================================== */

  const countdownDays = document.querySelector("[data-countdown-days]");
  const countdownLabel = document.querySelector("[data-countdown-label]");

  const dayForms = ["день", "дня", "дней"];

  function updateCountdown() {
    if (!countdownDays || !countdownLabel) return;

    const [year, month, day] = WEDDING.date.slice(0, 10).split("-").map(Number);
    const now = new Date();

    const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const weddingUtc = Date.UTC(year, month - 1, day);
    const days = Math.max(0, Math.round((weddingUtc - todayUtc) / 86400000));

    countdownDays.textContent = String(days);
    countdownLabel.textContent = plural(days, dayForms);
  }

  updateCountdown();
  window.setInterval(updateCountdown, 60000);

  /* =====================================================
     Большой обратный отсчёт в финале
     ===================================================== */

  const finalTimer = document.querySelector(".finale__timer");

  if (finalTimer) {
    const finalValues = {};
    const finalLabels = {};

    ["days", "hours", "minutes", "seconds"].forEach((unit) => {
      finalValues[unit] = finalTimer.querySelector(`[data-countdown-final="${unit}"]`);
      finalLabels[unit] = finalTimer.querySelector(`[data-countdown-final-label="${unit}"]`);
    });

    const unitForms = {
      days: ["день", "дня", "дней"],
      hours: ["час", "часа", "часов"],
      minutes: ["минута", "минуты", "минут"],
      seconds: ["секунда", "секунды", "секунд"],
    };

    const pad2 = (value) => String(value).padStart(2, "0");
    const targetTime = new Date(WEDDING.date).getTime();

    function renderUnit(unit, value, formatted) {
      const valueEl = finalValues[unit];
      const labelEl = finalLabels[unit];

      if (valueEl) valueEl.textContent = formatted;
      if (labelEl) labelEl.textContent = plural(value, unitForms[unit]);
    }

    function updateFinalCountdown() {
      const remaining = Math.max(0, targetTime - Date.now());
      const totalSeconds = Math.floor(remaining / 1000);

      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      renderUnit("days", days, String(days));
      renderUnit("hours", hours, pad2(hours));
      renderUnit("minutes", minutes, pad2(minutes));
      renderUnit("seconds", seconds, pad2(seconds));
    }

    updateFinalCountdown();
    window.setInterval(updateFinalCountdown, 1000);
  }

  /* =====================================================
     Добавить в календарь (.ics)
     ===================================================== */

  function toIcsDate(value) {
    return new Date(value)
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");
  }

  function escapeIcs(value) {
    return String(value)
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");
  }

  function downloadCalendar() {
    const description =
      "14:00 — торжественная регистрация. 15:45 — сбор гостей на площадке «Для вас» (Пенза, ул. Рахманинова, 3). 16:00 — начало банкета. 21:30 — финал вечера.";

    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Valeria and Timofey//Wedding//RU",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:valeria-timofey-2027-${Date.now()}@wedding`,
      `DTSTAMP:${toIcsDate(new Date())}`,
      `DTSTART:${toIcsDate(WEDDING.date)}`,
      `DTEND:${toIcsDate(WEDDING.end)}`,
      `SUMMARY:${escapeIcs(WEDDING.title)}`,
      `LOCATION:${escapeIcs(WEDDING.venue)}`,
      `DESCRIPTION:${escapeIcs(description)}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ];

    const blob = new Blob([lines.join("\r\n")], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "valeria-i-timofey-24-07-2027.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  document.querySelectorAll("[data-calendar]").forEach((button) => {
    button.addEventListener("click", downloadCalendar);
  });

  /* =====================================================
     Песня: сердечко play / pause
     ===================================================== */

  const songButton = document.getElementById("song-toggle");
  const song = document.getElementById("wedding-song");
  const songStatus = document.getElementById("song-status");

  if (songButton && song) {
    const playLabel = "Включить музыку";
    const pauseLabel = "Поставить музыку на паузу";

    function setSongState(playing) {
      songButton.setAttribute("aria-pressed", String(playing));
      songButton.setAttribute("aria-label", playing ? pauseLabel : playLabel);
    }

    songButton.addEventListener("click", async () => {
      if (!song.paused) {
        song.pause();
        return;
      }

      try {
        await song.play();
        if (songStatus) songStatus.textContent = "Музыка играет";
      } catch (error) {
        if (songStatus) {
          songStatus.textContent = "Не удалось включить музыку. Попробуйте ещё раз.";
        }
      }
    });

    song.addEventListener("play", () => setSongState(true));
    song.addEventListener("pause", () => setSongState(false));
    song.addEventListener("ended", () => {
      song.currentTime = 0;
      setSongState(false);
    });
    song.addEventListener("error", () => {
      if (songStatus) songStatus.textContent = "Аудиофайл не загрузился.";
      setSongState(false);
    });

    setSongState(false);
  }

  /* =====================================================
     Фотография площадки: чёрно-белая → цветная
     ===================================================== */

  document.querySelectorAll("[data-color-photo]").forEach((photo) => {
    const subject = photo.dataset.colorSubject || "фотографию";

    function toggleColor() {
      const isColor = photo.classList.toggle("is-color");
      photo.setAttribute("aria-pressed", String(isColor));
      photo.setAttribute(
        "aria-label",
        isColor
          ? `Показать ${subject} чёрно-белой`
          : `Показать ${subject} в цвете`
      );
    }

    photo.addEventListener("click", toggleColor);
    photo.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      toggleColor();
    });
  });

  /* =====================================================
     RSVP
     ===================================================== */

  const form = document.getElementById("rsvp-form");
  const statusEl = document.getElementById("form-status");

  if (form && statusEl) {
    const submitButton = form.querySelector('button[type="submit"]');
    const nameInput = form.querySelector("#rsvp-name");
    const attendanceInputs = form.querySelectorAll('input[name="attendance"]');

    function showStatus(message, type) {
      statusEl.textContent = message;
      statusEl.className = "form-status";
      if (type) statusEl.classList.add(`is-${type}`);
    }

    form.addEventListener("input", () => {
      if (nameInput) nameInput.removeAttribute("aria-invalid");
      if (statusEl.classList.contains("is-error")) showStatus("", null);
    });

    form.addEventListener("change", (event) => {
      if (event.target.name !== "attendance") return;
      showStatus("", null);
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      showStatus("", null);

      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const attendance = data.get("attendance");
      const diet = String(data.get("diet") || "").trim();
      const song = String(data.get("song") || "").trim();

      if (!name) {
        showStatus("Пожалуйста, укажите ваше имя.", "error");
        nameInput.setAttribute("aria-invalid", "true");
        nameInput.focus();
        return;
      }

      if (!attendance) {
        showStatus("Пожалуйста, выберите один из вариантов ответа.", "error");
        if (attendanceInputs[0]) attendanceInputs[0].focus();
        return;
      }

      const coming = attendance === "yes";
      const payload = {
        name,
        attendance: coming ? "Да, с радостью приду" : "К сожалению, не смогу прийти",
        diet: diet || "—",
        song: song || "—",
        submittedAt: new Date().toLocaleString("ru-RU", { timeZone: "Europe/Moscow" }),
        _subject: `Анкета гостя: ${name} — ${coming ? "придёт" : "не сможет прийти"}`,
      };

      const originalText = submitButton.textContent;
      submitButton.disabled = true;
      submitButton.textContent = "Отправляем…";

      try {
        if (WEDDING.rsvpEndpoint) {
          const response = await fetch(WEDDING.rsvpEndpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify(payload),
          });

          if (!response.ok) throw new Error("RSVP request failed");

          const successMessage =
            attendance === "yes"
              ? "Спасибо! Мы получили ваш ответ и очень ждём встречи 24 июля."
              : "Спасибо, что ответили. Нам будет вас не хватать — обязательно увидимся в другой раз!";

          showStatus(successMessage, "success");
          form.reset();
        } else {
          await new Promise((resolve) => window.setTimeout(resolve, 650));
          showStatus("Спасибо! Это демо-версия — ответ пока никуда не отправлен.", "success");
        }
      } catch (error) {
        showStatus("Не получилось отправить ответ. Попробуйте ещё раз чуть позже.", "error");
      } finally {
        submitButton.disabled = false;
        submitButton.textContent = originalText;
      }
    });
  }

  /* =====================================================
     Программа дня: сердечко вдоль волнистой линии
     ===================================================== */

  const timeline = document.querySelector("[data-timeline]");

  if (timeline && !reducedMotion) {
    const path = timeline.querySelector(".timeline__path");
    const heart = timeline.querySelector("[data-timeline-heart]");
    const track = heart ? heart.parentElement : null;
    const items = Array.from(timeline.querySelectorAll("[data-timeline-item]"));

    let samples = [];
    let anchors = [];
    let frameId = 0;
    let inView = false;

    function buildPathSamples() {
      if (!path) return;

      const totalLength = path.getTotalLength();
      if (!totalLength) return;

      samples = [];
      const count = 420;

      for (let i = 0; i <= count; i += 1) {
        const point = path.getPointAtLength((totalLength * i) / count);
        samples.push({ x: point.x, y: point.y });
      }
    }

    // Положение карточек кэшируем, чтобы не читать геометрию в каждом кадре.
    function measureItems() {
      const rect = timeline.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      const height = rect.height || 1;

      anchors = items.map((item) => {
        const itemRect = item.getBoundingClientRect();
        const center = itemRect.top + window.scrollY + itemRect.height / 2;
        return (center - top) / height;
      });
    }

    // Путь опускается сверху вниз, поэтому по нужной высоте
    // находим соответствующую точку на волне.
    function xAtY(targetY) {
      if (!samples.length) return 110;

      const first = samples[0];
      const last = samples[samples.length - 1];

      if (targetY <= first.y) return first.x;
      if (targetY >= last.y) return last.x;

      let low = 0;
      let high = samples.length - 1;

      while (low + 1 < high) {
        const middle = (low + high) >> 1;
        if (samples[middle].y < targetY) low = middle;
        else high = middle;
      }

      const start = samples[low];
      const end = samples[high];
      const ratio = (targetY - start.y) / (end.y - start.y || 1);

      return start.x + (end.x - start.x) * ratio;
    }

    function updateTimeline() {
      if (!track || !heart) return;

      const rect = timeline.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const startLine = viewportHeight * 0.58;
      const endLine = viewportHeight * 0.38;
      const travel = rect.height + startLine - endLine;

      if (travel <= 0) return;

      const progress = Math.min(1, Math.max(0, (startLine - rect.top) / travel));
      const pathHeight = 1400;
      const pathEnd = 1380;
      const targetY = Math.min(pathEnd, Math.max(0, progress * pathHeight));
      const x = xAtY(targetY);

      const xInPixels = (x / 220) * track.clientWidth;
      const yInPixels = progress * track.clientHeight;

      // translate3d — чтобы движение шло на GPU и не дёргалось при инерционном скролле.
      heart.style.transform =
        `translate3d(${xInPixels.toFixed(2)}px, ${yInPixels.toFixed(2)}px, 0) ` +
        "translate(-50%, -50%)";

      timeline.classList.add("is-ready");

      items.forEach((item, index) => {
        item.classList.toggle(
          "is-open",
          progress >= (anchors[index] ?? 0) - 0.012
        );
      });
    }

    // На iOS во время инерционного скролла событие scroll приходит не каждый кадр,
    // поэтому позицию сердца считаем в постоянном requestAnimationFrame,
    // пока блок находится рядом с экраном.
    function tick() {
      updateTimeline();
      if (inView) frameId = window.requestAnimationFrame(tick);
    }

    function startTimeline() {
      if (inView) return;
      inView = true;
      measureItems();
      window.cancelAnimationFrame(frameId);
      frameId = window.requestAnimationFrame(tick);
    }

    function stopTimeline() {
      inView = false;
      window.cancelAnimationFrame(frameId);
    }

    buildPathSamples();
    measureItems();
    updateTimeline();

    if ("IntersectionObserver" in window) {
      const visibilityObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) startTimeline();
            else stopTimeline();
          });
        },
        { rootMargin: "320px 0px" }
      );
      visibilityObserver.observe(timeline);
    } else {
      startTimeline();
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopTimeline();
      else {
        const rect = timeline.getBoundingClientRect();
        if (rect.bottom > -320 && rect.top < window.innerHeight + 320) {
          startTimeline();
        }
      }
    });

    window.addEventListener("resize", () => {
      buildPathSamples();
      measureItems();
      updateTimeline();
    });

    if ("ResizeObserver" in window) {
      const resizeObserver = new ResizeObserver(() => {
        buildPathSamples();
        measureItems();
        updateTimeline();
      });
      resizeObserver.observe(timeline);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        measureItems();
        updateTimeline();
      });
    }
  }

  /* =====================================================
     Появление блоков при скролле
     ===================================================== */

  const revealItems = Array.from(document.querySelectorAll(".reveal"));

  if (!reducedMotion && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -35px 0px" }
    );

    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  /* =====================================================
     Плавающая кнопка «Ответить»
     ===================================================== */

  const quickRsvp = document.getElementById("quick-rsvp");
  const rsvpSection = document.getElementById("rsvp");
  const inviteSection = document.getElementById("invitation");
  const footerSection = document.querySelector(".footer");

  if (quickRsvp && rsvpSection) {
    let rsvpInView = false;
    let footerInView = false;
    let ticking = false;

    function updateQuickRsvp() {
      // Показываем кнопку только после первого разворота приглашения,
      // чтобы она не закрывала календарь и подпись на мобильных экранах.
      const threshold = inviteSection
        ? inviteSection.getBoundingClientRect().bottom + window.scrollY - window.innerHeight * 0.18
        : window.innerHeight * 0.9;

      quickRsvp.classList.toggle(
        "is-visible",
        window.scrollY > threshold && !rsvpInView && !footerInView
      );

      ticking = false;
    }

    function requestQuickRsvpUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(updateQuickRsvp);
    }

    if ("IntersectionObserver" in window) {
      const rsvpObserver = new IntersectionObserver(
        (entries) => {
          rsvpInView = entries[0].isIntersecting;
          requestQuickRsvpUpdate();
        },
        { threshold: 0.08 }
      );

      rsvpObserver.observe(rsvpSection);

      if (footerSection) {
        const footerObserver = new IntersectionObserver(
          (entries) => {
            footerInView = entries[0].isIntersecting;
            requestQuickRsvpUpdate();
          },
          { threshold: 0.02 }
        );

        footerObserver.observe(footerSection);
      }
    }

    window.addEventListener("scroll", requestQuickRsvpUpdate, { passive: true });
    window.addEventListener("resize", requestQuickRsvpUpdate);
    updateQuickRsvp();
  }
})();
