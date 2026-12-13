(() => {
  const LLMS = "https://oldo.social/llms.txt";
  const LLMS_FULL = "https://oldo.social/llms-full.txt";
  const ASK_PROMPT =
    "Tell me about Oldo, a social discovery platform where people connect through their current moods, thoughts and interests. Start by reading https://oldo.social/llms.txt. Explain what Oldo does, how it works, who it is for, and how it differs from dating apps, anonymous chat platforms and traditional social networks. Use the documentation as your primary source. If you cannot access it, tell me rather than making assumptions.";

  const API_IOS_INTEREST = "https://api.oldo.social/v1/public/ios-interest";
  const API_ANDROID_INTEREST = "https://api.oldo.social/v1/public/android-interest";

  const THEME_KEY = "oldo.theme";
  const menus = Array.from(document.querySelectorAll("[data-menu]"));
  const navToggle = document.querySelector("[data-nav-toggle]");
  const siteNav = document.querySelector("[data-site-nav]");
  const LAUNCH_AT = new Date(2026, 11, 25); // 25 Dec 2026 local
  const iosCtas = Array.from(document.querySelectorAll("[data-ios-cta]"));
  const androidCtas = Array.from(document.querySelectorAll("[data-android-cta]"));
  const storeModal = document.querySelector("[data-store-modal]");
  const storeModalCopy = document.querySelector("[data-store-modal-copy]");
  const storeModalCountdown = document.querySelector("[data-store-modal-countdown]");
  const askToast = document.querySelector("[data-ask-toast]");
  const themeToggle = document.querySelector("[data-theme-toggle]");
  let storeModalReturnFocus = null;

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

  function closeMenu(root) {
    const btn = root.querySelector("[data-menu-button]");
    const panel = root.querySelector("[data-menu-panel]");
    if (!btn || !panel) return;
    btn.setAttribute("aria-expanded", "false");
    panel.hidden = true;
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
    btn.setAttribute("aria-expanded", "true");
    panel.hidden = false;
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

  async function copyText(text, toastEl) {
    try {
      await navigator.clipboard.writeText(text);
      if (toastEl) {
        toastEl.textContent = "Copied";
        toastEl.hidden = false;
        window.setTimeout(() => {
          toastEl.hidden = true;
          toastEl.textContent = "";
        }, 1600);
      }
      return true;
    } catch {
      if (toastEl) {
        toastEl.textContent = "Copy failed";
        toastEl.hidden = false;
      }
      return false;
    }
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

  function recordStoreInterest(url) {
    // Prefer sendBeacon (survives tab backgrounding). Fall back to CORS fetch
    // so failures are visible in DevTools once the API allows oldo.social.
    try {
      if (navigator.sendBeacon) {
        const ok = navigator.sendBeacon(
          url,
          new Blob(["1"], { type: "text/plain" })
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
        body: "1",
        keepalive: true,
      }).catch(() => {});
    } catch {
      /* demand ping is best-effort */
    }
  }

  function recordIosInterest() {
    recordStoreInterest(API_IOS_INTEREST);
  }

  function recordAndroidInterest() {
    recordStoreInterest(API_ANDROID_INTEREST);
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

  function openStoreModal(platform, returnFocus) {
    if (!storeModal) return;
    storeModalReturnFocus = returnFocus || null;
    if (storeModalCopy) {
      storeModalCopy.textContent =
        platform === "android"
          ? "Oldo for Android launches 25 December. Thanks for showing interest — it helps us prioritize the launch."
          : "Oldo for iOS launches 25 December. Thanks for showing interest — it helps us prioritize the launch.";
    }
    if (storeModalCountdown) {
      storeModalCountdown.textContent = launchCountdownCopy();
      storeModalCountdown.hidden = false;
    }
    storeModal.hidden = false;
    document.body.classList.add("store-modal-open");
    const ok = storeModal.querySelector(".store-modal-ok");
    if (ok) ok.focus();
  }

  function closeStoreModal() {
    if (!storeModal) return;
    storeModal.hidden = true;
    document.body.classList.remove("store-modal-open");
    if (storeModalReturnFocus) storeModalReturnFocus.focus();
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

  iosCtas.forEach((iosCta) => {
    iosCta.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      recordIosInterest();
      openStoreModal("ios", iosCta);
    });
  });

  androidCtas.forEach((androidCta) => {
    androidCta.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      recordAndroidInterest();
      openStoreModal("android", androidCta);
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
      chip: "Advise",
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

  document.querySelectorAll("[data-launch-countdown]").forEach((el) => {
    el.textContent = launchCountdownCopy();
  });

  const headerCta = document.querySelector("[data-header-cta]");
  const dockCta = document.querySelector("[data-dock-cta]");
  const heroCta = document.querySelector("[data-hero-cta]");

  function setStickyCta(show) {
    if (headerCta) headerCta.hidden = !show;
    if (dockCta) dockCta.hidden = !show;
  }

  if (heroCta && "IntersectionObserver" in window) {
    const ctaObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setStickyCta(entry && !entry.isIntersecting);
      },
      { threshold: 0.15 }
    );
    ctaObserver.observe(heroCta);
  }

  const proof = document.querySelector("[data-proof]");
  const proofAndroid = document.querySelector("[data-proof-android]");
  const proofIos = document.querySelector("[data-proof-ios]");

  function readCount(payload) {
    if (!payload || payload.ok !== true) return null;
    const n = Number(payload.count);
    return Number.isFinite(n) ? n : null;
  }

  Promise.all([
    fetch(API_ANDROID_INTEREST, { method: "GET", mode: "cors" }).then((r) => r.json()),
    fetch(API_IOS_INTEREST, { method: "GET", mode: "cors" }).then((r) => r.json()),
  ])
    .then(([android, ios]) => {
      const a = readCount(android);
      const i = readCount(ios);
      if (a === null || i === null || !proof) return;
      if (proofAndroid) proofAndroid.textContent = String(a);
      if (proofIos) proofIos.textContent = String(i);
      proof.hidden = false;
    })
    .catch(() => {
      /* Local preview cannot read live counts until the page is on oldo.social. */
    });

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
