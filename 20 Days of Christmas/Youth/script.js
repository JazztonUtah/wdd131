const START = new Date(2026, 11, 1, 0, 0, 0);
const CHRISTMAS = new Date(2026, 11, 25, 0, 0, 0);
const STORAGE_KEY = "youth-days-opened";
const NAME_KEY = "youth-days-name";

const weeks = [
  {
    label: "December 1–5",
    theme: "Youth Light the World",
    days: [
      { date: "December 1", title: "Offer a Compliment", text: "Offer a compliment to a stranger." },
      { date: "December 2", title: "Be Present", text: "Put your phone away and be fully present for a conversation or during a family meal." },
      { date: "December 3", title: "An Uplifting Text", text: "Send an uplifting text to someone who has been on your mind lately." },
      { date: "December 4", title: "An Extra Chore", text: "Do an extra chore to help someone at home." },
      { date: "December 5", title: "A Secret Service", text: "Do a secret act of service for someone you love." }
    ]
  }
];

const days = weeks.flatMap((week) =>
  week.days.map((day) => ({ ...day, week: week.label, theme: week.theme }))
);

const grid = document.querySelector("#door-grid");
const progress = document.querySelector("#progress");
const dialog = document.querySelector("#day-dialog");
const dialogKicker = document.querySelector("#dialog-kicker");
const dialogTitle = document.querySelector("#dialog-title");
const dialogText = document.querySelector("#dialog-text");
const dialogDone = document.querySelector("#dialog-done");
const dialogUndo = document.querySelector("#dialog-undo");
const dialogClose = document.querySelector("#dialog-close");

let opened = loadOpened();
let activeDay = 1;

function loadOpened() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
}

function saveOpened() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...opened]));
}

function todayIndex() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((start - new Date(2026, 11, 1)) / 86400000);
  if (diff < 0 || diff > 4) return -1;
  return diff;
}

function renderDoors() {
  const current = todayIndex();
  grid.innerHTML = "";
  let number = 0;

  weeks.forEach((week) => {
    const section = document.createElement("section");
    section.className = "week";

    const heading = document.createElement("div");
    heading.className = "week-heading";
    const kicker = document.createElement("p");
    kicker.className = "eyebrow eyebrow-red";
    kicker.textContent = week.label;
    const title = document.createElement("h3");
    title.textContent = week.theme;
    heading.append(kicker, title);

    const calendar = document.createElement("div");
    calendar.className = "calendar";

    week.days.forEach((day) => {
      number += 1;
      const dayNumber = number;
      const button = document.createElement("button");
      button.className = "door";
      button.type = "button";
      if (opened.has(dayNumber)) button.classList.add("open");
      if (dayNumber - 1 === current) button.classList.add("today");

      const date = document.createElement("span");
      date.className = "door-date";
      date.textContent = day.date.replace("December", "Dec");

      const name = document.createElement("strong");
      name.textContent = day.title;

      const detail = document.createElement("span");
      detail.className = "door-text";
      detail.textContent = day.text;

      button.append(date, name, detail);

      if (opened.has(dayNumber)) {
        const status = document.createElement("span");
        status.className = "door-status";
        status.textContent = "Done";
        button.append(status);
      }

      button.addEventListener("click", () => openDialog(dayNumber));
      calendar.appendChild(button);
    });

    section.append(heading, calendar);
    grid.appendChild(section);
  });

  progress.textContent = `You have finished ${opened.size} of 5 ways.`;
}

function openDialog(number) {
  activeDay = number;
  const day = days[number - 1];
  dialogKicker.textContent = `${day.date} · ${day.theme}`;
  dialogTitle.textContent = day.title;
  dialogText.textContent = day.text;
  const isDone = opened.has(number);
  dialogDone.textContent = isDone ? "Already done" : "I did this today";
  dialogUndo.hidden = !isDone;
  dialog.showModal();
}

dialogDone.addEventListener("click", () => {
  opened.add(activeDay);
  saveOpened();
  renderDoors();
  dialog.close();
});

dialogUndo.addEventListener("click", () => {
  opened.delete(activeDay);
  saveOpened();
  renderDoors();
  dialog.close();
});

dialogClose.addEventListener("click", () => dialog.close());

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

function pad(value) {
  return String(value).padStart(2, "0");
}

function tick() {
  const now = new Date();
  const label = document.querySelector("#countdown-label");
  let target = START;
  let message = "Until the first invitation";

  if (now >= CHRISTMAS) {
    message = "Merry Christmas — celebrate Christ today";
    target = now;
  } else if (now >= START) {
    target = CHRISTMAS;
    message = "Until Christmas morning";
  }

  const distance = Math.max(0, target - now);
  const totalSeconds = Math.floor(distance / 1000);
  const daysLeft = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  document.querySelector("#count-days").textContent = now >= CHRISTMAS ? "25" : String(daysLeft);
  document.querySelector("#count-hours").textContent = now >= CHRISTMAS ? "00" : pad(hours);
  document.querySelector("#count-minutes").textContent = now >= CHRISTMAS ? "00" : pad(minutes);
  document.querySelector("#count-seconds").textContent = now >= CHRISTMAS ? "00" : pad(seconds);
  label.textContent = message;
}

function makeSnow() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const snow = document.querySelector("#snow");
  const flakes = ["❄", "•", "❄", "✦"];
  for (let i = 0; i < 28; i += 1) {
    const flake = document.createElement("span");
    flake.className = "flake";
    flake.textContent = flakes[i % flakes.length];
    flake.style.left = `${Math.random() * 100}%`;
    flake.style.fontSize = `${8 + Math.random() * 14}px`;
    flake.style.animationDuration = `${8 + Math.random() * 10}s`;
    flake.style.animationDelay = `${-Math.random() * 12}s`;
    flake.style.opacity = String(0.35 + Math.random() * 0.65);
    snow.appendChild(flake);
  }
}

const messageDialog = document.querySelector("#message-dialog");
const messageVideo = document.querySelector("#message-video");
const messageClose = document.querySelector("#message-close");
const MESSAGE_SRC = "https://www.youtube.com/embed/RuibXRG_pfc?autoplay=1&rel=0";

function closeMessage() {
  messageDialog.close();
}

document.querySelector("#message-btn").addEventListener("click", () => {
  messageVideo.src = MESSAGE_SRC;
  messageDialog.showModal();
});

messageClose.addEventListener("click", closeMessage);

messageDialog.addEventListener("close", () => {
  messageVideo.src = "";
});

messageDialog.addEventListener("click", (event) => {
  if (event.target === messageDialog) closeMessage();
});

const menuToggle = document.querySelector("#menu-toggle");
const nav = document.querySelector("#site-nav");
menuToggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
});

nav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

const form = document.querySelector("#join-form");
const note = document.querySelector("#form-note");
const nameInput = document.querySelector("#name");

const savedName = localStorage.getItem(NAME_KEY);
if (savedName) {
  nameInput.value = savedName;
  note.textContent = `Welcome back, ${savedName}. December 1 is ready for you.`;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();
  const email = document.querySelector("#email").value.trim();
  if (!name || !email.includes("@")) {
    note.textContent = "Add a name and an email so this card can remember you.";
    return;
  }
  localStorage.setItem(NAME_KEY, name);
  note.textContent = `You're in, ${name}. We'll keep your place on this browser.`;
  form.reset();
  nameInput.value = name;
});

renderDoors();
makeSnow();
tick();
setInterval(tick, 1000);
