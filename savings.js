document.addEventListener("DOMContentLoaded", () => {
  const key = "everydaySavingsChallengeV1";
  const target = 365 * 366 / 2;
  const byId = id => document.getElementById(id);
  const grid = byId("amount-grid");
  const status = byId("storage-status");
  const filterButtons = [...document.querySelectorAll("[data-filter]")];
  let saved = new Set();
  let filter = "all";
  try {
    const stored = JSON.parse(localStorage.getItem(key) || "[]");
    if (Array.isArray(stored)) saved = new Set(stored.filter(n => Number.isInteger(n) && n >= 1 && n <= 365));
  } catch {
    status.textContent = "Saved progress could not be read in this browser.";
  }
  const money = amount => "৳" + amount.toLocaleString("en-US");
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify([...saved]));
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
      if (saved.has(amount)) saved.delete(amount);
      else saved.add(amount);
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
    byId("reset-progress").disabled = saved.size === 0;
  }
  filterButtons.forEach(button => button.addEventListener("click", () => {
    filter = button.dataset.filter;
    filterButtons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    render();
  }));
  byId("reset-progress").addEventListener("click", () => {
    if (!saved.size || !confirm("Reset all saved amounts for this challenge?")) return;
    saved.clear();
    persist();
    render();
  });
  render();
});
