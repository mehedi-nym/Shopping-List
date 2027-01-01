document.addEventListener("DOMContentLoaded", () => {
  const itemForm = document.getElementById("item-form");
  const itemName = document.getElementById("item-name");
  const itemPrice = document.getElementById("item-price");
  const itemList = document.getElementById("item-list");
  const totalPriceEl = document.getElementById("total-price");
  const listCount = document.getElementById("list-count");
  const listSelect = document.getElementById("shopping-list-select");
  const formatMoney = amount => Number(amount).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const makeId = () => globalThis.crypto?.randomUUID?.() || String(Date.now()) + Math.random().toString(36).slice(2);

  let store;
  try {
    store = JSON.parse(localStorage.getItem("shoppingListsV1") || "null");
  } catch {
    store = null;
  }
  if (!store || !Array.isArray(store.lists)) {
    let previousItems = [];
    try {
      const legacy = JSON.parse(localStorage.getItem("shoppingList") || "[]");
      if (Array.isArray(legacy)) previousItems = legacy.filter(item => item && typeof item.name === "string" && Number.isFinite(Number(item.price)));
    } catch {
      previousItems = [];
    }
    store = { activeId: "default", lists: [{ id: "default", name: "My shopping list", items: previousItems }] };
    localStorage.setItem("shoppingListsV1", JSON.stringify(store));
  }
  if (!store.lists.length) {
    store.lists.push({ id: "default", name: "My shopping list", items: [] });
    store.activeId = "default";
  }
  if (!store.lists.some(list => list.id === store.activeId)) store.activeId = store.lists[0].id;

  const activeList = () => store.lists.find(list => list.id === store.activeId);
  function persist() {
    localStorage.setItem("shoppingListsV1", JSON.stringify(store));
  }
  function render() {
    listSelect.replaceChildren();
    store.lists.forEach(list => listSelect.append(new Option(list.name, list.id)));
    listSelect.value = store.activeId;
    const list = activeList();
    document.getElementById("active-list-name").textContent = list.name;
    document.getElementById("print-list-name").textContent = list.name;
    itemList.replaceChildren();
    let total = 0;
    list.items.forEach((item, index) => {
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
    document.getElementById("empty-state").hidden = list.items.length > 0;
    itemList.hidden = list.items.length === 0;
    listCount.textContent = String(list.items.length);
    totalPriceEl.textContent = formatMoney(total);
    document.getElementById("print-count").textContent = `${list.items.length} ${list.items.length === 1 ? "item" : "items"}`;
    document.getElementById("print-total").textContent = formatMoney(total);
    persist();
  }

  listSelect.addEventListener("change", () => {
    store.activeId = listSelect.value;
    render();
  });
  const deleteDialog = document.getElementById("delete-list-dialog");
  const deleteButton = document.getElementById("delete-list");
  deleteButton.addEventListener("click", () => {
    document.getElementById("delete-list-title").textContent = "Delete “" + activeList().name + "”?";
    deleteDialog.showModal();
    deleteDialog.querySelector(".dialog-cancel").focus();
  });
  deleteDialog.querySelectorAll(".dialog-close, .dialog-cancel").forEach(button => {
    button.addEventListener("click", () => deleteDialog.close());
  });
  document.getElementById("delete-list-form").addEventListener("submit", event => {
    event.preventDefault();
    store.lists = store.lists.filter(list => list.id !== store.activeId);
    if (!store.lists.length) store.lists.push({ id: makeId(), name: "My shopping list", items: [] });
    store.activeId = store.lists[0].id;
    render();
    deleteDialog.close();
    document.getElementById("new-list").focus();
  });
  const newListDialog = document.getElementById("new-list-dialog");
  const newListForm = document.getElementById("new-list-form");
  const newListName = document.getElementById("new-list-name");
  document.getElementById("new-list").addEventListener("click", () => {
    newListForm.reset();
    newListName.setCustomValidity("");
    newListDialog.showModal();
    newListName.focus();
  });
  newListDialog.querySelectorAll(".dialog-close, .dialog-cancel").forEach(button => {
    button.addEventListener("click", () => newListDialog.close());
  });
  newListDialog.addEventListener("click", event => {
    if (event.target !== newListDialog) return;
    const bounds = newListDialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) newListDialog.close();
  });
  newListName.addEventListener("input", () => newListName.setCustomValidity(""));
  newListForm.addEventListener("submit", event => {
    event.preventDefault();
    const name = newListName.value.trim();
    if (!name) {
      newListName.setCustomValidity("Enter a list name.");
      newListName.reportValidity();
      return;
    }
    const list = { id: makeId(), name, items: [] };
    store.lists.push(list);
    store.activeId = list.id;
    render();
    newListDialog.close();
    itemName.focus();
  });
  itemForm.addEventListener("submit", event => {
    event.preventDefault();
    const name = itemName.value.trim();
    const price = Number(itemPrice.value);
    if (!name || !Number.isFinite(price) || price < 0) return;
    activeList().items.push({ name, price });
    render();
    itemForm.reset();
    itemName.focus();
  });
  itemList.addEventListener("click", event => {
    const button = event.target.closest(".delete-btn");
    if (!button) return;
    activeList().items.splice(Number(button.dataset.index), 1);
    render();
  });
  document.getElementById("clear-all").addEventListener("click", () => {
    const list = activeList();
    if (list.items.length && confirm(`Clear every item from "${list.name}"?`)) {
      list.items = [];
      render();
    }
  });
  document.getElementById("print-list").addEventListener("click", () => {
    document.getElementById("created-date").textContent = `Created ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date())}`;
    window.print();
  });
  render();
});
