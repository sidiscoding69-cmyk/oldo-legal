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
  const errorEl = document.querySelector("[data-dashboard-error]");
  const refreshBtn = document.querySelector("[data-dashboard-refresh]");
  const logoutBtn = document.querySelector("[data-dashboard-logout]");
  const updatedEl = document.querySelector("[data-dashboard-updated]");
  const androidEl = document.querySelector("[data-android-clicks]");
  const iosEl = document.querySelector("[data-ios-clicks]");
  const signupEl = document.querySelector("[data-signup-count]");
  const rowsEl = document.querySelector("[data-dashboard-rows]");
  const emptyEl = document.querySelector("[data-dashboard-empty]");
  let timer = 0;

  function setError(message) {
    if (!errorEl) return;
    errorEl.hidden = !message;
    errorEl.textContent = message || "";
  }

  function storedPassword() {
    try {
      return sessionStorage.getItem(STORE_KEY) || "";
    } catch {
      return "";
    }
  }

  function savePassword(value) {
    try {
      sessionStorage.setItem(STORE_KEY, value);
    } catch {
      /* ignore */
    }
  }

  function clearPassword() {
    try {
      sessionStorage.removeItem(STORE_KEY);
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

  function showPanel() {
    if (lock) lock.hidden = true;
    if (panel) panel.hidden = false;
    if (!timer) timer = setInterval(() => loadDashboard(storedPassword(), false), 15000);
  }

  function formatWhen(value) {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString();
  }

  function render(data) {
    if (androidEl) androidEl.textContent = String(data.android_clicks ?? 0);
    if (iosEl) iosEl.textContent = String(data.ios_clicks ?? 0);
    if (signupEl) signupEl.textContent = String(data.signup_count ?? 0);
    if (updatedEl) updatedEl.textContent = "Updated " + new Date().toLocaleTimeString();
    if (!rowsEl) return;
    rowsEl.replaceChildren();
    const signups = Array.isArray(data.signups) ? data.signups : [];
    if (emptyEl) emptyEl.hidden = signups.length > 0;
    signups.forEach((row) => {
      const tr = document.createElement("tr");
      [formatWhen(row.created_at), row.email || "—", row.platform || "—", row.niche || row.niche_id || "—", row.description || "—"].forEach(
        (value) => {
          const td = document.createElement("td");
          td.textContent = value;
          tr.appendChild(td);
        }
      );
      rowsEl.appendChild(tr);
    });
  }

  async function loadDashboard(password, fromLogin) {
    if (!password) {
      showLock();
      return;
    }
    try {
      const response = await fetch(API_BASE + "/v1/public/dashboard", {
        headers: { Authorization: "Bearer " + password },
      });
      const payload = await response.json().catch(() => ({}));
      if (response.status === 401) {
        clearPassword();
        showLock();
        setError("Wrong password.");
        return;
      }
      if (!response.ok) {
        const message =
          (payload && payload.error && payload.error.message) || "Could not load the dashboard.";
        if (fromLogin) setError(message);
        return;
      }
      savePassword(password);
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
      if (!password) {
        setError("Enter the password.");
        return;
      }
      void loadDashboard(password, true);
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener("click", () => {
      void loadDashboard(storedPassword(), false);
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      clearPassword();
      if (passwordInput) passwordInput.value = "";
      showLock();
    });
  }

  const existing = storedPassword();
  if (existing) void loadDashboard(existing, false);
})();
