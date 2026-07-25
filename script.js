const SECRET_DATE = {
  day: "06",
  month: "06",
};
const SECRET_SESSION_KEY = "vd_secret_unlocked";
const CHECKLIST_KEY = "vd_checklist";
const SUPABASE_URL = "https://gbahuxxdybqyzndqpzyv.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_fQwQGTr8e7IcqbZK3VkpKg_AGW8BZeC";
const supabaseClient = window.supabase?.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

document.addEventListener("DOMContentLoaded", () => {
  const loading = document.querySelector("[data-loading]");
  const shell = document.querySelector("[data-site-shell]");
  const enterButton = document.querySelector("[data-enter-site]");
  const secretModal = document.querySelector("[data-secret-modal]");
  const memoryModal = document.querySelector("[data-memory-modal]");
  const normalContent = document.querySelector("[data-normal-content]");
  const secretExperience = document.querySelector("[data-secret-experience]");
  const secretTrigger = document.querySelector("[data-open-secret]");
  const secretForm = document.querySelector("[data-secret-form]");
  const secretDay = document.querySelector("#secret-day");
  const secretMonth = document.querySelector("#secret-month");
  const secretStatus = document.querySelector("[data-secret-status]");
  const dateGroup = document.querySelector("[data-date-group]");
  const secretSuccess = document.querySelector("[data-secret-success]");
  const successPrimary = document.querySelector("[data-success-primary]");
  const successSecondary = document.querySelector("[data-success-secondary]");
  const enterSecretButton = document.querySelector("[data-enter-secret]");
  const finalSequenceButton = document.querySelector("[data-final-sequence]");
  const successPrimaryText = successPrimary?.textContent ?? "";
  const isPublicMode = setupPublicMode();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const gateTimings = { primary: 760, secondary: 920, enter: 1180 };
  const finalWords = ["Curaj.", "Bunătate.", "Ambiție.", "Acasă.", "Tu."];
  const lastFocusedByModal = new WeakMap();
  const secretState = {
    wrongAttempt: 0,
    scrollPosition: 0,
    finalHasRun: false,
    timers: [],
  };
  let activeModal = null;

  const revealSite = () => {
    loading.hidden = true;
    shell.hidden = false;
    document.querySelector(".nav-links")?.scrollTo({ left: 0 });
    window.dispatchEvent(new Event("resize"));
    window.dispatchEvent(new Event("scroll"));
    if (!isPublicMode && window.location.hash === "#doar-noi" && hasSecretSession()) {
      activateSecretView(true);
      return;
    }
    const focusTarget = isPublicMode
      ? document.querySelector('.hero-actions a[href="#album"]')
      : document.querySelector('.hero-actions a[href="#prima-luna"]');
    focusTarget?.focus({ preventScroll: true });
  };

  window.setTimeout(() => {
    enterButton.disabled = false;
  }, 500);

  enterButton.addEventListener("click", revealSite);

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  document.querySelectorAll("[data-burst]").forEach((button) => {
    button.addEventListener("click", () => burstAtElement(button));
  });

  setupAccordion();
  setupSecretReveals();
  setupChecklist();
  setupMemoryForm();
  setupFloatingMemoryButton();
  setupActiveNavigation();

  secretTrigger?.addEventListener("click", () => {
    if (isPublicMode) return;
    resetGate();
    openModal(secretModal, secretTrigger);
  });
  document.querySelector("[data-close-secret]")?.addEventListener("click", () => closeModal(secretModal));
  document.querySelector("[data-open-memory]")?.addEventListener("click", () => openModal(memoryModal));
  document.querySelector("[data-close-memory]")?.addEventListener("click", () => closeModal(memoryModal));

  secretForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    validateSecretDate();
  });
  [secretDay, secretMonth].forEach((input) => {
    input?.addEventListener("input", () => sanitizeDateInput(input));
    input?.addEventListener("keydown", handleDateKeydown);
    input?.addEventListener("paste", handleDatePaste);
  });
  enterSecretButton?.addEventListener("click", enterSecretView);
  document.querySelector("[data-leave-secret]")?.addEventListener("click", leaveSecretView);
  finalSequenceButton?.addEventListener("click", runFinalSequence);

  [secretModal, memoryModal].forEach((modal) => {
    if (!modal) return;
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeModal(modal);
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && activeModal) {
      closeModal(activeModal);
      return;
    }
    if (event.key === "Tab" && activeModal) trapFocus(event, activeModal);
  });
  window.addEventListener("hashchange", syncSecretView);
  window.addEventListener("popstate", syncSecretView);
  syncSecretView();

  function openModal(modal, trigger = document.activeElement) {
    if (!modal || isPublicMode) return;
    lastFocusedByModal.set(modal, trigger);
    activeModal = modal;
    modal.hidden = false;
    document.body.classList.add("modal-open");
    const focusTarget = getFocusable(modal)[0];
    focusTarget?.focus();
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.hidden = true;
    if (activeModal === modal) activeModal = null;
    if (secretModal.hidden && memoryModal.hidden) {
      document.body.classList.remove("modal-open");
    }
    if (modal === secretModal) resetGate();
    const trigger = lastFocusedByModal.get(modal);
    if (trigger && typeof trigger.focus === "function") {
      trigger.focus({ preventScroll: true });
    }
  }

  function trapFocus(event, modal) {
    const focusable = getFocusable(modal);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function getFocusable(container) {
    return [...container.querySelectorAll("button, input, textarea, select, a[href], [tabindex]:not([tabindex='-1'])")]
      .filter((element) => !element.disabled && !element.hidden && element.getClientRects().length);
  }

  function sanitizeDateInput(input) {
    input.value = input.value.replace(/\D/g, "").slice(0, 2);
    if (input === secretDay && input.value.length === 2) secretMonth?.focus();
  }

  function handleDateKeydown(event) {
    if (event.key === "Backspace" && event.currentTarget === secretMonth && !secretMonth.value) {
      secretDay.focus();
      secretDay.select();
    }
  }

  function handleDatePaste(event) {
    event.preventDefault();
    const pasted = event.clipboardData?.getData("text") ?? "";
    const parts = pasted.match(/^(\d{1,2})\s*[./-]?\s*(\d{1,2})$/);
    const digits = pasted.replace(/\D/g, "");
    const day = parts?.[1] ?? (digits.length === 4 ? digits.slice(0, 2) : "");
    const month = parts?.[2] ?? (digits.length === 4 ? digits.slice(2) : "");
    if (day && month) {
      secretDay.value = day.slice(0, 2);
      secretMonth.value = month.slice(0, 2);
      secretMonth.focus();
      return;
    }
    event.currentTarget.value = digits.slice(0, 2);
  }

  function validateSecretDate() {
    const day = secretDay.value;
    const month = secretMonth.value;
    const dayNumber = Number(day);
    const monthNumber = Number(month);
    if (!day || !month) {
      setGateStatus("Scrie ziua și luna ca să verificăm.", true);
      return;
    }
    const maxDay = monthNumber >= 1 && monthNumber <= 12
      ? new Date(2000, monthNumber, 0).getDate()
      : 0;
    if (dayNumber < 1 || dayNumber > maxDay || monthNumber < 1 || monthNumber > 12) {
      setGateStatus("Data are nevoie de o zi și o lună calendaristice valide.", true);
      secretDay.focus();
      return;
    }
    if (day === SECRET_DATE.day && month === SECRET_DATE.month) {
      showGateSuccess();
      return;
    }
    secretState.wrongAttempt += 1;
    setGateStatus(secretState.wrongAttempt % 2 === 1
      ? "Nu, șefa. Mai gândește-te puțin. ❤️"
      : "Aproape. Pisica sigur și-ar aminti.", true);
    dateGroup.classList.add("is-error");
    secretState.timers.push(window.setTimeout(() => dateGroup.classList.remove("is-error"), reducedMotion.matches ? 0 : 420));
    secretDay.focus();
    secretDay.select();
  }

  function setGateStatus(message, isError = false) {
    secretStatus.textContent = message;
    secretStatus.classList.toggle("is-error", isError);
  }

  function showGateSuccess() {
    secretState.timers.forEach((timer) => window.clearTimeout(timer));
    secretState.timers = [];
    secretForm.querySelectorAll("input, button").forEach((control) => { control.disabled = true; });
    secretSuccess.hidden = false;
    dateGroup.classList.remove("is-error");
    setGateStatus("");
    successPrimary.hidden = false;
    successSecondary.hidden = true;
    enterSecretButton.hidden = true;
    successPrimary.textContent = "";
    if (reducedMotion.matches) {
      successPrimary.textContent = successPrimaryText;
      revealSuccessFollowup();
      return;
    }
    typeText(successPrimary, successPrimaryText, gateTimings.primary);
    secretState.timers.push(window.setTimeout(revealSuccessFollowup, gateTimings.secondary));
  }

  function revealSuccessFollowup() {
    successSecondary.hidden = false;
    successSecondary.classList.add("is-visible");
    if (reducedMotion.matches) {
      revealEnterButton();
      return;
    }
    secretState.timers.push(window.setTimeout(revealEnterButton, gateTimings.enter - gateTimings.secondary));
  }

  function revealEnterButton() {
    enterSecretButton.hidden = false;
    enterSecretButton.classList.add("is-visible");
    enterSecretButton.focus({ preventScroll: true });
  }

  function typeText(element, text, duration) {
    let index = 0;
    const tick = () => {
      element.textContent = text.slice(0, index);
      index += 1;
      if (index <= text.length) {
        secretState.timers.push(window.setTimeout(tick, Math.max(12, duration / text.length)));
      }
    };
    tick();
  }

  function resetGate() {
    secretState.timers.forEach((timer) => window.clearTimeout(timer));
    secretState.timers = [];
    if (!secretForm || !secretSuccess) return;
    secretForm.reset();
    secretForm.hidden = false;
    secretForm.querySelectorAll("input, button").forEach((control) => { control.disabled = false; });
    secretSuccess.hidden = true;
    successPrimary.textContent = successPrimaryText;
    successPrimary.hidden = false;
    successSecondary.hidden = true;
    enterSecretButton.hidden = true;
    successPrimary.classList.remove("is-visible");
    successSecondary.classList.remove("is-visible");
    enterSecretButton.classList.remove("is-visible");
    dateGroup.classList.remove("is-error");
    secretStatus.textContent = "";
    secretState.wrongAttempt = 0;
  }

  function hasSecretSession() {
    try {
      return window.sessionStorage.getItem(SECRET_SESSION_KEY) === "1";
    } catch {
      return false;
    }
  }

  function enterSecretView() {
    if (isPublicMode) return;
    try { window.sessionStorage.setItem(SECRET_SESSION_KEY, "1"); } catch { /* symbolic gate */ }
    closeModal(secretModal);
    history.pushState({}, "", "#doar-noi");
    activateSecretView(true);
  }

  function syncSecretView() {
    if (isPublicMode || window.location.hash !== "#doar-noi") {
      if (document.body.classList.contains("secret-view-open")) restoreNormalView();
      return;
    }
    if (!hasSecretSession()) {
      history.replaceState({}, "", `${window.location.pathname}${window.location.search}`);
      return;
    }
    if (!shell.hidden) activateSecretView(false);
  }

  function activateSecretView(shouldFocus) {
    if (!secretExperience || isPublicMode) return;
    secretState.scrollPosition = window.scrollY;
    normalContent.hidden = true;
    secretExperience.hidden = false;
    document.body.classList.add("secret-view-open");
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
    if (shouldFocus) {
      window.setTimeout(() => document.querySelector("#secret-hero-title")?.focus({ preventScroll: true }), reducedMotion.matches ? 0 : 120);
    }
  }

  function restoreNormalView() {
    clearFinalSequenceTimers();
    secretExperience.hidden = true;
    normalContent.hidden = false;
    document.body.classList.remove("secret-view-open");
    window.scrollTo({ top: secretState.scrollPosition, behavior: "auto" });
  }

  function leaveSecretView() {
    if (window.location.hash === "#doar-noi") {
      history.back();
    } else {
      restoreNormalView();
    }
  }

  function clearFinalSequenceTimers() {
    secretState.timers.forEach((timer) => window.clearTimeout(timer));
    secretState.timers = [];
  }

  function runFinalSequence() {
    if (secretState.finalHasRun || !finalSequenceButton) return;
    secretState.finalHasRun = true;
    finalSequenceButton.disabled = true;
    clearFinalSequenceTimers();
    const words = document.querySelector("[data-final-words]");
    const penultimate = document.querySelector("[data-final-penultimate]");
    const last = document.querySelector("[data-final-last]");
    if (reducedMotion.matches) {
      finalSequenceButton.textContent = finalWords.join(" ");
      words.textContent = finalWords.join(" ");
      penultimate.hidden = false;
      last.hidden = false;
      return;
    }
    finalWords.forEach((word, index) => {
      secretState.timers.push(window.setTimeout(() => {
        finalSequenceButton.textContent = word;
        words.textContent = finalWords.slice(0, index + 1).join(" ");
      }, index * 720));
    });
    secretState.timers.push(window.setTimeout(() => { penultimate.hidden = false; }, finalWords.length * 720 + 240));
    secretState.timers.push(window.setTimeout(() => { last.hidden = false; }, finalWords.length * 720 + 900));
  }
});

