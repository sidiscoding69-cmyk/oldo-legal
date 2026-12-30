(() => {
  const API_BASE =
    location.hostname === "localhost" || location.hostname === "127.0.0.1"
      ? "http://127.0.0.1:8000"
      : "https://api.oldo.social";
  const STORE_KEY = "oldo.dashboard";
  const lock = document.querySelector("[data-dashboard-lock]");
  const panel = document.querySelector("[data-dashboard-panel]");
  const form = document.querySelector("[data-dashboard-login]");
  const passwordInput = document.querySelector("[data-dashboard-password]");
  const pinInput = document.querySelector("[data-dashboard-pin]");
  const errorEl = document.querySelector("[data-dashboard-error]");
  const refreshBtn = document.querySelector("[data-dashboard-refresh]");
  const logoutBtn = document.querySelector("[data-dashboard-logout]");
  const updatedEl = document.querySelector("[data-dashboard-updated]");
  const landingVisitsEl = document.querySelector("[data-landing-visits]");
  const landingUniqueEl = document.querySelector("[data-landing-unique]");
  const landingSourcesEl = document.querySelector("[data-landing-sources]");
  const earlyAccessClicksEl = document.querySelector("[data-early-access-clicks]");
  const earlyAccessUniqueEl = document.querySelector("[data-early-access-unique]");
  const signupEl = document.querySelector("[data-signup-count]");
  const rowsEl = document.querySelector("[data-dashboard-rows]");
  const emptyEl = document.querySelector("[data-dashboard-empty]");
  let timer = 0;
  let memoryCreds = null;
  let loadId = 0;

  document.documentElement.setAttribute("data-theme", "light");

  function setError(message) {
    if (!errorEl) return;
    errorEl.hidden = !message;
    errorEl.textContent = message || "";
  }

  function clearStoredCreds() {
    memoryCreds = null;
    try {
      sessionStorage.removeItem(STORE_KEY);
      localStorage.removeItem(STORE_KEY);
    } catch {
      /* ignore */
    }
  }

  function showLock() {
    if (lock) lock.hidden = false;
    if (panel) panel.hidden = true;
    if (timer) {
      clearInterval(timer);
      timer = 0;
    }
  }

  function lockDashboard() {
    loadId += 1;
    const wasOpen = Boolean(memoryCreds) || (panel && !panel.hidden);
    clearStoredCreds();
    if (wasOpen) {
      if (passwordInput) passwordInput.value = "";
      if (pinInput) pinInput.value = "";
    }
    if (rowsEl) rowsEl.replaceChildren();
    if (landingVisitsEl) landingVisitsEl.textContent = "0";
    if (landingUniqueEl) landingUniqueEl.textContent = "0";
    if (landingSourcesEl) landingSourcesEl.textContent = "";
    if (earlyAccessClicksEl) earlyAccessClicksEl.textContent = "0";
    if (earlyAccessUniqueEl) earlyAccessUniqueEl.textContent = "0";
    if (signupEl) signupEl.textContent = "0";
    if (updatedEl) updatedEl.textContent = "";
    showLock();
  }

  function showPanel() {
    if (lock) lock.hidden = true;
    if (panel) panel.hidden = false;
    if (!timer) timer = setInterval(() => loadDashboard(memoryCreds, false), 15000);
  }

  function formatWhen(value) {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString();
  }

  function render(data) {
    if (landingVisitsEl) {
      landingVisitsEl.textContent = String(data.landing_visits ?? 0);
    }
    if (landingUniqueEl) {
      landingUniqueEl.textContent = String(data.landing_unique ?? 0);
    }
    if (landingSourcesEl) {
      const sources = Array.isArray(data.landing_sources) ? data.landing_sources : [];
      landingSourcesEl.textContent = sources.length
        ? "Sources: " + sources.map((row) => row.source + " " + row.count).join(" · ")
        : "Sources: none yet";
    }
    if (earlyAccessClicksEl) {
      earlyAccessClicksEl.textContent = String(data.early_access_clicks ?? 0);
    }
    if (earlyAccessUniqueEl) {
      earlyAccessUniqueEl.textContent = String(data.early_access_unique ?? 0);
    }
    if (signupEl) signupEl.textContent = String(data.signup_count ?? 0);
    if (updatedEl) updatedEl.textContent = "Updated " + new Date().toLocaleTimeString();
    if (!rowsEl) return;
    rowsEl.replaceChildren();
    const signups = Array.isArray(data.signups) ? data.signups : [];
    if (emptyEl) emptyEl.hidden = signups.length > 0;
    signups.forEach((row) => {
      const tr = document.createElement("tr");
      [formatWhen(row.created_at), row.email || "—", row.platform || "—", row.niche || row.niche_id || "—", row.description || "—", row.source || "—"].forEach(
        (value) => {
          const td = document.createElement("td");
          td.textContent = value;
          tr.appendChild(td);
        }
      );
      rowsEl.appendChild(tr);
    });
  }

  async function loadDashboard(creds, fromLogin) {
    if (!creds || !creds.password || !creds.pin) {
      lockDashboard();
      return;
    }
    const requestId = ++loadId;
    try {
      const response = await fetch(API_BASE + "/v1/public/dashboard", {
        headers: {
          Authorization: "Bearer " + creds.password,
          "X-Dashboard-Pin": creds.pin,
        },
      });
      const payload = await response.json().catch(() => ({}));
      if (requestId !== loadId) return;
      if (response.status === 401) {
        lockDashboard();
        setError("Wrong password or number.");
        return;
      }
      if (!response.ok) {
        const message =
          (payload && payload.error && payload.error.message) || "Could not load the dashboard.";
        if (fromLogin) setError(message);
        return;
      }
      memoryCreds = { password: creds.password, pin: creds.pin };
      setError("");
      showPanel();
      render(payload);
    } catch {
      if (fromLogin) setError("Could not load the dashboard.");
    }
  }

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const password = ((passwordInput && passwordInput.value) || "").trim();
      const pin = ((pinInput && pinInput.value) || "").trim();
      if (!password || !pin) {
        setError("Enter the password and number.");
        return;
      }
      if (!/^[0-9]+$/.test(pin)) {
        setError("The number must be digits only.");
        return;
      }
      void loadDashboard({ password, pin }, true);
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener("click", () => {
      void loadDashboard(memoryCreds, false);
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      lockDashboard();
    });
  }

  window.addEventListener("pagehide", lockDashboard);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) lockDashboard();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") lockDashboard();
  });

  lockDashboard();
})();
