document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("#shopping-list-select, #budget-select").forEach(select => {
    const picker = document.createElement("div");
    picker.className = "list-picker";
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "list-picker-trigger";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-label", select.id === "budget-select" ? "Choose budget" : "Choose shopping list");
    const symbol = document.createElement("span");
    symbol.className = "list-picker-symbol";
    symbol.setAttribute("aria-hidden", "true");
    symbol.textContent = select.id === "budget-select" ? "৳" : "▤";
    const value = document.createElement("span");
    value.className = "list-picker-value";
    const chevron = document.createElement("span");
    chevron.className = "list-picker-chevron";
    chevron.setAttribute("aria-hidden", "true");
    chevron.textContent = "⌄";
    trigger.append(symbol, value, chevron);
    const menu = document.createElement("div");
    menu.className = "list-picker-menu";
    menu.id = select.id + "-menu";
    menu.setAttribute("role", "listbox");
    menu.setAttribute("aria-label", trigger.getAttribute("aria-label"));
    menu.hidden = true;
    trigger.setAttribute("aria-controls", menu.id);
    picker.append(trigger, menu);
    select.classList.add("list-picker-native");
    select.after(picker);
    function close(focus = false) {
      menu.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      if (focus) trigger.focus();
    }
    function sync() {
      value.textContent = select.selectedOptions[0]?.textContent || "Choose a list";
      menu.replaceChildren();
      [...select.options].forEach(option => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "list-picker-option";
        button.setAttribute("role", "option");
        button.setAttribute("aria-selected", String(option.selected));
        button.textContent = option.textContent;
        button.addEventListener("click", () => {
          select.value = option.value;
          select.dispatchEvent(new Event("change", { bubbles: true }));
          sync();
          close(true);
        });
        menu.append(button);
      });
    }
    function open() {
      document.querySelectorAll(".list-picker-trigger[aria-expanded='true']").forEach(other => {
        if (other !== trigger) other.click();
      });
      sync();
      menu.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      (menu.querySelector("[aria-selected='true']") || menu.firstElementChild)?.focus();
    }
    trigger.addEventListener("click", () => menu.hidden ? open() : close());
    picker.addEventListener("keydown", event => {
      if (event.key === "Escape" && !menu.hidden) {
        event.preventDefault();
        close(true);
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (menu.hidden) return open();
        const options = [...menu.children];
        const index = options.indexOf(document.activeElement);
        const step = event.key === "ArrowDown" ? 1 : -1;
        options[(index + step + options.length) % options.length]?.focus();
      } else if (event.key === "Tab") close();
    });
    document.addEventListener("click", event => {
      if (!picker.contains(event.target)) close();
    });
    select.addEventListener("change", sync);
    new MutationObserver(sync).observe(select, { childList: true, subtree: true, characterData: true });
    sync();
  });
});