function setupActiveNavigation() {
  const links = [...document.querySelectorAll("[data-nav-link]")];
  if (!links.length) return;

  const targets = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  const setActive = (id) => {
    links.forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
    });
  };

  setActive("acasa");

  let ticking = false;
  const updateFromScroll = () => {
    ticking = false;
    const position = window.scrollY + 180;
    const current = targets.reduce((active, target) => (
      target.offsetTop <= position ? target : active
    ), targets[0]);
    if (current?.id) setActive(current.id);
  };

  const queueUpdate = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateFromScroll);
  };

  updateFromScroll();
  window.addEventListener("scroll", queueUpdate, { passive: true });
  window.addEventListener("resize", queueUpdate);

}

function setupPublicMode() {
  const isPublicMode = new URLSearchParams(window.location.search).get("public") === "1";
  if (!isPublicMode) return false;

  if (window.location.hash === "#doar-noi") {
    window.history.replaceState({}, "", `${window.location.pathname}${window.location.search}`);
  }

  document.body.classList.add("public-mode");
  document.title = "Versiunea aprobată de șefă pentru public";

  const loadingText = document.querySelector(".loading-card p:not(.eyebrow):not(.date-line)");
  const enterButton = document.querySelector("[data-enter-site]");
  const eyebrow = document.querySelector(".hero-copy .eyebrow");
  const heroTitle = document.querySelector("#hero-title");
  const heroSubtitle = document.querySelector(".hero-subtitle");
  const heroBody = document.querySelector(".hero-copy p:not(.eyebrow):not(.hero-subtitle)");

  if (loadingText) loadingText.textContent = "Se încarcă varianta cuminte, aprobată pentru public...";
  if (enterButton) enterButton.textContent = "Intră în varianta cuminte 👀";
  if (eyebrow) eyebrow.textContent = "Vali & Daria - prima lună";
  if (heroTitle) heroTitle.textContent = "Versiunea aprobată de șefă pentru public";
  if (heroSubtitle) heroSubtitle.textContent = "Fără prea multe secrete. Doar pozele, glumele cuminți și câteva dovezi că șefa chiar există.";
  if (heroBody) {
    heroBody.textContent = "Cadoul adevărat rămâne pentru Daria. Aici e preview-ul light: destul cât să râdeți puțin, nu destul cât să furați toate secretele.";
  }

  return true;
}

