document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("age-form");
  const birthInput = document.getElementById("birth-date");
  const calculationInput = document.getElementById("calculation-date");
  const calculationField = document.getElementById("calculation-date-field");
  const calculationToggle = document.getElementById("toggle-calculation-date");
  const result = document.getElementById("age-result");
  const error = document.getElementById("age-error");
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  function formatDate(date) {
    return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
  }

  function parseDate(value) {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
    if (!match) return null;
    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);
    if (year < 100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
    date.setHours(0, 0, 0, 0);
    return date;
  }

  function makeDate(year, month, day) {
    const date = new Date(year, month, 1);
    date.setDate(Math.min(day, new Date(year, month + 1, 0).getDate()));
    return date;
  }

  function addMonths(date, count) {
    const index = date.getMonth() + count;
    const year = date.getFullYear() + Math.floor(index / 12);
    const month = ((index % 12) + 12) % 12;
    return makeDate(year, month, date.getDate());
  }

  function dayDifference(from, to) {
    const fromUtc = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
    const toUtc = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
    return Math.round((toUtc - fromUtc) / 86400000);
  }

  const calendars = [...document.querySelectorAll(".calendar-button")].map(button => {
    const input = document.getElementById(button.dataset.calendarTarget);
    const popover = document.getElementById(`${input.id}-calendar`);
    const title = popover.querySelector("[data-calendar-title]");
    const daysGrid = popover.querySelector("[data-calendar-days]");
    const titleButton = popover.querySelector("[data-toggle-calendar-jump]");
    const jumpPanel = popover.querySelector("[data-calendar-jump]");
    const monthSelect = popover.querySelector("[data-jump-month]");
    const yearSelect = popover.querySelector("[data-jump-year]");
    const weekdays = popover.querySelector(".calendar-weekdays");
    const firstYear = today.getFullYear() - 100;
    const lastYear = today.getFullYear() + 50;
    const state = { button, input, popover, title, titleButton, daysGrid, jumpPanel, monthSelect, yearSelect, weekdays, firstYear, lastYear, view: parseDate(input.value) || today };
    for (let month = 0; month < 12; month += 1) {
      const option = document.createElement("option");
      option.value = String(month);
      option.textContent = new Intl.DateTimeFormat(undefined, { month: "long" }).format(new Date(2026, month, 1));
      monthSelect.append(option);
    }
    for (let year = lastYear; year >= firstYear; year -= 1) {
      const option = document.createElement("option");
      option.value = String(year);
      option.textContent = String(year);
      yearSelect.append(option);
    }

    function render() {
      const year = state.view.getFullYear();
      const month = state.view.getMonth();
      title.textContent = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(state.view);
      monthSelect.value = String(month);
      yearSelect.value = String(year);
      popover.querySelectorAll("[data-month-step]").forEach(stepButton => {
        const steppedYear = new Date(year, month + Number(stepButton.dataset.monthStep), 1).getFullYear();
        stepButton.disabled = steppedYear < firstYear || steppedYear > lastYear;
      });
      daysGrid.replaceChildren();
      const firstDay = new Date(year, month, 1);
      const gridStart = new Date(year, month, 1 - firstDay.getDay());
      const selectedDate = parseDate(input.value);
      for (let index = 0; index < 42; index += 1) {
        const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index);
        const day = document.createElement("button");
        day.type = "button";
        day.className = "calendar-day";
        day.textContent = String(date.getDate());
        day.dataset.date = formatDate(date);
        day.setAttribute("aria-label", new Intl.DateTimeFormat(undefined, { dateStyle: "full" }).format(date));
        day.setAttribute("aria-pressed", String(Boolean(selectedDate && selectedDate.getTime() === date.getTime())));
        if (date.getMonth() !== month) day.classList.add("outside-month");
        if (date.getTime() === today.getTime()) day.classList.add("today");
        if (selectedDate && selectedDate.getTime() === date.getTime()) day.classList.add("selected");
        day.addEventListener("click", () => {
          input.value = formatDate(date);
          input.dispatchEvent(new Event("input", { bubbles: true }));
          closeCalendar(state);
          error.hidden = true;
        });
        daysGrid.append(day);
      }
    }

    popover.querySelectorAll("[data-month-step]").forEach(stepButton => {
      stepButton.addEventListener("click", () => {
        state.view = new Date(state.view.getFullYear(), state.view.getMonth() + Number(stepButton.dataset.monthStep), 1);
        render();
      });
    });

    titleButton.addEventListener("click", () => {
      const opening = jumpPanel.hidden;
      jumpPanel.hidden = !opening;
      weekdays.hidden = opening;
      daysGrid.hidden = opening;
      titleButton.setAttribute("aria-expanded", String(opening));
      if (opening) yearSelect.focus();
    });

    popover.querySelector("[data-jump-go]").addEventListener("click", () => {
      const year = Number(yearSelect.value);
      const month = Number(monthSelect.value);
      if (!Number.isInteger(year) || year < firstYear || year > lastYear) {
        yearSelect.focus();
        return;
      }
      state.view = new Date(year, month, 1);
      jumpPanel.hidden = true;
      weekdays.hidden = false;
      daysGrid.hidden = false;
      titleButton.setAttribute("aria-expanded", "false");
      render();
    });
    yearSelect.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        popover.querySelector("[data-jump-go]").click();
      }
    });

    button.addEventListener("click", () => {
      const currentlyOpen = !popover.hidden;
      calendars.forEach(closeCalendar);
      if (currentlyOpen) return;
      state.view = parseDate(input.value) || today;
      render();
      popover.hidden = false;
      button.setAttribute("aria-expanded", "true");
    });
    input.addEventListener("input", () => {
      const parsed = parseDate(input.value);
      if (parsed) state.view = parsed;
    });
    return state;
  });

  function closeCalendar(calendar) {
    calendar.popover.hidden = true;
    calendar.button.setAttribute("aria-expanded", "false");
    calendar.jumpPanel.hidden = true;
    calendar.weekdays.hidden = false;
    calendar.daysGrid.hidden = false;
    calendar.titleButton.setAttribute("aria-expanded", "false");
  }

  document.addEventListener("click", event => {
    if (!event.target.closest(".date-entry")) calendars.forEach(closeCalendar);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      calendars.forEach(closeCalendar);
      document.activeElement?.blur();
    }
  });

  calculationToggle.addEventListener("click", () => {
    const opening = calculationField.hidden;
    calculationField.hidden = !opening;
    calculationToggle.setAttribute("aria-expanded", String(opening));
    calculationToggle.textContent = opening ? "− Use today's date instead" : "＋ Calculate age on a different date";
    if (opening && !calculationInput.value) calculationInput.value = formatDate(today);
    if (!opening) {
      calculationInput.value = "";
      calendars.forEach(closeCalendar);
    }
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    error.hidden = true;
    const birth = parseDate(birthInput.value);
    const calculateOn = calculationField.hidden ? today : parseDate(calculationInput.value);
    if (!birth || !calculateOn) {
      result.hidden = true;
      error.textContent = calculationField.hidden
        ? "Enter the date of birth in dd/mm/yyyy format, for example 09/04/1995."
        : "Enter both dates in dd/mm/yyyy format, for example 09/04/1995.";
      error.hidden = false;
      return;
    }
    if (calculateOn < birth) {
      result.hidden = true;
      error.textContent = "The calculation date must be on or after the date of birth.";
      error.hidden = false;
      return;
    }

    let years = calculateOn.getFullYear() - birth.getFullYear();
    let latestBirthday = makeDate(birth.getFullYear() + years, birth.getMonth(), birth.getDate());
    if (latestBirthday > calculateOn) {
      years -= 1;
      latestBirthday = makeDate(birth.getFullYear() + years, birth.getMonth(), birth.getDate());
    }
    let months = (calculateOn.getFullYear() - latestBirthday.getFullYear()) * 12 + calculateOn.getMonth() - latestBirthday.getMonth();
    let monthMarker = addMonths(latestBirthday, months);
    if (monthMarker > calculateOn) {
      months -= 1;
      monthMarker = addMonths(latestBirthday, months);
    }
    const days = dayDifference(monthMarker, calculateOn);
    document.getElementById("age-years").textContent = String(years);
    document.getElementById("age-months").textContent = String(months);
    document.getElementById("age-days").textContent = String(days);
    document.getElementById("age-result-label").textContent = `YOUR AGE ON ${formatDate(calculateOn)}`;

    const birthdayThisYear = makeDate(calculateOn.getFullYear(), birth.getMonth(), birth.getDate());
    let message;
    if (birthdayThisYear.getTime() === calculateOn.getTime()) {
      message = "Happy birthday! Hope today brings something lovely.";
    } else {
      const nextBirthday = birthdayThisYear > calculateOn ? birthdayThisYear : makeDate(calculateOn.getFullYear() + 1, birth.getMonth(), birth.getDate());
      const untilBirthday = dayDifference(calculateOn, nextBirthday);
      message = `The next birthday after this date is ${formatDate(nextBirthday)} — ${untilBirthday} ${untilBirthday === 1 ? "day" : "days"} later.`;
    }
    document.getElementById("birthday-message").textContent = message;
    result.hidden = false;
  });
});
