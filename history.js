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
      const entries = node("ul");
      card.entries.forEach(entry => entries.append(node("li", entry)));
      const add = node("button", "＋ Add entry", "entry-button");
      add.type = "button";
      add.addEventListener("click", () => openDialog("Add entry", "ENTRY NAME", "Enter a name", value => {
        card.entries.push(value);
      }));
      article.append(heading, entries, add);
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