function setupFloatingMemoryButton() {
  const floatingControls = [
    document.querySelector("[data-open-memory]"),
  ].filter(Boolean);
  if (!floatingControls.length) return;

  const update = () => {
    const isMobile = window.matchMedia("(max-width: 620px)").matches;
    const protectedZone = [...document.querySelectorAll("#timeline, #unlocked, #planuri, .memory-form, .modal-backdrop:not([hidden])")].some((element) => {
      const rect = element.getBoundingClientRect();
      return rect.top < window.innerHeight && rect.bottom > 0;
    });
    const mobileControlZone = {
      left: window.innerWidth - 92,
      right: window.innerWidth,
      top: window.innerHeight - 168,
      bottom: window.innerHeight,
    };
    const mobileOverlap = isMobile && [...document.querySelectorAll(".chapter, .soft-note, .photo-card, .memory-screenshot-card, .joke-card, .quote-grid blockquote, .reason-list li, .care-list li, .checklist label, .unlock-grid label")].some((element) => {
      const rect = element.getBoundingClientRect();
      return rect.left < mobileControlZone.right
        && rect.right > mobileControlZone.left
        && rect.top < mobileControlZone.bottom
        && rect.bottom > mobileControlZone.top;
    });
    const shouldShow = window.scrollY > 520 && (!isMobile || (!protectedZone && !mobileOverlap));
    floatingControls.forEach((control) => {
      control.classList.toggle("is-visible", shouldShow);
    });
  };

  update();
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
}

