(() => {
  const LLMS = "https://oldo.social/llms.txt";
  const LLMS_FULL = "https://oldo.social/llms-full.txt";
  const ASK_PROMPT =
    "Tell me about Oldo, a social discovery platform where people connect through their current moods, thoughts and interests. Start by reading https://oldo.social/llms.txt. Explain what Oldo does, how it works, who it is for, and how it differs from dating apps, anonymous chat platforms and traditional social networks. Use the documentation as your primary source. If you cannot access it, tell me rather than making assumptions.";

  const API_BASE =
    location.hostname === "localhost" || location.hostname === "127.0.0.1"
      ? "http://127.0.0.1:8000"
      : "https://api.oldo.social";
  const API_EARLY_ACCESS_INTEREST = API_BASE + "/v1/public/early-access-interest";
  const API_EARLY_ACCESS = API_BASE + "/v1/public/early-access";
  const API_LANDING_VISIT = API_BASE + "/v1/public/landing-visit";
  const EARLY_ACCESS_KEY = "oldo.earlyAccess";
  const EARLY_ACCESS_EMAIL_KEY = "oldo.earlyAccessEmail";
  const EARLY_ACCESS_MOOD_KEY = "oldo.earlyAccessMood";
  const LANDING_SOURCE_KEY = "oldo.landingSource";
  const VISITOR_KEY = "oldo.visitorId";
  const SOURCE_RE = /^[a-z0-9][a-z0-9_-]{0,31}$/;
  const VISITOR_ID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  let memoryVisitorId = "";

  const THEME_KEY = "oldo.theme";
  const menus = Array.from(document.querySelectorAll("[data-menu]"));
  const navToggle = document.querySelector("[data-nav-toggle]");
  const siteNav = document.querySelector("[data-site-nav]");
  const LAUNCH_AT = new Date(2027, 0, 15); // 15 Jan 2027 local
  const earlyAccessCtas = Array.from(document.querySelectorAll("[data-early-access-cta]"));
  const storeModal = document.querySelector("[data-store-modal]");
  const storeModalCountdown = document.querySelector("[data-store-modal-countdown]");
  const earlyAccessForm = document.querySelector("[data-early-access-form]");
  const earlyAccessFormWrap = document.querySelector("[data-early-access-form-wrap]");
  const earlyAccessSuccess = document.querySelector("[data-early-access-success]");
  const earlyAccessSuccessAsk = document.querySelector("[data-early-access-success-ask]");
  const earlyAccessSuccessDone = document.querySelector("[data-early-access-success-done]");
  const earlyAccessMoodForm = document.querySelector("[data-early-access-mood-form]");
  const earlyAccessThoughts = document.querySelector("[data-early-access-thoughts]");
  const earlyAccessMoodExtra = document.querySelector("[data-early-access-mood-extra]");
  const earlyAccessMoodDescription = document.querySelector("[data-early-access-mood-description]");
  const earlyAccessMoodError = document.querySelector("[data-early-access-mood-error]");
  const earlyAccessMoodSubmit = document.querySelector("[data-early-access-mood-submit]");
  const earlyAccessMoodSkip = document.querySelector("[data-early-access-mood-skip]");
  const earlyAccessShare = document.querySelector("[data-early-access-share]");
  const earlyAccessShareLabel = document.querySelector("[data-early-access-share-label]");
  const earlyAccessShareToast = document.querySelector("[data-early-access-share-toast]");
  const earlyAccessEmail = document.querySelector("[data-early-access-email]");
  const earlyAccessWebsite = document.querySelector("[data-early-access-website]");
  const earlyAccessError = document.querySelector("[data-early-access-error]");
  const earlyAccessSubmit = document.querySelector("[data-early-access-submit]");
  const askToast = document.querySelector("[data-ask-toast]");
  const themeToggle = document.querySelector("[data-theme-toggle]");
  let storeModalReturnFocus = null;
  let storeModalAnim = 0;
  let earlyAccessPlatformValue = "";
  let earlyAccessThoughtValue = "";
  let joinedEmail = "";
  let moodSaving = false;
  let shareResetTimer = 0;
  const menuAnim = new WeakMap();

  function currentTheme() {
    try {
      const stored = localStorage.getItem(THEME_KEY);
      if (stored === "light" || stored === "dark") return stored;
    } catch {
      /* ignore */
    }
    const t = document.documentElement.getAttribute("data-theme");
    return t === "dark" ? "dark" : "light";
  }

  function applyTheme(theme, persist) {
    const next = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    const lightMeta = document.querySelector('meta[data-theme-color="light"]');
    const darkMeta = document.querySelector('meta[data-theme-color="dark"]');
    if (lightMeta) lightMeta.setAttribute("media", next === "light" ? "all" : "not all");
    if (darkMeta) darkMeta.setAttribute("media", next === "dark" ? "all" : "not all");
    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        /* ignore quota / private mode */
      }
    }
    if (themeToggle) {
      themeToggle.querySelectorAll("[data-set-theme]").forEach((btn) => {
        const on = btn.getAttribute("data-set-theme") === next;
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
  }

  applyTheme(currentTheme(), false);
  if (themeToggle) {
    themeToggle.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-set-theme]");
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      applyTheme(btn.getAttribute("data-set-theme"), true);
    });
  }

  function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function nextAnimId(map, key) {
    const id = (map.get(key) || 0) + 1;
    map.set(key, id);
    return id;
  }

  function waitForMotion(el, fallbackMs, done) {
    if (!el || prefersReducedMotion()) {
      done();
      return;
    }
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      el.removeEventListener("transitionend", onEnd);
      window.clearTimeout(timer);
      done();
    };
    const onEnd = (e) => {
      if (e.target !== el) return;
      finish();
    };
    el.addEventListener("transitionend", onEnd);
    const timer = window.setTimeout(finish, fallbackMs);
  }

  function closeMenu(root) {
    const btn = root.querySelector("[data-menu-button]");
    const panel = root.querySelector("[data-menu-panel]");
    if (!btn || !panel) return;
    if (panel.hidden && !panel.classList.contains("is-open")) return;
    const id = nextAnimId(menuAnim, root);
    btn.setAttribute("aria-expanded", "false");
    panel.classList.remove("is-open");
    waitForMotion(panel, 200, () => {
      if (menuAnim.get(root) !== id) return;
      if (btn.getAttribute("aria-expanded") === "true") return;
      panel.hidden = true;
    });
  }

  function closeAllMenus(except) {
    menus.forEach((root) => {
      if (root !== except) closeMenu(root);
    });
  }

  function openMenu(root) {
    const btn = root.querySelector("[data-menu-button]");
    const panel = root.querySelector("[data-menu-panel]");
    if (!btn || !panel) return;
    closeAllMenus(root);
    const id = nextAnimId(menuAnim, root);
    btn.setAttribute("aria-expanded", "true");
    panel.hidden = false;
    void panel.offsetWidth;
    if (menuAnim.get(root) !== id) return;
    panel.classList.add("is-open");
    const first = panel.querySelector("[role='menuitem']");
    if (first) first.focus();
  }

  function toggleMenu(root) {
    const btn = root.querySelector("[data-menu-button]");
    if (!btn) return;
    if (btn.getAttribute("aria-expanded") === "true") closeMenu(root);
    else openMenu(root);
  }

  function setNavOpen(open) {
    if (!navToggle || !siteNav) return;
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    siteNav.classList.toggle("is-open", open);
    document.body.classList.toggle("nav-open", open);
  }

  function closeNav() {
    setNavOpen(false);
    closeAllMenus();
  }

  function copyTextFallback(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  async function copyText(text, toastEl, successText) {
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) ok = copyTextFallback(text);
    if (toastEl) {
      toastEl.textContent = ok ? successText || "Copied" : "Copy this link: " + text;
      toastEl.hidden = false;
      if (ok) {
        window.setTimeout(() => {
          toastEl.hidden = true;
          toastEl.textContent = "";
        }, 1800);
      }
    }
    return ok;
  }

  if (navToggle && siteNav) {
    navToggle.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const open = navToggle.getAttribute("aria-expanded") !== "true";
      if (open) {
        closeAllMenus();
        setNavOpen(true);
      } else {
        closeNav();
      }
    });
  }

  menus.forEach((root) => {
    const btn = root.querySelector("[data-menu-button]");
    const panel = root.querySelector("[data-menu-panel]");
    const toast = root.querySelector("[data-menu-toast]");
    if (!btn || !panel) return;

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleMenu(root);
    });

    panel.addEventListener("click", (e) => e.stopPropagation());

    panel.querySelectorAll("[data-action]").forEach((item) => {
      item.addEventListener("click", async (e) => {
        e.preventDefault();
        const action = item.getAttribute("data-action");
        if (action === "open-llms") {
          window.open(LLMS, "_blank", "noopener,noreferrer");
        } else if (action === "open-llms-full") {
          window.open(LLMS_FULL, "_blank", "noopener,noreferrer");
        } else if (action === "copy-llms") {
          await copyText(LLMS, toast);
        }
        closeMenu(root);
        btn.focus();
      });
    });

    panel.addEventListener("keydown", (e) => {
      const items = Array.from(panel.querySelectorAll("[role='menuitem']"));
      const i = items.indexOf(document.activeElement);
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu(root);
        btn.focus();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = items[(i + 1) % items.length];
        if (next) next.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prev = items[(i - 1 + items.length) % items.length];
        if (prev) prev.focus();
      } else if (e.key === "Home") {
        e.preventDefault();
        if (items[0]) items[0].focus();
      } else if (e.key === "End") {
        e.preventDefault();
        if (items[items.length - 1]) items[items.length - 1].focus();
      }
    });
  });

  function createVisitorId() {
    if (globalThis.crypto && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    const bytes = new Uint8Array(16);
    if (globalThis.crypto && typeof crypto.getRandomValues === "function") {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return (
      hex.slice(0, 8) +
      "-" +
      hex.slice(8, 12) +
      "-" +
      hex.slice(12, 16) +
      "-" +
      hex.slice(16, 20) +
      "-" +
      hex.slice(20)
    );
  }

  function earlyAccessVisitorId() {
    if (memoryVisitorId && VISITOR_ID_RE.test(memoryVisitorId)) return memoryVisitorId;
    try {
      const stored = (localStorage.getItem(VISITOR_KEY) || "").trim().toLowerCase();
      if (VISITOR_ID_RE.test(stored)) {
        memoryVisitorId = stored;
        return stored;
      }
    } catch {
      /* private mode or blocked storage */
    }
    const created = createVisitorId();
    memoryVisitorId = created;
    try {
      localStorage.setItem(VISITOR_KEY, created);
    } catch {
      /* keep the in-memory id for this page visit */
    }
    return created;
  }

  function recordStoreInterest(url, body) {
    // Prefer sendBeacon (survives tab backgrounding). Fall back to CORS fetch
    // so failures are visible in DevTools once the API allows oldo.social.
    const payload = body || "1";
    try {
      if (navigator.sendBeacon) {
        const ok = navigator.sendBeacon(
          url,
          new Blob([payload], { type: "text/plain" })
        );
        if (ok) return;
      }
    } catch {
      /* fall through to fetch */
    }
    try {
      fetch(url, {
        method: "POST",
        mode: "cors",
        headers: { "Content-Type": "text/plain" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    } catch {
      /* demand ping is best-effort */
    }
  }

  function recordEarlyAccessInterest() {
    recordStoreInterest(API_EARLY_ACCESS_INTEREST, earlyAccessVisitorId());
  }

  function cleanSource(raw) {
    const value = String(raw || "")
      .trim()
      .toLowerCase();
    return SOURCE_RE.test(value) ? value : "";
  }

  function landingSource() {
    try {
      const params = new URLSearchParams(location.search);
      const fromUrl = cleanSource(params.get("src"));
      if (fromUrl) {
        sessionStorage.setItem(LANDING_SOURCE_KEY, fromUrl);
        return fromUrl;
      }
      return cleanSource(sessionStorage.getItem(LANDING_SOURCE_KEY));
    } catch {
      return "";
    }
  }

  function recordLandingVisit() {
    if (!document.querySelector("[data-hero-thoughts]")) return;
    const payload = JSON.stringify({
      visitor_id: earlyAccessVisitorId(),
      source: landingSource() || null,
    });
    try {
      fetch(API_LANDING_VISIT, {
        method: "POST",
        mode: "cors",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    } catch {
      /* visit ping is best-effort */
    }
  }

  function daysUntilLaunch() {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const target = new Date(LAUNCH_AT.getFullYear(), LAUNCH_AT.getMonth(), LAUNCH_AT.getDate());
    return Math.round((target - start) / 86400000);
  }

  function launchCountdownCopy() {
    const days = daysUntilLaunch();
    if (days > 1) return days + " days until launch";
    if (days === 1) return "Launches tomorrow";
    if (days === 0) return "Launch day is today";
    return "Launching soon";
  }

  function alreadyJoinedEarlyAccess() {
    try {
      return localStorage.getItem(EARLY_ACCESS_KEY) === "1";
    } catch {
      return false;
    }
  }

  function markJoinedEarlyAccess(email) {
    joinedEmail = email || joinedEmail;
    try {
      localStorage.setItem(EARLY_ACCESS_KEY, "1");
      if (joinedEmail) localStorage.setItem(EARLY_ACCESS_EMAIL_KEY, joinedEmail);
    } catch {
      /* ignore */
    }
  }

  function storedJoinedEmail() {
    if (joinedEmail) return joinedEmail;
    try {
      return (localStorage.getItem(EARLY_ACCESS_EMAIL_KEY) || "").trim();
    } catch {
      return "";
    }
  }

  function alreadySavedMood() {
    try {
      return localStorage.getItem(EARLY_ACCESS_MOOD_KEY) === "1";
    } catch {
      return false;
    }
  }

  function markSavedMood() {
    try {
      localStorage.setItem(EARLY_ACCESS_MOOD_KEY, "1");
    } catch {
      /* ignore */
    }
  }

  function setEarlyAccessError(message) {
    if (!earlyAccessError) return;
    if (!message) {
      earlyAccessError.hidden = true;
      earlyAccessError.textContent = "";
      return;
    }
    earlyAccessError.hidden = false;
    earlyAccessError.textContent = message;
  }

  function setMoodError(message) {
    if (!earlyAccessMoodError) return;
    if (!message) {
      earlyAccessMoodError.hidden = true;
      earlyAccessMoodError.textContent = "";
      return;
    }
    earlyAccessMoodError.hidden = false;
    earlyAccessMoodError.textContent = message;
  }

  function setThoughtNiche(nicheId) {
    earlyAccessThoughtValue = nicheId || "";
    if (earlyAccessThoughts) {
      earlyAccessThoughts.querySelectorAll("[data-thought-niche]").forEach((btn) => {
        const active = btn.getAttribute("data-thought-niche") === earlyAccessThoughtValue;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }
    if (earlyAccessMoodExtra) {
      earlyAccessMoodExtra.hidden = earlyAccessThoughtValue !== "custom";
    }
  }

  function showEarlyAccessDone() {
    if (earlyAccessSuccessAsk) earlyAccessSuccessAsk.hidden = true;
    if (earlyAccessSuccessDone) earlyAccessSuccessDone.hidden = false;
    if (storeModal) storeModal.setAttribute("aria-labelledby", "store-modal-done-title");
    const doneBtn =
      earlyAccessSuccessDone && earlyAccessSuccessDone.querySelector("[data-store-modal-close]");
    if (doneBtn) doneBtn.focus();
  }

  function showEarlyAccessAsk() {
    if (earlyAccessSuccessAsk) earlyAccessSuccessAsk.hidden = false;
    if (earlyAccessSuccessDone) earlyAccessSuccessDone.hidden = true;
    if (storeModal) storeModal.setAttribute("aria-labelledby", "store-modal-success-title");
    if (earlyAccessThoughtValue) setThoughtNiche(earlyAccessThoughtValue);
    const firstChip = earlyAccessThoughts && earlyAccessThoughts.querySelector("[data-thought-niche]");
    if (firstChip) firstChip.focus();
  }

  function showEarlyAccessSuccess() {
    if (earlyAccessFormWrap) earlyAccessFormWrap.hidden = true;
    if (earlyAccessSuccess) earlyAccessSuccess.hidden = false;
    if (alreadySavedMood()) showEarlyAccessDone();
    else showEarlyAccessAsk();
  }

  function showEarlyAccessForm() {
    if (earlyAccessFormWrap) earlyAccessFormWrap.hidden = false;
    if (earlyAccessSuccess) earlyAccessSuccess.hidden = true;
    if (storeModal) storeModal.setAttribute("aria-labelledby", "store-modal-title");
  }

  function openStoreModal(platform, returnFocus, forceForm) {
    if (!storeModal) return;
    storeModalReturnFocus = returnFocus || null;
    earlyAccessPlatformValue =
      platform === "ios" || platform === "android" ? platform : "";
    if (storeModalCountdown) {
      storeModalCountdown.textContent = launchCountdownCopy();
      storeModalCountdown.hidden = false;
    }
    setEarlyAccessError("");
    const showForm = Boolean(forceForm) || !alreadyJoinedEarlyAccess();
    if (showForm) showEarlyAccessForm();
    else showEarlyAccessSuccess();
    storeModalAnim += 1;
    const id = storeModalAnim;
    storeModal.hidden = false;
    storeModal.classList.remove("is-closing");
    document.body.classList.add("store-modal-open");
    void storeModal.offsetWidth;
    if (id !== storeModalAnim) return;
    storeModal.classList.add("is-open");
    if (!showForm) {
      const focusTarget = alreadySavedMood()
        ? earlyAccessSuccessDone && earlyAccessSuccessDone.querySelector("[data-store-modal-close]")
        : earlyAccessThoughts && earlyAccessThoughts.querySelector("[data-thought-niche]");
      if (focusTarget) focusTarget.focus();
      return;
    }
    if (earlyAccessEmail) earlyAccessEmail.focus();
  }

  function closeStoreModal() {
    if (!storeModal || storeModal.hidden) return;
    storeModalAnim += 1;
    const id = storeModalAnim;
    storeModal.classList.remove("is-open");
    const card = storeModal.querySelector(".store-modal-card");
    waitForMotion(card, 220, () => {
      if (id !== storeModalAnim) return;
      storeModal.hidden = true;
      document.body.classList.remove("store-modal-open");
      if (storeModalReturnFocus) storeModalReturnFocus.focus();
    });
  }

  function openAskUrl(url) {
    // Anchor click keeps the full query string more reliably than window.open
    // across desktop browsers (ChatGPT/Claude SPA deep links).
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function runAskAction(action) {
    const q = encodeURIComponent(ASK_PROMPT);
    if (action === "ask-chatgpt") {
      openAskUrl("https://chatgpt.com/?q=" + q);
      return;
    }
    if (action === "ask-claude") {
      openAskUrl("https://claude.ai/new?q=" + q);
      return;
    }
    if (action === "ask-perplexity") {
      openAskUrl("https://www.perplexity.ai/search?q=" + q);
    }
  }

  document.querySelectorAll(".ask-ai [data-action]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      void runAskAction(btn.getAttribute("data-action"));
    });
  });

  earlyAccessCtas.forEach((earlyAccessCta) => {
    earlyAccessCta.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      recordEarlyAccessInterest();
      openStoreModal(
        "",
        earlyAccessCta,
        earlyAccessCta.hasAttribute("data-early-access-form")
      );
    });
  });

  const heroPhone = document.querySelector("[data-hero-phone]");
  const phoneTabs = Array.from(document.querySelectorAll("[data-phone-tab]"));

  function setHeroScreen(screen) {
    if (!heroPhone) return;
    heroPhone.setAttribute("data-screen", screen);
    phoneTabs.forEach((tab) => {
      const on = tab.getAttribute("data-phone-tab") === screen;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
    });
  }

  phoneTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      setHeroScreen(tab.getAttribute("data-phone-tab") || "feed");
    });
  });

  const TOPICS = {
    "late-night": {
      chip: "Late night",
      title: "Can't sleep. Want to talk.",
      copy: "A private chat opens only if both people want this conversation.",
    },
    career: {
      chip: "Career",
      title: "Weighing a job change.",
      copy: "Match on the decision, then talk it through one-on-one.",
    },
    advise: {
      chip: "Advice",
      title: "Need a second opinion.",
      copy: "Ask for advice without putting your real name on the feed.",
    },
    study: {
      chip: "Study",
      title: "Stuck on a chapter. Talk it out.",
      copy: "A quiet 1:1 for the thing you are actually working through.",
    },
    listen: {
      chip: "Just listen",
      title: "Rough day. Need someone.",
      copy: "Sometimes the topic is simply being heard.",
    },
    debate: {
      chip: "Debate",
      title: "I want a real argument.",
      copy: "Start from the take, not from a profile.",
    },
  };

  const topicButtons = Array.from(document.querySelectorAll("[data-topic]"));
  const topicChip = document.querySelector("[data-topic-chip]");
  const topicTitle = document.querySelector("[data-topic-title]");
  const topicCopy = document.querySelector("[data-topic-copy]");

  function setTopic(id) {
    const scene = TOPICS[id];
    if (!scene) return;
    topicButtons.forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-topic") === id);
    });
    if (topicChip) topicChip.textContent = scene.chip;
    if (topicTitle) topicTitle.textContent = scene.title;
    if (topicCopy) topicCopy.textContent = scene.copy;
    setHeroScreen("feed");
    const focus = heroPhone && heroPhone.querySelector(".ui-feed .mood-card.is-focus");
    if (focus) {
      const chip = focus.querySelector(".mood-chip");
      const line = focus.querySelector("p");
      if (chip) chip.textContent = scene.chip;
      if (line) line.textContent = scene.title;
    }
  }

  topicButtons.forEach((btn) => {
    btn.addEventListener("click", () => setTopic(btn.getAttribute("data-topic")));
  });

  const THOUGHTS = {
    thinking: {
      niche: "cant_stop_thinking",
      chip: "Late night",
      title: "Can't sleep. My mind won't stop.",
      copy: "A private chat opens only if both people want this conversation.",
      lines: [
        ["them", "Want to say what's looping?"],
        ["me", "Same three thoughts. I can't put them down."],
        ["them", "Start with the one that showed up first."],
      ],
    },
    debate: {
      niche: "debate",
      chip: "Debate",
      title: "Is giving up your twenties worth it?",
      copy: "Start from the take, not from a profile.",
      lines: [
        ["them", "Depends what you think a twenty is for."],
        ["me", "Building something, or actually living it?"],
        ["them", "Those aren't the same trade for everyone."],
      ],
    },
    perspective: {
      niche: "honest_perspective",
      chip: "Career",
      title: "I need an unbiased take on a decision.",
      copy: "Ask without putting your real name on the feed.",
      lines: [
        ["them", "What's the decision, in one sentence?"],
        ["me", "Stay, or take the offer and start over."],
        ["them", "What do you lose if you stay another year?"],
      ],
    },
    talk: {
      niche: "someone_to_talk",
      chip: "Just listen",
      title: "Rough day. Need someone.",
      copy: "Sometimes the topic is simply being heard.",
      lines: [
        ["them", "I'm here. What happened?"],
        ["me", "Nothing dramatic. I just don't want to sit with it alone."],
        ["them", "That's enough of a reason."],
      ],
    },
    else: {
      niche: "custom",
      chip: "Open",
      title: "Something else is on my mind.",
      copy: "Post the topic you actually want to talk through.",
      lines: [
        ["them", "Say it the way you'd say it to a friend."],
        ["me", "It's specific. I don't want a public thread."],
        ["them", "Then we keep it to this chat."],
      ],
    },
  };

  const thoughtButtons = Array.from(document.querySelectorAll("[data-thought]"));
  const thoughtScene = document.querySelector("[data-hero-thought-scene]");
  const thoughtChip = document.querySelector("[data-hero-thought-chip]");
  const thoughtTitle = document.querySelector("[data-hero-thought-title]");
  const thoughtCopy = document.querySelector("[data-hero-thought-copy]");
  const heroFeedChip = document.querySelector("[data-hero-feed-chip]");
  const heroFeedLine = document.querySelector("[data-hero-feed-line]");
  const heroChatTopic = document.querySelector("[data-hero-chat-topic]");
  const heroChatLines = document.querySelector("[data-hero-chat-lines]");

  function setThought(id) {
    const scene = THOUGHTS[id];
    if (!scene) return;
    thoughtButtons.forEach((btn) => {
      const on = btn.getAttribute("data-thought") === id;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (thoughtScene) thoughtScene.hidden = false;
    if (thoughtChip) thoughtChip.textContent = scene.chip;
    if (thoughtTitle) thoughtTitle.textContent = scene.title;
    if (thoughtCopy) thoughtCopy.textContent = scene.copy;
    if (heroFeedChip) heroFeedChip.textContent = scene.chip;
    if (heroFeedLine) heroFeedLine.textContent = scene.title;
    if (heroChatTopic) heroChatTopic.textContent = scene.title;
    if (heroChatLines) {
      heroChatLines.replaceChildren();
      scene.lines.forEach(([who, text]) => {
        const bubble = document.createElement("div");
        bubble.className = "bubble " + who;
        bubble.textContent = text;
        heroChatLines.appendChild(bubble);
      });
    }
    setThoughtNiche(scene.niche);
    setHeroScreen("chat");
  }

  thoughtButtons.forEach((btn) => {
    btn.addEventListener("click", () => setThought(btn.getAttribute("data-thought")));
  });

  recordLandingVisit();

  document.querySelectorAll("[data-launch-countdown]").forEach((el) => {
    el.textContent = launchCountdownCopy();
  });

  const headerCta = document.querySelector("[data-header-cta]");
  const dockCta = document.querySelector("[data-dock-cta]");
  const heroCta = document.querySelector("[data-hero-cta]");
  const closeCta = document.querySelector(".close-cta .cta-row");
  let heroCtaVisible = true;
  let closeCtaVisible = false;

  function setStickyCta() {
    const show = !heroCtaVisible && !closeCtaVisible;
    if (headerCta) headerCta.hidden = !show;
    if (dockCta) dockCta.hidden = !show;
  }

  if ("IntersectionObserver" in window) {
    const ctaObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.target === heroCta) heroCtaVisible = entry.isIntersecting;
          if (entry.target === closeCta) closeCtaVisible = entry.isIntersecting;
        });
        setStickyCta();
      },
      { threshold: 0.15 }
    );
    if (heroCta) ctaObserver.observe(heroCta);
    if (closeCta) ctaObserver.observe(closeCta);
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealTargets = Array.from(
    document.querySelectorAll(".land-section, .trust-band")
  );
  if (!reduceMotion && "IntersectionObserver" in window) {
    revealTargets.forEach((el) => el.classList.add("reveal"));
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16, rootMargin: "0px 0px -8% 0px" }
    );
    revealTargets.forEach((el) => revealObserver.observe(el));
  }

  if (storeModal) {
    storeModal.querySelectorAll("[data-store-modal-close]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        closeStoreModal();
      });
    });
  }

  if (earlyAccessThoughts) {
    earlyAccessThoughts.querySelectorAll("[data-thought-niche]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = btn.getAttribute("data-thought-niche");
        setThoughtNiche(earlyAccessThoughtValue === next ? "" : next);
        setMoodError("");
      });
    });
  }

  async function postEarlyAccess(body) {
    const response = await fetch(API_EARLY_ACCESS, {
      method: "POST",
      mode: "cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await response.json().catch(() => ({}));
    return { response, payload };
  }

  if (earlyAccessForm) {
    earlyAccessForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = ((earlyAccessEmail && earlyAccessEmail.value) || "").trim();
      const website = ((earlyAccessWebsite && earlyAccessWebsite.value) || "").trim();
      if (!email || email.indexOf("@") < 1) {
        setEarlyAccessError("Enter a valid email address.");
        if (earlyAccessEmail) earlyAccessEmail.focus();
        return;
      }
      setEarlyAccessError("");
      if (earlyAccessSubmit) {
        earlyAccessSubmit.disabled = true;
        earlyAccessSubmit.textContent = "Saving…";
      }
      try {
        const { response, payload } = await postEarlyAccess({
          email: email,
          platform: earlyAccessPlatformValue || null,
          niche_id: null,
          description: null,
          source: landingSource() || null,
          website: website || null,
        });
        if (!response.ok) {
          const message =
            (payload && payload.error && payload.error.message) ||
            "Could not save. Try again.";
          setEarlyAccessError(message);
          if (earlyAccessEmail) earlyAccessEmail.focus();
          return;
        }
        markJoinedEarlyAccess(email);
        showEarlyAccessSuccess();
      } catch {
        setEarlyAccessError("Could not save. Try again.");
      } finally {
        if (earlyAccessSubmit) {
          earlyAccessSubmit.disabled = false;
          earlyAccessSubmit.textContent = "Join early access";
        }
      }
    });
  }

  if (earlyAccessMoodForm) {
    earlyAccessMoodForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (moodSaving || alreadySavedMood()) return;
      const email = storedJoinedEmail();
      const description = ((earlyAccessMoodDescription && earlyAccessMoodDescription.value) || "").trim();
      if (!email) {
        setMoodError("Join with your email first.");
        return;
      }
      if (!earlyAccessThoughtValue) {
        setMoodError("Pick a conversation, or skip for now.");
        return;
      }
      if (earlyAccessThoughtValue === "custom" && !description) {
        setMoodError("Write the topic you would want to talk about.");
        if (earlyAccessMoodDescription) earlyAccessMoodDescription.focus();
        return;
      }
      setMoodError("");
      moodSaving = true;
      if (earlyAccessMoodSubmit) {
        earlyAccessMoodSubmit.disabled = true;
        earlyAccessMoodSubmit.textContent = "Saving…";
      }
      if (earlyAccessMoodSkip) earlyAccessMoodSkip.disabled = true;
      try {
        const { response, payload } = await postEarlyAccess({
          email: email,
          platform: earlyAccessPlatformValue || null,
          niche_id: earlyAccessThoughtValue,
          description: description || null,
          source: landingSource() || null,
        });
        if (!response.ok) {
          const message =
            (payload && payload.error && payload.error.message) ||
            "Could not save. Try again.";
          setMoodError(message);
          return;
        }
        markSavedMood();
        showEarlyAccessDone();
      } catch {
        setMoodError("Could not save. Try again.");
      } finally {
        moodSaving = false;
        if (earlyAccessMoodSubmit) {
          earlyAccessMoodSubmit.disabled = false;
          earlyAccessMoodSubmit.textContent = "Save my preference →";
        }
        if (earlyAccessMoodSkip) earlyAccessMoodSkip.disabled = false;
      }
    });
  }

  if (earlyAccessMoodSkip) {
    earlyAccessMoodSkip.addEventListener("click", () => {
      if (moodSaving || alreadySavedMood()) return;
      markSavedMood();
      showEarlyAccessDone();
    });
  }

  if (earlyAccessShare) {
    earlyAccessShare.addEventListener("click", async () => {
      const copied = await copyText("https://oldo.social/", earlyAccessShareToast, "Link copied!");
      if (!copied) return;
      if (earlyAccessShareLabel) earlyAccessShareLabel.textContent = "Link copied!";
      if (shareResetTimer) window.clearTimeout(shareResetTimer);
      shareResetTimer = window.setTimeout(() => {
        if (earlyAccessShareLabel) earlyAccessShareLabel.textContent = "Copy invite link";
      }, 1800);
    });
  }

  document.addEventListener("click", (e) => {
    const t = e.target;
    if (siteNav && navToggle && !siteNav.contains(t) && !navToggle.contains(t)) {
      closeNav();
      return;
    }
    closeAllMenus();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (storeModal && !storeModal.hidden) {
        closeStoreModal();
        return;
      }
      closeAllMenus();
      closeNav();
    }
  });

  window.addEventListener("resize", () => {
    if (window.matchMedia("(min-width: 768px)").matches) {
      closeNav();
    }
  });
})();
