document.addEventListener("DOMContentLoaded", () => {
  const key = "everydaySavingsChallengeV1";
  const dateKey = "everydaySavingsChallengeStartV1";
  const target = 365 * 366 / 2;
  const byId = id => document.getElementById(id);
  const grid = byId("amount-grid");
  const status = byId("storage-status");
  const filterButtons = [...document.querySelectorAll("[data-filter]")];
  let saved = new Set();
  let startedAt = null;
  let filter = "all";
  let proposed = [];
  const preview = byId("deposit-preview");
  const depositInput = byId("deposit-amount");
  const preference = byId("deposit-preference");
  function clearPreview() {
    proposed = [];
    preview.hidden = true;
    byId("deposit-status").textContent = "";
  }
  try {
    const stored = JSON.parse(localStorage.getItem(key) || "[]");
    if (Array.isArray(stored)) saved = new Set(stored.filter(n => Number.isInteger(n) && n >= 1 && n <= 365));
    const date = localStorage.getItem(dateKey);
    if (date && !Number.isNaN(Date.parse(date))) startedAt = date;
  } catch {
    status.textContent = "Saved progress could not be read in this browser.";
  }
  const money = amount => "৳" + amount.toLocaleString("en-US");
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify([...saved]));
      if (startedAt) localStorage.setItem(dateKey, startedAt);
      else localStorage.removeItem(dateKey);
      status.textContent = "";
    } catch {
      status.textContent = "Browser storage is unavailable. Your changes may be lost when you leave.";
    }
  }
  const tiles = [];
  for (let amount = 1; amount <= 365; amount += 1) {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "amount-tile";
    tile.textContent = String(amount);
    tile.addEventListener("click", () => {
      clearPreview();
      if (saved.has(amount)) saved.delete(amount);
      else {
        if (!startedAt && saved.size === 0) startedAt = new Date().toISOString();
        saved.add(amount);
      }
      persist();
      render();
    });
    tiles.push(tile);
    grid.append(tile);
  }
  function render() {
    const total = [...saved].reduce((sum, amount) => sum + amount, 0);
    byId("saved-total").textContent = money(total);
    byId("remaining-total").textContent = money(target - total);
    byId("progress-count").textContent = saved.size + " of 365 amounts saved";
    byId("start-date").textContent = startedAt
      ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(startedAt))
      : saved.size ? "Not recorded" : "Not started yet";
    const percent = Math.round(saved.size / 365 * 100);
    byId("progress-percent").textContent = percent + "%";
    byId("progress-fill").style.width = percent + "%";
    byId("progress-track").setAttribute("aria-valuenow", String(saved.size));
    let visible = 0;
    tiles.forEach((tile, index) => {
      const amount = index + 1;
      const isSaved = saved.has(amount);
      tile.setAttribute("aria-pressed", String(isSaved));
      tile.setAttribute("aria-label", money(amount) + ", day " + amount + (isSaved ? ", saved" : ", pending"));
      tile.title = "Day " + amount + " · " + money(amount);
      tile.hidden = filter === "saved" ? !isSaved : filter === "pending" ? isSaved : false;
      if (!tile.hidden) visible += 1;
    });
    byId("empty-filter").hidden = visible > 0;
    byId("reset-progress").disabled = saved.size === 0 && !startedAt;
  }
  filterButtons.forEach(button => button.addEventListener("click", () => {
    filter = button.dataset.filter;
    filterButtons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    render();
  }));
  function shuffle(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  function chooseAmounts(amount, largeShare) {
    const available = Array.from({ length: 365 }, (_, i) => i + 1).filter(n => !saved.has(n));
    const totalAvailable = available.reduce((sum, n) => sum + n, 0);
    if (amount > totalAvailable) return null;
    const large = available.filter(n => n > 100);
    const small = available.filter(n => n <= 100);
    const desiredCount = Math.min(available.length, Math.max(5, Math.ceil(amount / 170) + 2));
    let best = null;
    let bestScore = Infinity;
    // Try several mixes, finishing each candidate with an exact two-amount match.
    for (let attempt = 0; attempt < 100 && desiredCount >= 2; attempt++) {
      const picked = [];
      const pool = new Set(available);
      let left = amount;
      const count = Math.max(2, Math.min(available.length, desiredCount + (attempt % 5) - 2));
      const largeCount = Math.round(count * largeShare);
      const wanted = shuffle(Array.from({ length: count }, (_, i) => i < largeCount));
      for (let i = 0; i < count - 2; i++) {
        const candidates = shuffle(wanted[i] ? large : small).filter(n => pool.has(n) && n < left);
        if (!candidates.length) break;
        const n = candidates[0];
        picked.push(n);
        pool.delete(n);
        left -= n;
      }
      if (picked.length !== count - 2) continue;
      for (const a of shuffle([...pool])) {
        const b = left - a;
        if (a >= b || !pool.has(b)) continue;
        const candidate = [...picked, a, b];
        const ratio = candidate.filter(n => n > 100).length / candidate.length;
        const score = Math.abs(ratio - largeShare) * 10 + Math.abs(candidate.length - desiredCount) * 0.35;
        if (score < bestScore) { best = candidate; bestScore = score; }
      }
    }
    if (best) return best.sort((a, b) => a - b);
    // Exact subset-sum fallback for sparse boards and unusual deposit amounts.
    const order = shuffle(available);
    const mask = (1n << BigInt(amount + 1)) - 1n;
    const reachable = [1n];
    for (const n of order) reachable.push((reachable[reachable.length - 1] | (reachable[reachable.length - 1] << BigInt(n))) & mask);
    if (((reachable[order.length] >> BigInt(amount)) & 1n) === 0n) return null;
    const result = [];
    let left = amount;
    for (let i = order.length; i > 0 && left > 0; i--) {
      if (((reachable[i - 1] >> BigInt(left)) & 1n) !== 0n) continue;
      result.push(order[i - 1]);
      left -= order[i - 1];
    }
    return result.sort((a, b) => a - b);
  }
  document.querySelectorAll("[data-deposit]").forEach(button => {
    button.addEventListener("click", () => {
      depositInput.value = button.dataset.deposit;
      clearPreview();
      depositInput.focus();
    });
  });
  depositInput.addEventListener("input", clearPreview);
  preference.addEventListener("change", clearPreview);
  byId("deposit-form").addEventListener("submit", event => {
    event.preventDefault();
    clearPreview();
    const amount = Number(depositInput.value);
    if (!Number.isInteger(amount) || amount < 1 || amount > target) return;
    proposed = chooseAmounts(amount, Number(preference.value) / 100) || [];
    if (!proposed.length) {
      byId("deposit-status").textContent = "No exact combination of remaining amounts adds up to " + money(amount) + ". Try a different deposit.";
      return;
    }
    const largeCount = proposed.filter(n => n > 100).length;
    byId("deposit-preview-title").textContent = money(amount) + " across " + proposed.length + " amounts";
    byId("deposit-preview-detail").textContent = largeCount + " large · " + (proposed.length - largeCount) + " small. Review before marking these as saved.";
    byId("deposit-chips").replaceChildren(...proposed.map(n => {
      const chip = document.createElement("span");
      chip.textContent = money(n);
      return chip;
    }));
    preview.hidden = false;
  });
  byId("cancel-deposit").addEventListener("click", clearPreview);
  byId("reload-deposit").addEventListener("click", () => {
    byId("deposit-form").requestSubmit();
  });
  byId("apply-deposit").addEventListener("click", () => {
    if (!proposed.length || proposed.some(n => saved.has(n))) return clearPreview();
    const amount = proposed.reduce((sum, n) => sum + n, 0);
    if (!startedAt && saved.size === 0) startedAt = new Date().toISOString();
    proposed.forEach(n => saved.add(n));
    persist();
    render();
    clearPreview();
    depositInput.value = "";
    byId("deposit-status").textContent = money(amount) + " marked as saved.";
  });
  const resetDialog = byId("reset-dialog");
  let resetStep = 1;
  function showResetStep(step) {
    resetStep = step;
    byId("reset-step").textContent = "RESET PROGRESS · " + step + " OF 2";
    byId("reset-title").textContent = step === 1 ? "Reset your challenge?" : "Confirm permanent reset";
    byId("reset-description").textContent = step === 1
      ? "This will remove all your saved marks and the start date."
      : "Your " + saved.size + " saved marks will be removed from this browser. This cannot be undone.";
    byId("confirm-reset").textContent = step === 1 ? "Continue" : "Yes, reset progress";
    byId("confirm-reset").classList.toggle("final-reset", step === 2);
  }
  byId("reset-progress").addEventListener("click", () => {
    if (!saved.size && !startedAt) return;
    showResetStep(1);
    resetDialog.showModal();
    byId("cancel-reset").focus();
  });
  byId("cancel-reset").addEventListener("click", () => resetDialog.close());
  byId("confirm-reset").addEventListener("click", () => {
    if (resetStep === 1) {
      showResetStep(2);
      byId("cancel-reset").focus();
      return;
    }
    saved.clear();
    startedAt = null;
    clearPreview();
    persist();
    render();
    resetDialog.close();
  });
  render();
});
