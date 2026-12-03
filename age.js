document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("age-form");
  const input = document.getElementById("birth-date");
  const result = document.getElementById("age-result");
  const error = document.getElementById("age-error");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  input.max = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");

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

  form.addEventListener("submit", event => {
    event.preventDefault();
    error.hidden = true;
    const [year, month, day] = input.value.split("-").map(Number);
    if (!year || !month || !day) return;
    const birth = new Date(year, month - 1, day);
    if (birth > today) {
      result.hidden = true;
      error.textContent = "Choose a date that is today or earlier.";
      error.hidden = false;
      return;
    }

    let years = today.getFullYear() - birth.getFullYear();
    let latestBirthday = makeDate(birth.getFullYear() + years, birth.getMonth(), birth.getDate());
    if (latestBirthday > today) {
      years -= 1;
      latestBirthday = makeDate(birth.getFullYear() + years, birth.getMonth(), birth.getDate());
    }

    let months = (today.getFullYear() - latestBirthday.getFullYear()) * 12 + today.getMonth() - latestBirthday.getMonth();
    let monthMarker = addMonths(latestBirthday, months);
    if (monthMarker > today) {
      months -= 1;
      monthMarker = addMonths(latestBirthday, months);
    }
    const days = dayDifference(monthMarker, today);
    document.getElementById("age-years").textContent = String(years);
    document.getElementById("age-months").textContent = String(months);
    document.getElementById("age-days").textContent = String(days);

    let nextBirthday = makeDate(today.getFullYear(), birth.getMonth(), birth.getDate());
    if (nextBirthday <= today) nextBirthday = makeDate(today.getFullYear() + 1, birth.getMonth(), birth.getDate());
    const untilBirthday = dayDifference(today, nextBirthday);
    const message = untilBirthday === 0
      ? "Happy birthday! Hope today brings something lovely."
      : `Your next birthday is ${nextBirthday.toLocaleDateString(undefined, { month: "long", day: "numeric" })} — ${untilBirthday} ${untilBirthday === 1 ? "day" : "days"} to go.`;
    document.getElementById("birthday-message").textContent = message;
    result.hidden = false;
  });
});
