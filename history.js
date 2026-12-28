document.addEventListener("DOMContentLoaded", () => {
  const byId = id => document.getElementById(id);
  const key = "everydayCardOrganizer";
  const status = byId("organizer-status");
  const dialog = byId("name-dialog");
  const input = byId("dialog-name");
  let groups = [];
  let selected = "";
  let onSave = null;
  const makeId = () => globalThis.crypto?.randomUUID?.() || String(Date.now()) + Math.random().toString(36).slice(2);
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "{}");
    groups = Array.isArray(saved.groups) ? saved.groups : [];
    selected = saved.selected || "";
  } catch {
    status.textContent = "Saved groups could not be read.";
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ groups, selected }));
      status.textContent = "";
    } catch {
      status.textContent = "Browser storage is unavailable. Changes may be lost.";
    }
  }
  function node(tag, text, className) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  function openDialog(title, label, placeholder, callback) {
    byId("dialog-title").textContent = title;
    byId("dialog-label").textContent = label;
    input.value = "";
    input.placeholder = placeholder;
    onSave = callback;
    dialog.showModal();
    input.focus();
  }
  const current = () => groups.find(group => group.id === selected);
  function render() {
    if (!current()) selected = groups[0]?.id || "";
    const groupList = byId("group-list");
    groupList.replaceChildren();
    groups.forEach(group => {
      const button = node("button", "", "group-button");
      button.type = "button";
      button.setAttribute("aria-pressed", String(group.id === selected));
      button.append(node("span", group.name.charAt(0).toUpperCase(), "group-initial"), node("span", group.name));
      button.addEventListener("click", () => {
        selected = group.id;
        save();
        render();
      });
      groupList.append(button);
    });
    const group = current();
    byId("group-content").hidden = !group;
    byId("empty-groups").hidden = Boolean(group);
    const cards = byId("card-list");
    cards.replaceChildren();
    if (!group) return;
    byId("selected-group-title").textContent = group.name;
    byId("card-count").textContent = group.cards.length + (group.cards.length === 1 ? " card" : " cards");
    byId("empty-cards").hidden = group.cards.length > 0;
    group.cards.forEach(card => {
      const article = node("article", "", "organizer-card");
      const heading = node("div", "", "card-heading");
      const details = node("div");
      details.append(node("h3", card.name), node("p", card.entries.length + (card.entries.length === 1 ? " entry" : " entries")));
      heading.append(node("span", card.name.charAt(0).toUpperCase(), "card-initial"), details);
      const removeCard = node("button", "Delete card", "delete-action");
      removeCard.type = "button";
      removeCard.addEventListener("click", () => {
        if (!confirm("Delete " + card.name + " and all its entries?")) return;
        group.cards = group.cards.filter(item => item.id !== card.id);
        save();
        render();
      });
      heading.append(removeCard);
      const entries = node("ul");
      function renderEntries() {
        entries.replaceChildren();
        details.lastChild.textContent = card.entries.length + (card.entries.length === 1 ? " entry" : " entries");
        card.entries.forEach((entry, index) => {
          const row = node("li");
          const remove = node("button", "×", "delete-action entry-delete");
          remove.type = "button";
          remove.setAttribute("aria-label", "Delete entry " + entry);
          remove.addEventListener("click", () => {
            if (!confirm("Delete this entry?")) return;
            card.entries.splice(index, 1);
            save();
            renderEntries();
          });
          row.append(node("span", entry), remove);
          entries.append(row);
        });
      }
      renderEntries();
      const form = node("form", "", "entry-add");
      const entryInput = node("input");
      entryInput.placeholder = "Entry name";
      entryInput.required = true;
      entryInput.maxLength = 120;
      entryInput.setAttribute("aria-label", "Entry name for " + card.name);
      const add = node("button", "＋ Add", "entry-button");
      add.type = "submit";
      form.append(entryInput, add);
      form.addEventListener("submit", event => {
        event.preventDefault();
        const value = entryInput.value.trim();
        if (!value) return;
        card.entries.push(value);
        entryInput.value = "";
        save();
        renderEntries();
        entryInput.focus();
      });
      article.append(heading, entries, form);
      cards.append(article);
    });
  }
  function addGroup() {
    openDialog("Add group", "GROUP NAME", "e.g. Supabase", value => {
      selected = makeId();
      groups.push({ id: selected, name: value, cards: [] });
    });
  }
  ["new-group", "add-group", "empty-add-group"].forEach(id => byId(id).addEventListener("click", addGroup));
  byId("show-card").addEventListener("click", () => {
    const group = current();
    if (!group) return;
    openDialog("Add card", "CARD NAME", "e.g. mnym71", value => {
      group.cards.push({ id: makeId(), name: value, entries: [] });
    });
  });
  byId("cancel-dialog").addEventListener("click", () => dialog.close());
  byId("name-form").addEventListener("submit", event => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value || !onSave) return;
    onSave(value);
    onSave = null;
    dialog.close();
    save();
    render();
  });
  render();
});
