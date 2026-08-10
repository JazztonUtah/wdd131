const TOTAL_ROUNDS = 10;

const themes = {
  yw: {
    paragraphs: [
      "I am a beloved daughter of heavenly parents, with a divine nature and eternal destiny.",
      "As a disciple of Jesus Christ, I strive to become like Him. I seek and act upon personal revelation and minister to others in His holy name.",
      "I will stand as a witness of God at all times and in all things and in all places.",
      "As I strive to qualify for exaltation, I cherish the gift of repentance and seek to improve each day. With faith, I will strengthen my home and family, make and keep sacred covenants, and receive the ordinances and blessings of the holy temple.",
    ],
    // Matches the poster emphasis on "BELOVED DAUGHTER"
    emphasize: [
      { paragraphIndex: 0, wordIndex: 3 },
      { paragraphIndex: 0, wordIndex: 4 },
    ],
  },
  ym: {
    paragraphs: [
      "I am a beloved son of God, and He has a work for me to do.",
      "With all my heart, might, mind, and strength, I will love God, keep my covenants, and use His priesthood to serve others, beginning in my own home.",
      "As I strive to serve, exercise faith, repent, and improve each day, I will qualify to receive temple blessings and the enduring joy of the gospel.",
      "I will prepare to become a diligent missionary, loyal husband, and loving father by being a true disciple of Jesus Christ.",
      "I will help prepare the world for the Savior's return by inviting all to come unto Christ and receive the blessings of His Atonement.",
    ],
    emphasize: [
      { paragraphIndex: 0, wordIndex: 3 },
      { paragraphIndex: 0, wordIndex: 4 },
    ],
  },
};

const choiceScreen = document.getElementById("choice-screen");
const practiceScreen = document.getElementById("practice-screen");
const themeText = document.getElementById("theme-text");
const roundLabel = document.getElementById("round-label");
const progressBar = document.getElementById("progress-bar");
const nextBtn = document.getElementById("next-btn");
const restartBtn = document.getElementById("restart-btn");
const backBtn = document.getElementById("back-btn");

let currentThemeKey = null;
let round = 1;
let words = [];
let hideOrder = [];

function tokenize(paragraph) {
  return paragraph.match(/\S+/g) || [];
}

function firstLetterOnly(token) {
  const match = token.match(/^([^A-Za-z]*)([A-Za-z])(.*)$/);
  if (!match) return token;

  const [, prefix, firstLetter, rest] = match;
  const lettersInRest = (rest.match(/[A-Za-z]/g) || []).length;
  const trailing = rest.replace(/[A-Za-z]/g, "");
  const blanks = "_".repeat(lettersInRest);

  return `${prefix}${firstLetter}${blanks}${trailing}`;
}

function blanksOnly(token) {
  const match = token.match(/^([^A-Za-z]*)(.*)$/);
  if (!match) return token;

  const [, prefix, rest] = match;
  const letters = (rest.match(/[A-Za-z]/g) || []).length;
  const trailing = rest.replace(/[A-Za-z]/g, "");

  return `${prefix}${"_".repeat(letters)}${trailing}`;
}

function isEmphasized(paragraphIndex, wordIndex) {
  return themes[currentThemeKey].emphasize.some(
    (item) =>
      item.paragraphIndex === paragraphIndex && item.wordIndex === wordIndex
  );
}

function buildWordList(paragraphs) {
  const list = [];

  paragraphs.forEach((paragraph, paragraphIndex) => {
    tokenize(paragraph).forEach((token, wordIndex) => {
      list.push({
        paragraphIndex,
        wordIndex,
        original: token,
        hideable: /[A-Za-z]/.test(token),
      });
    });
  });

  return list;
}

function createHideOrder(wordList) {
  const hideableIndexes = wordList
    .map((word, index) => (word.hideable ? index : -1))
    .filter((index) => index !== -1);

  const shuffled = [...hideableIndexes];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

function wordsToHideForRound(currentRound) {
  const hideableCount = hideOrder.length;
  if (hideableCount === 0) return 0;

  // Rounds 1-9 ramp up; round 10 hides every hideable word.
  if (currentRound >= TOTAL_ROUNDS) return hideableCount;

  return Math.round(((currentRound - 1) / (TOTAL_ROUNDS - 2)) * hideableCount);
}

function shouldKeepFirstLetterOnFinalRound(hideablePosition) {
  // Keep a first-letter hint about once every 6-7 words.
  return hideablePosition % 7 === 0;
}

function renderTheme() {
  const theme = themes[currentThemeKey];
  const hiddenIndexes = new Set(hideOrder.slice(0, wordsToHideForRound(round)));
  const paragraphs = theme.paragraphs.map(() => []);
  const isFinalRound = round >= TOTAL_ROUNDS;
  let hideablePosition = 0;

  words.forEach((word, index) => {
    const hidden = hiddenIndexes.has(index);
    let display = word.original;
    const classes = ["word"];

    if (hidden) {
      classes.push("hidden-word");

      if (isFinalRound) {
        const keepFirstLetter = shouldKeepFirstLetterOnFinalRound(hideablePosition);
        display = keepFirstLetter
          ? firstLetterOnly(word.original)
          : blanksOnly(word.original);
        hideablePosition += 1;
      } else {
        display = firstLetterOnly(word.original);
      }
    }

    if (isEmphasized(word.paragraphIndex, word.wordIndex)) {
      classes.push("emphasis");
    }

    paragraphs[word.paragraphIndex].push(
      `<span class="${classes.join(" ")}">${display}</span>`
    );
  });

  themeText.innerHTML = paragraphs
    .map((tokens) => `<p>${tokens.join(" ")}</p>`)
    .join("");
}

function updateChrome() {
  roundLabel.textContent = `Round ${round} of ${TOTAL_ROUNDS}`;
  progressBar.style.width = `${(round / TOTAL_ROUNDS) * 100}%`;

  const finished = round >= TOTAL_ROUNDS;
  nextBtn.textContent = finished ? "Finished" : "Next";
  nextBtn.disabled = finished;
  restartBtn.classList.toggle("hidden", !finished);
}

function startTheme(themeKey) {
  currentThemeKey = themeKey;
  round = 1;
  words = buildWordList(themes[themeKey].paragraphs);
  hideOrder = createHideOrder(words);

  document.body.classList.remove("theme-yw", "theme-ym");
  document.body.classList.add(`theme-${themeKey}`);

  choiceScreen.classList.add("hidden");
  practiceScreen.classList.remove("hidden");

  renderTheme();
  updateChrome();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function goToNextRound() {
  if (round >= TOTAL_ROUNDS) return;

  round += 1;
  renderTheme();
  updateChrome();
}

function restartPractice() {
  round = 1;
  hideOrder = createHideOrder(words);
  renderTheme();
  updateChrome();
}

function showChoiceScreen() {
  currentThemeKey = null;
  document.body.classList.remove("theme-yw", "theme-ym");
  practiceScreen.classList.add("hidden");
  choiceScreen.classList.remove("hidden");
}

document.querySelectorAll("[data-theme]").forEach((button) => {
  button.addEventListener("click", () => {
    startTheme(button.dataset.theme);
  });
});

nextBtn.addEventListener("click", goToNextRound);
restartBtn.addEventListener("click", restartPractice);
backBtn.addEventListener("click", showChoiceScreen);