function setupAccordion() {
  document.querySelectorAll("[data-accordion]").forEach((group) => {
    const controls = [...group.querySelectorAll("[data-accordion-trigger], .joke-card")];
    controls.forEach((control) => {
      if (control.dataset.accordionBound) return;
      control.dataset.accordionBound = "true";
      control.addEventListener("click", () => {
        const isOpen = control.getAttribute("aria-expanded") === "true";
        controls.forEach((item) => {
          item.setAttribute("aria-expanded", "false");
          const panelId = item.getAttribute("aria-controls");
          if (panelId) document.getElementById(panelId).hidden = true;
        });
        control.setAttribute("aria-expanded", String(!isOpen));
        const panelId = control.getAttribute("aria-controls");
        if (panelId) {
          const panel = document.getElementById(panelId);
          panel.hidden = isOpen;
          if (!isOpen) panel.focus({ preventScroll: true });
        }
      });
    });
  });
}

function setupSecretReveals() {
  const experience = document.querySelector("[data-secret-experience]");
  const elements = [...document.querySelectorAll("[data-secret-experience] [data-reveal]")];
  if (!elements.length) return;
  const reveal = (element) => element.classList.add("is-visible");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reducedMotion.matches || !("IntersectionObserver" in window)) {
    elements.forEach(reveal);
    return;
  }
  experience?.classList.add("is-enhanced");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      reveal(entry.target);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  elements.forEach((element) => observer.observe(element));
}

