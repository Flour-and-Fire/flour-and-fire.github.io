"use strict";

const centralDay = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit"
});
const monthLabel = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC", year: "numeric", month: "long"
});
const dayLabel = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC", weekday: "long", month: "long", day: "numeric"
});
const shortDayLabel = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC", month: "short", day: "numeric"
});

function chicagoDate() {
  const parts = Object.fromEntries(centralDay.formatToParts(new Date()).map(part => [part.type, part.value]));
  return parts.year + "-" + parts.month + "-" + parts.day;
}

// Calendar keys are Central civil dates. UTC arithmetic keeps DST and the visitor's time zone out of the grid.
function dateFromKey(key) {
  return new Date(key + "T12:00:00Z");
}
function dateKey(date) {
  return date.toISOString().slice(0, 10);
}
function validStart(start) {
  if (!/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(start)) return false;
  const key = start.slice(0, 10);
  const date = dateFromKey(key);
  return Number.isFinite(date.getTime()) && dateKey(date) === key;
}
function changeMonth(date, offset) {
  const result = new Date(date);
  result.setUTCMonth(result.getUTCMonth() + offset + 1, 0);
  result.setUTCDate(Math.min(date.getUTCDate(), result.getUTCDate()));
  return result;
}

async function loadCalendar() {
  const response = await fetch("./stops.html");
  if (!response.ok) return;
  const schedule = new DOMParser().parseFromString(await response.text(), "text/html");
  const source = schedule.getElementById("confirmed-stops");
  if (!source) return;

  const stops = [...source.querySelectorAll(":scope > li")].map(entry => {
    const time = entry.querySelector("time[datetime]");
    return { entry, time, start: time?.dateTime ?? "", title: entry.querySelector("strong")?.textContent.trim() };
  }).filter(stop => validStart(stop.start))
    .sort((a, b) => a.start.localeCompare(b.start));
  const byDate = new Map();
  for (const stop of stops) {
    const key = stop.start.slice(0, 10);
    if (!byDate.has(key)) byDate.set(key, []);
    byDate.get(key).push(stop);
  }

  const stackedLayout = window.matchMedia("(max-width: 50rem)");
  const days = document.getElementById("days");
  const monthHeading = document.getElementById("month-heading");
  const monthAgenda = document.getElementById("month-agenda");
  const agenda = document.getElementById("monthly-stops");
  const dayHeading = document.getElementById("day-heading");
  const dayStatus = document.getElementById("day-status");
  const dayStops = document.getElementById("day-stops");
  const dayJump = document.querySelector(".day-jump");
  const timeNote = document.querySelector("#day-panel .time-note");
  const nextStop = document.getElementById("next-stop");
  let today = chicagoDate();
  let selected = today;
  let shownMonth = "";

  function renderMonth(prefix) {
    const first = dateFromKey(prefix + "-01");
    const firstWeekday = first.getUTCDay();
    const end = new Date(first);
    end.setUTCMonth(end.getUTCMonth() + 1, 0);
    const lastDay = end.getUTCDate();
    monthHeading.textContent = monthLabel.format(first);
    days.replaceChildren();
    for (let week = 0; week < Math.ceil((firstWeekday + lastDay) / 7); week++) {
      const row = days.insertRow();
      for (let weekday = 0; weekday < 7; weekday++) {
        const cell = row.insertCell();
        const day = week * 7 + weekday - firstWeekday + 1;
        if (day < 1 || day > lastDay) continue;
        const key = prefix + "-" + String(day).padStart(2, "0");
        const count = byDate.get(key)?.length ?? 0;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "day-button";
        button.dataset.date = key;
        button.textContent = String(day);
        const description = count ? count + (count === 1 ? " confirmed stop" : " confirmed stops") : "no confirmed stops";
        button.setAttribute("aria-label", dayLabel.format(dateFromKey(key)) + ", " + description);
        button.setAttribute("aria-controls", "day-panel");
        if (key === today) button.setAttribute("aria-current", "date");
        if (count) {
          const dot = document.createElement("span");
          dot.className = "stop-dot";
          dot.setAttribute("aria-hidden", "true");
          button.append(dot);
        }
        cell.append(button);
      }
    }

    agenda.replaceChildren();
    for (const stop of stops.filter(stop => stop.start.startsWith(prefix))) {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "agenda-stop";
      button.dataset.date = stop.start.slice(0, 10);
      button.setAttribute("aria-controls", "day-panel");
      const title = document.createElement("strong");
      title.textContent = stop.title || "Trailer stop";
      button.append(title, document.importNode(stop.time, true));
      item.append(button);
      agenda.append(item);
    }
    monthAgenda.hidden = !agenda.childElementCount;
    document.getElementById("agenda-heading").textContent = "Stops in " + monthHeading.textContent;
    shownMonth = prefix;
  }

  function showDate(key, focus) {
    const currentDay = chicagoDate();
    const prefix = key.slice(0, 7);
    if (shownMonth !== prefix || today !== currentDay) {
      today = currentDay;
      renderMonth(prefix);
    }
    selected = key;
    for (const button of days.querySelectorAll("button")) {
      const chosen = button.dataset.date === key;
      button.setAttribute("aria-pressed", String(chosen));
      button.tabIndex = chosen ? 0 : -1;
    }

    const date = dateFromKey(key);
    const events = byDate.get(key) || [];
    const year = key.slice(0, 4);
    dayHeading.textContent = dayLabel.format(date) + (year === today.slice(0, 4) ? "" : ", " + year);
    dayStatus.textContent = events.length ? events.length + (events.length === 1 ? " confirmed trailer stop." : " confirmed trailer stops.") :
      "No trailer stops announced for this day.";
    dayStops.replaceChildren(...events.map(stop => document.importNode(stop.entry, true)));
    dayStops.hidden = events.length === 0;
    timeNote.hidden = events.length === 0;
    if (dayJump) dayJump.textContent = "View " + shortDayLabel.format(date) + " details";

    const upcoming = stops.find(stop => stop.start.slice(0, 10) >= today);
    const nextKey = upcoming?.start.slice(0, 10);
    const status = document.getElementById("trailer-status");
    if (nextKey) {
      const label = shortDayLabel.format(dateFromKey(nextKey)) + (nextKey.slice(0, 4) !== today.slice(0, 4) ? ", " + nextKey.slice(0, 4) : "");
      status.textContent = "Next confirmed date · " + label;
      nextStop.textContent = "Next stop · " + label;
      nextStop.dataset.date = nextKey;
    } else {
      status.textContent = stops.length ? "More stops to be announced" : "First stop to be announced";
    }
    nextStop.hidden = !nextKey || nextKey === key;
    if (focus === "day") days.querySelector('[aria-pressed="true"]').focus();
    if (focus === "details") {
      dayHeading.focus({ preventScroll: stackedLayout.matches });
      if (stackedLayout.matches) dayHeading.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }

  days.addEventListener("click", event => {
    const button = event.target.closest("button[data-date]");
    if (!button) return;
    const key = button.dataset.date;
    const openDetails = byDate.has(key) && stackedLayout.matches;
    showDate(key, openDetails ? "details" : undefined);
  });
  days.addEventListener("keydown", event => {
    if (!event.target.matches(".day-button") || event.ctrlKey || event.altKey || event.metaKey) return;
    const date = dateFromKey(selected);
    const offsets = {
      ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7,
      Home: -date.getUTCDay(), End: 6 - date.getUTCDay()
    };
    if (!Object.hasOwn(offsets, event.key)) return;
    event.preventDefault();
    date.setUTCDate(date.getUTCDate() + offsets[event.key]);
    showDate(dateKey(date), "day");
  });
  document.getElementById("previous").addEventListener("click", () => showDate(dateKey(changeMonth(dateFromKey(selected), -1))));
  document.getElementById("next").addEventListener("click", () => showDate(dateKey(changeMonth(dateFromKey(selected), 1))));
  document.getElementById("current").addEventListener("click", () => showDate(chicagoDate()));
  agenda.addEventListener("click", event => {
    const button = event.target.closest("button[data-date]");
    if (button) showDate(button.dataset.date, "details");
  });
  nextStop.addEventListener("click", () => showDate(nextStop.dataset.date, "details"));
  document.getElementById("back-to-calendar")?.addEventListener("click", () => {
    days.querySelector('[aria-pressed="true"]').focus();
  });

  // Existing links to a scheduled day open that day's stops.
  const linkedDay = location.hash.match(/^#stop-(\d{4}-\d{2}-\d{2})$/)?.[1];
  showDate(byDate.has(linkedDay) ? linkedDay : today);
  document.getElementById("calendar").hidden = false;
  document.getElementById("schedule-fallback").hidden = true;
  if (byDate.has(linkedDay)) dayHeading.focus();
}

// The static confirmed-stop list remains accessible if fetching or rendering fails.
loadCalendar().catch(() => {});
