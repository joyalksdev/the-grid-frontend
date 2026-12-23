// src/utils/bookingSlots.js - Shared IST date/time helpers, Screen Card reservation lock logic & overlap detection

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
export const LOCK_LEAD_MS = 5 * 60 * 1000; // Lock screen 5 minutes before slot start
export const UPCOMING_WINDOW_MS = 60 * 60 * 1000; // Highlight upcoming bookings within 60 minutes
export const LATE_THRESHOLD_MS = 10 * 60 * 1000; // Flag late player 10 minutes past start

export function getTodayISTDateStr(now = Date.now()) {
  const ist = new Date(now + IST_OFFSET_MS);
  return ist.toISOString().slice(0, 10);
}

export function getTomorrowISTDateStr(now = Date.now()) {
  const ist = new Date(now + IST_OFFSET_MS + 24 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

export function to24HourTime(rawTime) {
  if (!rawTime) return "10:00";
  const trimmed = String(rawTime).trim();
  const ampmMatch = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (ampmMatch) {
    let hour = parseInt(ampmMatch[1], 10);
    const minute = ampmMatch[2];
    const period = ampmMatch[3].toUpperCase();
    if (period === "PM" && hour < 12) hour += 12;
    if (period === "AM" && hour === 12) hour = 0;
    return `${String(hour).padStart(2, "0")}:${minute}`;
  }
  const parts = trimmed.split(":");
  if (parts.length >= 2) {
    const h = String(parseInt(parts[0], 10) || 0).padStart(2, "0");
    const m = String(parseInt(parts[1], 10) || 0).padStart(2, "0");
    return `${h}:${m}`;
  }
  return "10:00";
}

export function format12HourTime(timeStr) {
  if (!timeStr) return "--:--";
  if (/am|pm/i.test(timeStr)) return timeStr;
  const [hStr, mStr] = String(timeStr).split(":");
  let h = parseInt(hStr, 10);
  if (isNaN(h)) return timeStr;
  const period = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${mStr || "00"} ${period}`;
}

export function getBookingStartMsIST(dateStr, startTimeStr) {
  if (!dateStr || !startTimeStr) return null;
  const norm = to24HourTime(startTimeStr);
  const [h, m] = norm.split(":").map(Number);
  if (isNaN(h) || isNaN(m)) return null;
  const iso = `${dateStr}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00+05:30`;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

export function getBookingEndMsIST(booking) {
  const startMs = getBookingStartMsIST(booking?.date, booking?.startTime);
  if (!startMs) return null;
  const durMins = Math.max(15, Number(booking?.duration || 60));
  return startMs + durMins * 60 * 1000;
}

/**
 * Returns true if the given IST date + start time is already in the past (strictly before now).
 */
export function isSlotInPast(dateStr, startTimeStr, nowMs = Date.now()) {
  const startMs = getBookingStartMsIST(dateStr, startTimeStr);
  if (!startMs) return false;
  return startMs < nowMs;
}

/**
 * Returns true if a confirmed booking's time window has completely ended without check-in.
 */
export function isBookingExpired(booking, nowMs = Date.now()) {
  if (!booking || booking.status !== "confirmed") return false;
  const endMs = getBookingEndMsIST(booking);
  if (!endMs) return false;
  return endMs < nowMs;
}

/**
 * Returns the next upcoming 30-min slot ("HH:mm") in IST for today, clamped between 10:00 and 22:00.
 */
export function getNextAvailableSlot24(nowMs = Date.now()) {
  const ist = new Date(nowMs + IST_OFFSET_MS);
  let totalMins = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  // Round up to next 30-min boundary
  totalMins = Math.ceil((totalMins + 1) / 30) * 30;
  if (totalMins < 10 * 60) totalMins = 10 * 60;
  if (totalMins > 22 * 60) totalMins = 22 * 60;
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatSlotWindow(booking) {
  const startMs = getBookingStartMsIST(booking?.date, booking?.startTime);
  const endMs = getBookingEndMsIST(booking);
  if (!startMs || !endMs) return format12HourTime(booking?.startTime);
  const fmt = (ms) =>
    new Date(ms).toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    });
  return `${fmt(startMs)} - ${fmt(endMs)}`;
}

export function formatBookingRef(booking) {
  return booking?.orderId || booking?.bookingCode || "";
}

export function normalizeBookingMode(mode) {
  if (mode === "GTA6_Launch" || mode === "GTA6" || mode === "GTA 6") {
    return "GTA 6";
  }
  return mode || "Single";
}

export function bookingMatchesScreen(booking, screen) {
  if (!booking || !screen) return false;
  const bScreenObjId = booking.screen?._id || booking.screen;
  if (bScreenObjId && screen._id && String(bScreenObjId) === String(screen._id)) {
    return true;
  }
  if (
    booking.screen?.screenId !== undefined &&
    screen.screenId !== undefined &&
    Number(booking.screen.screenId) === Number(screen.screenId)
  ) {
    return true;
  }
  const bName = String(booking.station || booking.screen?.name || "")
    .trim()
    .toLowerCase();
  const sName = String(screen.name || "")
    .trim()
    .toLowerCase();
  return Boolean(bName && sName && bName === sName);
}

/**
 * Evaluates today's bookings for a given screen at `nowMs`.
 * Returns:
 * - lockedBooking: active slot reservation (from T-5m until slot end)
 * - upcomingBooking: next confirmed reservation within 60m (before T-5m)
 * - allUpcomingForScreen: all remaining confirmed bookings for today on this screen
 */
export function getScreenReservationState(screen, todaysBookings = [], nowMs = Date.now()) {
  const todayIST = getTodayISTDateStr(nowMs);
  const matching = (Array.isArray(todaysBookings) ? todaysBookings : [])
    .filter((b) => {
      if (!b || b.status !== "confirmed") return false;
      if (b.date !== todayIST) return false;
      return bookingMatchesScreen(b, screen);
    })
    .map((b) => {
      const startMs = getBookingStartMsIST(b.date, b.startTime);
      const endMs = getBookingEndMsIST(b);
      return { booking: b, startMs, endMs };
    })
    .filter((x) => x.startMs && x.endMs && x.endMs > nowMs)
    .sort((a, b) => a.startMs - b.startMs);

  let lockedEntry = null;
  let upcomingEntry = null;

  for (const entry of matching) {
    const msUntilStart = entry.startMs - nowMs;
    if (msUntilStart <= LOCK_LEAD_MS && nowMs < entry.endMs) {
      if (!lockedEntry) {
        lockedEntry = {
          ...entry,
          minsUntilStart: Math.ceil(msUntilStart / 60000),
          isLate: msUntilStart <= -LATE_THRESHOLD_MS,
          minsLate: msUntilStart < 0 ? Math.floor(Math.abs(msUntilStart) / 60000) : 0,
        };
      }
    } else if (msUntilStart > LOCK_LEAD_MS && msUntilStart <= UPCOMING_WINDOW_MS) {
      if (!upcomingEntry) {
        upcomingEntry = {
          ...entry,
          minsUntilStart: Math.ceil(msUntilStart / 60000),
        };
      }
    }
  }

  return {
    lockedBooking: lockedEntry,
    upcomingBooking: upcomingEntry,
    allTodayForScreen: matching.map((e) => e.booking),
  };
}

/**
 * Checks if starting a walk-in session of `durationMinutes` right now would overlap
 * any confirmed booking on the same screen.
 */
export function checkWalkInOverlap(durationMinutes, screenBookings = [], nowMs = Date.now()) {
  const walkInEnd = nowMs + Math.max(15, Number(durationMinutes || 30)) * 60 * 1000;
  for (const b of screenBookings) {
    if (!b || b.status !== "confirmed") continue;
    const startMs = getBookingStartMsIST(b.date, b.startTime);
    const endMs = getBookingEndMsIST(b);
    if (!startMs || !endMs || endMs <= nowMs) continue;
    // Strict overlap check with booking window (cannot run past booking start)
    if (walkInEnd > startMs && nowMs < endMs) {
      return {
        booking: b,
        startMs,
        endMs,
        minsUntilStart: Math.max(0, Math.floor((startMs - nowMs) / 60000)),
      };
    }
  }
  return null;
}

/**
 * Checks if extending an active session (ending at `currentEndMs`) by `additionalMinutes`
 * would overlap any upcoming confirmed booking on the same screen.
 */
export function checkExtensionConflict(
  currentEndMs,
  additionalMinutes,
  screenBookings = [],
  excludeBookingId = null,
  nowMs = Date.now()
) {
  const baseEnd = Math.max(nowMs, Number(currentEndMs || nowMs));
  const extendedEnd = baseEnd + Math.max(1, Number(additionalMinutes || 0)) * 60 * 1000;
  const windowStart = Math.min(nowMs, Number(currentEndMs || nowMs));

  let earliest = null;
  for (const b of screenBookings) {
    if (!b || b.status !== "confirmed") continue;
    if (excludeBookingId && String(b._id) === String(excludeBookingId)) continue;
    const startMs = getBookingStartMsIST(b.date, b.startTime);
    const endMs = getBookingEndMsIST(b);
    if (!startMs || !endMs || endMs <= nowMs) continue;
    if (Math.max(windowStart, startMs) < Math.min(extendedEnd, endMs)) {
      if (!earliest || startMs < earliest.startMs) {
        earliest = {
          booking: b,
          startMs,
          endMs,
          maxAdditionalMinutes: Math.max(0, Math.floor((startMs - baseEnd) / 60000)),
        };
      }
    }
  }
  return earliest;
}

/**
 * Returns the earliest upcoming confirmed booking after `referenceMs` on this screen,
 * along with how many free minutes remain before it starts.
 */
export function getNextBlockingBooking(
  screenBookings = [],
  referenceMs = Date.now(),
  excludeBookingId = null
) {
  let earliest = null;
  for (const b of screenBookings) {
    if (!b || b.status !== "confirmed") continue;
    if (excludeBookingId && String(b._id) === String(excludeBookingId)) continue;
    const startMs = getBookingStartMsIST(b.date, b.startTime);
    const endMs = getBookingEndMsIST(b);
    if (!startMs || !endMs || endMs <= referenceMs) continue;
    if (!earliest || startMs < earliest.startMs) {
      earliest = {
        booking: b,
        startMs,
        endMs,
        freeMinutesBefore: Math.max(0, Math.floor((startMs - referenceMs) / 60000)),
      };
    }
  }
  return earliest;
}