function setupChecklist() {
  const checklist = document.querySelector("[data-checklist]");
  if (!checklist) return;
  const saved = readJSON(CHECKLIST_KEY, []);
  const inputs = [...checklist.querySelectorAll("input[type='checkbox']")];

  inputs.forEach((input) => {
    input.checked = saved.includes(input.value);
    input.addEventListener("change", () => {
      const checked = inputs.filter((item) => item.checked).map((item) => item.value);
      localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checked));
    });
  });
}

function setupMemoryForm() {
  const form = document.querySelector("[data-memory-form]");
  const list = document.querySelector("[data-memory-list]");
  if (!form || !list) return;

  const render = async () => {
    list.replaceChildren();
    const loading = document.createElement("p");
    loading.className = "empty-state";
    loading.textContent = "Se incarca amintirile...";
    list.append(loading);

    const memories = await loadMemories();
    list.replaceChildren();

    if (!memories.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "Încă nu am adăugat nimic aici. Dar avem timp.";
      list.append(empty);
      return;
    }

    memories.forEach((memory) => {
      list.append(createMemoryCard(memory));
    });
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const photo = await fileToSmallDataURL(data.get("photo"));
    const memory = {
      photo,
      place: stringValue(data.get("place")),
      date: stringValue(data.get("date")) || null,
      feeling: stringValue(data.get("feeling")),
      joke: stringValue(data.get("joke")),
      song: stringValue(data.get("song")),
      lesson: stringValue(data.get("lesson")),
    };
    const hasContent = Object.values(memory).some(Boolean);
    if (!hasContent) return;

    const submitButton = form.querySelector("button[type='submit']");
    submitButton.disabled = true;
    submitButton.textContent = "Se salveaza...";
    const saved = await saveMemory(memory);
    submitButton.disabled = false;
    submitButton.textContent = "Salveaza amintirea";
    if (!saved) return;

    form.reset();
    document.querySelector("[data-memory-modal]").hidden = true;
    document.body.classList.remove("modal-open");
    await render();
    document.querySelector("#amintiri-noi").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  list.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-delete-memory]");
    if (!button) return;
    button.disabled = true;
    const deleted = await deleteMemory(button.dataset.deleteMemory);
    if (deleted) await render();
    button.disabled = false;
  });

  render();
}

