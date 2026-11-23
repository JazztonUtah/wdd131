const EVENTS_STORAGE_KEY = "wardEvents";

/** Google Sheet that drives the permission-slip event dropdown. */
const GOOGLE_SHEET_ID = "19DK6D4vN6S1leQc8fjrkDtojrhAWDr7JBfw0Eb_xcTk";
const GOOGLE_SHEET_EDIT_URL = `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/edit?usp=sharing`;
const GOOGLE_SHEET_OPEN_URL = `https://opensheet.elk.sh/${GOOGLE_SHEET_ID}/1`;

/** Keep events.json on the server as a backup, but do not load it while the sheet is active. */
const USE_EVENTS_JSON = false;

const DEFAULT_WARD = "Santaquin 10th Ward";
const DEFAULT_STAKE = "Santaquin East Stake";

let publishedEvents = [];

function resolveAssetUrl(filename) {
  return new URL(filename, window.location.href).href;
}

function getStoredEvents() {
  try {
    return JSON.parse(localStorage.getItem(EVENTS_STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveStoredEvents(events) {
  localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(events));
}

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

function parseSheetDate(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;

  // MM-DD-YYYY or MM/DD/YYYY
  const us = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (us) {
    const month = us[1].padStart(2, "0");
    const day = us[2].padStart(2, "0");
    return `${us[3]}-${month}-${day}`;
  }

  // M/D/YY
  const short = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2})$/);
  if (short) {
    const year = Number(short[3]) >= 70 ? `19${short[3]}` : `20${short[3]}`;
    return `${year}-${short[1].padStart(2, "0")}-${short[2].padStart(2, "0")}`;
  }

  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, "0");
    const d = String(parsed.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  return "";
}

function rowValue(row, keys) {
  for (const key of keys) {
    if (row[key] != null && String(row[key]).trim() !== "") {
      return String(row[key]).trim();
    }
  }
  // Case-insensitive fallback for slight header differences
  const entries = Object.entries(row);
  for (const key of keys) {
    const match = entries.find(
      ([header, value]) =>
        header.trim().toLowerCase() === key.toLowerCase() &&
        value != null &&
        String(value).trim() !== ""
    );
    if (match) return String(match[1]).trim();
  }
  return "";
}

function sheetRowToEvent(row, index) {
  const eventName = rowValue(row, ["Event", "eventName", "Event Name"]);
  if (!eventName) return null;

  const dateStart = parseSheetDate(
    rowValue(row, ["Start Date", "dateStart", "Start"])
  );
  const dateEnd =
    parseSheetDate(rowValue(row, ["End Date", "dateEnd", "End"])) || dateStart;

  if (!dateStart) return null;

  const eventDateType = dateStart === dateEnd ? "single" : "multiple";
  const id = `evt_sheet_${slugify(eventName)}_${dateStart}_${index}`;

  return {
    id,
    eventName,
    eventDescription: rowValue(row, [
      "Describe event and Activites",
      "Describe event and Activities",
      "Description",
      "eventDescription",
    ]),
    ward: DEFAULT_WARD,
    stake: DEFAULT_STAKE,
    leaderName: rowValue(row, ["Event Leader", "leaderName", "Leader"]),
    leaderPhone: rowValue(row, ["Phone Number", "leaderPhone", "Phone"]),
    leaderEmail: rowValue(row, ["Email", "leaderEmail"]),
    eventDateType,
    dateStart,
    dateEnd,
  };
}

function mapSheetRows(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.map(sheetRowToEvent).filter(Boolean);
}

async function loadEventsFromOpenSheet() {
  const response = await fetch(GOOGLE_SHEET_OPEN_URL, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`OpenSheet request failed (${response.status})`);
  }
  const data = await response.json();
  return mapSheetRows(data);
}

function loadEventsFromGviz() {
  return new Promise((resolve, reject) => {
    const callbackName = `wardSheetCb_${Date.now()}`;
    const script = document.createElement("script");
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error("Google Sheet request timed out"));
    }, 12000);

    function cleanup() {
      clearTimeout(timeout);
      delete window[callbackName];
      script.remove();
    }

    window[callbackName] = (response) => {
      cleanup();
      try {
        const cols = response?.table?.cols || [];
        const rows = response?.table?.rows || [];
        const headers = cols.map((col) => col.label || col.id || "");
        const objects = rows.map((row) => {
          const obj = {};
          (row.c || []).forEach((cell, i) => {
            const header = headers[i];
            if (!header) return;
            obj[header] = cell?.v != null ? cell.v : "";
          });
          return obj;
        });
        resolve(mapSheetRows(objects));
      } catch (error) {
        reject(error);
      }
    };

    script.onerror = () => {
      cleanup();
      reject(new Error("Could not load Google Sheet script"));
    };

    script.src =
      `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/gviz/tq` +
      `?tqx=out:json;responseHandler:${callbackName}&tq=${encodeURIComponent("select *")}`;
    document.head.appendChild(script);
  });
}

async function loadEventsFromJsonFile() {
  const url = resolveAssetUrl("events.json");
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Could not load events.json (${response.status})`);
  }
  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("events.json must be a JSON array of events");
  }
  return data;
}

async function loadPublishedEvents() {
  try {
    publishedEvents = await loadEventsFromOpenSheet();
    return publishedEvents;
  } catch (openSheetError) {
    console.warn("OpenSheet load failed, trying Google visualization API.", openSheetError);
  }

  try {
    publishedEvents = await loadEventsFromGviz();
    return publishedEvents;
  } catch (gvizError) {
    console.warn("Google Sheet visualization load failed.", gvizError);
  }

  if (USE_EVENTS_JSON) {
    try {
      publishedEvents = await loadEventsFromJsonFile();
      return publishedEvents;
    } catch (jsonError) {
      console.error("Failed to load events.json fallback.", jsonError);
    }
  } else {
    console.info("events.json is present but inactive (USE_EVENTS_JSON = false).");
  }

  publishedEvents = [];
  return publishedEvents;
}

function getAllEvents() {
  // Sheet is the source of truth for the live form dropdown.
  return [...publishedEvents].sort((a, b) =>
    (a.eventName || "").localeCompare(b.eventName || "")
  );
}

function createEventId() {
  return `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function getEventById(id) {
  return getAllEvents().find((event) => event.id === id) || null;
}

function upsertEvent(eventData) {
  const events = getStoredEvents();
  const index = events.findIndex((e) => e.id === eventData.id);

  if (index >= 0) {
    events[index] = eventData;
  } else {
    events.push(eventData);
  }

  saveStoredEvents(events);
  return eventData;
}

function deleteStoredEvent(id) {
  const events = getStoredEvents().filter((event) => event.id !== id);
  saveStoredEvents(events);
  publishedEvents = publishedEvents.filter((event) => event.id !== id);
}

function getEventsJsonString() {
  return JSON.stringify(getAllEvents(), null, 2);
}

function downloadEventsJsonForDeploy() {
  const events = getAllEvents();
  const json = getEventsJsonString();
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "events.json";
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();

  setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 500);

  return events.length;
}

async function copyEventsJsonToClipboard() {
  const json = getEventsJsonString();
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(json);
    return true;
  }
  return false;
}
