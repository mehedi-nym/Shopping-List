document.addEventListener("DOMContentLoaded", () => {
  const search = document.getElementById("tool-search");
  const clearSearch = document.getElementById("clear-search");
  const cards = [...document.querySelectorAll("[data-tool-card]")];
  const status = document.getElementById("search-status");
  const empty = document.getElementById("no-tools");

  function filterTools() {
    const query = search.value.trim().toLocaleLowerCase();
    clearSearch.hidden = search.value.length === 0;
    let visibleCount = 0;
    let availableCount = 0;
    let comingSoonCount = 0;
    cards.forEach(card => {
      const matches = card.textContent.toLocaleLowerCase().includes(query);
      card.hidden = !matches;
      if (matches) {
        visibleCount += 1;
        if (card.classList.contains("future-card")) comingSoonCount += 1;
        else availableCount += 1;
      }
    });
    status.textContent = query
      ? `${availableCount} available · ${comingSoonCount} coming soon`
      : `${cards.filter(card => !card.classList.contains("future-card")).length} available · ${cards.filter(card => card.classList.contains("future-card")).length} coming soon`;
    empty.hidden = visibleCount !== 0;
  }

  search.addEventListener("input", filterTools);
  clearSearch.addEventListener("click", () => {
    search.value = "";
    filterTools();
    search.focus();
  });
  filterTools();
  document.addEventListener("keydown", event => {
    if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
      event.preventDefault();
      search.focus();
    }
  });
});