async function loadMemories() {
  if (!supabaseClient) {
    console.error("Supabase nu s-a incarcat. Verifica conexiunea la internet sau CDN-ul Supabase.");
    return [];
  }

  const { data, error } = await supabaseClient
    .from("memories")
    .select("id, photo, place, date, feeling, joke, song, lesson, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Nu am putut incarca amintirile din Supabase:", error.message);
    return [];
  }

  return data ?? [];
}

async function saveMemory(memory) {
  if (!supabaseClient) {
    console.error("Supabase nu s-a incarcat. Amintirea nu a fost salvata.");
    return false;
  }

  const { error } = await supabaseClient.from("memories").insert(memory);
  if (error) {
    console.error("Nu am putut salva amintirea in Supabase:", error.message);
    alert("Nu am putut salva amintirea. Verifica daca tabela memories exista in Supabase.");
    return false;
  }

  return true;
}

async function deleteMemory(id) {
  if (!supabaseClient || !id) return false;

  const { error } = await supabaseClient.from("memories").delete().eq("id", id);
  if (error) {
    console.error("Nu am putut sterge amintirea din Supabase:", error.message);
    alert("Nu am putut sterge amintirea.");
    return false;
  }

  return true;
}

function createMemoryCard(memory) {
  const article = document.createElement("article");
  article.className = "memory-card";

  if (memory.photo) {
    const image = document.createElement("img");
    image.src = memory.photo;
    image.alt = "Poză adăugată pentru o amintire nouă";
    article.append(image);
  }

  const title = document.createElement("h3");
  title.textContent = memory.place || "O amintire nouă";
  article.append(title);

  appendParagraph(article, memory.date, "memory-meta");
  appendParagraph(article, memory.feeling);
  appendParagraph(article, memory.joke ? `Gluma zilei: ${memory.joke}` : "");
  appendParagraph(article, memory.song ? `Melodia zilei: ${memory.song}` : "");
  appendParagraph(article, memory.lesson ? `Ce am învățat: ${memory.lesson}` : "");

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-memory";
  deleteButton.type = "button";
  deleteButton.dataset.deleteMemory = memory.id;
  deleteButton.textContent = "Șterge";
  article.append(deleteButton);

  return article;
}

function appendParagraph(parent, text, className = "") {
  if (!text) return;
  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  if (className) paragraph.className = className;
  parent.append(paragraph);
}

function readJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function stringValue(value) {
  return typeof value === "string" ? value.trim() : "";
}

function fileToSmallDataURL(file) {
  if (!(file instanceof File) || !file.size) return Promise.resolve("");

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      const image = new Image();
      image.addEventListener("load", () => {
        const canvas = document.createElement("canvas");
        const maxSide = 900;
        const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      });
      image.addEventListener("error", () => resolve(""));
      image.src = reader.result;
    });
    reader.addEventListener("error", () => resolve(""));
    reader.readAsDataURL(file);
  });
}

function burstAtElement(element) {
  if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const rect = element.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  for (let index = 0; index < 10; index += 1) {
    const heart = document.createElement("span");
    heart.className = "heart-burst";
    heart.textContent = index % 3 === 0 ? "❤" : "♥";
    heart.style.left = `${centerX}px`;
    heart.style.top = `${centerY}px`;
    heart.style.setProperty("--x", `${(index - 4.5) * 13}px`);
    heart.style.animationDelay = `${index * 22}ms`;
    document.body.append(heart);
    window.setTimeout(() => heart.remove(), 1200);
  }
}
