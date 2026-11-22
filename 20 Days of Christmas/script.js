const START = new Date(2026, 11, 6, 0, 0, 0);
const CHRISTMAS = new Date(2026, 11, 25, 0, 0, 0);
const STORAGE_KEY = "twenty-days-opened";
const NAME_KEY = "twenty-days-name";

const weeks = [
  {
    label: "Week 1",
    theme: "Light Your Home",
    days: [
      { date: "December 6", title: "Display Your Nativity", text: "Display your nativity somewhere prominent." },
      { date: "December 7", title: "Read Luke 2", text: "Read Luke 2 together." },
      { date: "December 8", title: "Pray for Someone", text: "Pray specifically for someone who needs help." },
      { date: "December 9", title: "Five Blessings", text: "Write down five blessings you've received this year." },
      { date: "December 10", title: "An Encouraging Note", text: "Leave an encouraging note for someone in your home." }
    ]
  },
  {
    label: "Week 2",
    theme: "Light Your Neighborhood",
    days: [
      { date: "December 11", title: "Treats for Neighbors", text: "Take cookies or treats to a neighbor and ministering families." },
      { date: "December 12", title: "A Thank-You Card", text: "Write a thank-you card to a teacher, police officer, firefighter, or healthcare worker." },
      { date: "December 13", title: "Serve for an Hour", text: "Volunteer one hour serving someone." },
      { date: "December 14", title: "Visit Someone", text: "Visit someone who may be lonely." },
      { date: "December 15", title: "Extend an Invitation", text: "Invite someone to church or a Christmas activity." }
    ]
  },
  {
    label: "Week 3",
    theme: "Light Someone's Heart",
    days: [
      { date: "December 16", title: "Call Family", text: "Call a family member you haven't talked to recently." },
      { date: "December 17", title: "Forgive Someone", text: "Forgive someone." },
      { date: "December 18", title: "A Talk about Jesus", text: "Read a talk about Jesus Christ." },
      { date: "December 19", title: "Share Your Testimony", text: "Share your testimony with a child or grandchild and ministering families." },
      { date: "December 20", title: "Three Thank-Yous", text: "Text three people telling them why you appreciate them." }
    ]
  },
  {
    label: "Final Days",
    theme: "Celebrate the Savior",
    days: [
      { date: "December 21", title: "A Christmas Video", text: "Watch a Church Christmas video." },
      { date: "December 22", title: "The Wise Men", text: "Read about the Wise Men." },
      { date: "December 23", title: "A Family Hymn", text: "Sing a Christmas hymn as a family." },
      { date: "December 24", title: "Christmas Eve", text: "Read the Nativity story by candlelight." },
      { date: "December 25", title: "Give Jesus Your Gift", text: "Write one thing you'll do next year to become more like Him." }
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
  const diff = Math.round((start - new Date(2026, 11, 6)) / 86400000);
  if (diff < 0 || diff > 19) return -1;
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

  progress.textContent = `Your family has finished ${opened.size} of 20 ways.`;
}

function openDialog(number) {
  activeDay = number;
  const day = days[number - 1];
  dialogKicker.textContent = `${day.date} · ${day.theme}`;
  dialogTitle.textContent = day.title;
  dialogText.textContent = day.text;
  const isDone = opened.has(number);
  dialogDone.textContent = isDone ? "Already done" : "We did this today";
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

  document.querySelector("#count-days").textContent = now >= CHRISTMAS ? "20" : String(daysLeft);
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

function playJingle() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  const audio = new AudioContext();
  const notes = [659, 659, 659, 659, 659, 659, 659, 784, 523, 587, 659];
  notes.forEach((freq, index) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(audio.destination);
    const start = audio.currentTime + index * 0.22;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
    osc.start(start);
    osc.stop(start + 0.21);
  });
}

document.querySelector("#jingle-btn").addEventListener("click", playJingle);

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
  note.textContent = `Welcome back, ${savedName}. December 6 is ready for your family.`;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();
  const email = document.querySelector("#email").value.trim();
  if (!name || !email.includes("@")) {
    note.textContent = "Add a name and an email so this card can remember your family.";
    return;
  }
  localStorage.setItem(NAME_KEY, name);
  note.textContent = `You're in, ${name}. We'll keep your family's place on this browser.`;
  form.reset();
  nameInput.value = name;
});

renderDoors();
makeSnow();
tick();
setInterval(tick, 1000);
