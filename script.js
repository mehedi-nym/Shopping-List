document.addEventListener("DOMContentLoaded", () => {
  const itemForm = document.getElementById("item-form");
  const itemName = document.getElementById("item-name");
  const itemPrice = document.getElementById("item-price");
  const itemList = document.getElementById("item-list");
  const totalPriceEl = document.getElementById("total-price");
  const clearAllBtn = document.getElementById("clear-all");
  const printBtn = document.getElementById("print-list");
  const emptyState = document.getElementById("empty-state");
  const listCount = document.getElementById("list-count");
  let savedItems = [];
  try {
    savedItems = JSON.parse(localStorage.getItem("shoppingList") || "[]");
  } catch {
    localStorage.removeItem("shoppingList");
  }
  let items = Array.isArray(savedItems) ? savedItems.filter(item => item && typeof item.name === "string" && Number.isFinite(Number(item.price))) : [];
  const formatMoney = amount => Number(amount).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const dateEl = document.getElementById("today-date");
  if (dateEl) {
    dateEl.textContent = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" }).format(new Date());
  }

  function updateList() {
    itemList.replaceChildren();
    let total = 0;
    items.forEach((item, index) => {
      const li = document.createElement("li");
      const name = document.createElement("span");
      name.className = "item-name-text";
      name.textContent = item.name;
      const price = document.createElement("span");
      price.className = "item-price-text";
      price.textContent = `৳${formatMoney(Number(item.price))}`;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "delete-btn";
      remove.dataset.index = String(index);
      remove.setAttribute("aria-label", `Remove ${item.name}`);
      remove.textContent = "×";
      li.append(name, price, remove);
      itemList.append(li);
      total += Number(item.price);
    });
    emptyState.hidden = items.length > 0;
    itemList.hidden = items.length === 0;
    listCount.textContent = String(items.length);
    totalPriceEl.textContent = formatMoney(total);
    document.getElementById("print-count").textContent = `${items.length} ${items.length === 1 ? "item" : "items"}`;
    document.getElementById("print-total").textContent = formatMoney(total);
    localStorage.setItem("shoppingList", JSON.stringify(items));
  }

  itemForm.addEventListener("submit", event => {
    event.preventDefault();
    const name = itemName.value.trim();
    const price = Number(itemPrice.value);
    if (!name || !Number.isFinite(price) || price < 0) return;
    items.push({ name, price });
    updateList();
    itemForm.reset();
    itemName.focus();
  });

  itemList.addEventListener("click", event => {
    const button = event.target.closest(".delete-btn");
    if (!button) return;
    items.splice(Number(button.dataset.index), 1);
    updateList();
  });

  clearAllBtn.addEventListener("click", () => {
    if (items.length && confirm("Clear every item from your shopping list?")) {
      items = [];
      updateList();
    }
  });

  printBtn.addEventListener("click", () => {
    document.getElementById("created-date").textContent = `Created ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date())}`;
    window.print();
  });

  updateList();
});
