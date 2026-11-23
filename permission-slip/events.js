const LEADER_PIN = "1820";
let eventsPageInitialized = false;

const savedEventsList = document.getElementById("savedEventsList");
const noEventsMsg = document.getElementById("noEventsMsg");

function setStatus(message, isError = false) {
  const status = document.getElementById("downloadStatus");
  if (!status) return;
  status.textContent = message;
  status.style.color = isError ? "#8b3a3a" : "";
}

function formatEventDates(event) {
  const opts = { month: "long", day: "numeric", year: "numeric" };
  const start = new Date(`${event.dateStart}T00:00:00`);
  const end = new Date(`${event.dateEnd}T00:00:00`);

  if (event.eventDateType === "single" || event.dateStart === event.dateEnd) {
    return start.toLocaleDateString("en-US", opts);
  }

  return `${start.toLocaleDateString("en-US", opts)} – ${end.toLocaleDateString("en-US", opts)}`;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderSavedEvents() {
  const events = getAllEvents();
  savedEventsList.innerHTML = "";
  noEventsMsg.hidden = events.length > 0;

  events.forEach((event) => {
    const li = document.createElement("li");
    li.className = "saved-event-item";

    const info = document.createElement("div");
    info.className = "saved-event-info";
    info.innerHTML = `<strong>${escapeHtml(event.eventName)}</strong>
      <span>${escapeHtml(formatEventDates(event))}</span>
      <span>${escapeHtml(event.leaderName || "No leader listed")}</span>`;

    const actions = document.createElement("div");
    actions.className = "saved-event-actions";

    const useLink = document.createElement("a");
    useLink.href = new URL(
      `index.html?event=${encodeURIComponent(event.id)}`,
      window.location.href
    ).href;
    useLink.className = "btn-link";
    useLink.textContent = "Open form";

    actions.append(useLink);
    li.append(info, actions);
    savedEventsList.appendChild(li);
  });
}

async function refreshSheetEvents() {
  setStatus("Loading activities from Google Sheet…");
  try {
    const events = await loadPublishedEvents();
    renderSavedEvents();
    setStatus(
      events.length
        ? `Loaded ${events.length} activit${events.length === 1 ? "y" : "ies"} from the Google Sheet.`
        : "Sheet loaded, but no complete activity rows were found."
    );
  } catch (error) {
    console.error(error);
    setStatus("Could not load the Google Sheet. Check sharing settings and try again.", true);
  }
}

function unlockEventsPage() {
  document.getElementById("pinGate").classList.add("hide");
  document.getElementById("eventsContent").classList.remove("hide");
  document.getElementById("eventsFooter").classList.remove("hide");
}

function initPinGate() {
  const pinForm = document.getElementById("pinForm");
  const pinInput = document.getElementById("pinInput");
  const pinError = document.getElementById("pinError");

  pinForm.addEventListener("submit", (e) => {
    e.preventDefault();
    pinError.classList.add("hide");

    if (pinInput.value === LEADER_PIN) {
      unlockEventsPage();
      if (!eventsPageInitialized) {
        initEventsPage();
        eventsPageInitialized = true;
      }
      return;
    }

    pinError.classList.remove("hide");
    pinInput.value = "";
    pinInput.focus();
  });
}

function initEventsPage() {
  document.getElementById("refreshEventsBtn")?.addEventListener("click", refreshSheetEvents);
  const sheetBtn = document.getElementById("openSheetBtn");
  if (sheetBtn && typeof GOOGLE_SHEET_EDIT_URL === "string") {
    sheetBtn.href = GOOGLE_SHEET_EDIT_URL;
  }
  renderSavedEvents();
  setStatus(
    getAllEvents().length
      ? `Showing ${getAllEvents().length} activit${getAllEvents().length === 1 ? "y" : "ies"} from the Google Sheet.`
      : "No activities loaded yet. Open the sheet or click Refresh."
  );
}

async function startEventsApp() {
  await loadPublishedEvents();
  initPinGate();
}

startEventsApp();
