import { calculateStayWindow, COLOMBO_OFFSET_MS, isValidPackageId } from "./package-data";
import { normalizeVillaName } from "./villa-data";
import type { BookingRecord, VillaName } from "./booking-types";

/**
 * Parses diverse date/time representations into a true epoch timestamp in milliseconds.
 * Values without a timezone are Sri Lanka local time.
 * Supports:
 * - "YYYY-MM-DD"
 * - "YYYY-MM-DD HH:MM" (24-hour)
 * - "YYYY-MM-DD hh:mm AM/PM" (12-hour)
 * - "YYYY-MM-DDTHH:mm:ss" (ISO)
 */
export function parseDateTimeToEpochMs(
  dateOrDateTimeStr: string,
  fallbackHour = 12,
  fallbackMinute = 0
): number | null {
  if (!dateOrDateTimeStr || typeof dateOrDateTimeStr !== "string") return null;
  const trimmed = dateOrDateTimeStr.trim();
  if (!trimmed) return null;

  // 1. Check for standard 12-hour AM/PM: "YYYY-MM-DD h:mm AM/PM"
  const ampmMatch = trimmed.match(
    /^(\d{4})-(\d{2})-(\d{2})[\sT]+(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?(?:\s*\(.*\))?$/i
  );
  if (ampmMatch) {
    const year = parseInt(ampmMatch[1], 10);
    const month = parseInt(ampmMatch[2], 10) - 1;
    const day = parseInt(ampmMatch[3], 10);
    let hour = parseInt(ampmMatch[4], 10);
    const minute = parseInt(ampmMatch[5], 10);
    const meridiem = ampmMatch[6]?.toUpperCase();

    if (meridiem === "PM" && hour < 12) hour += 12;
    if (meridiem === "AM" && hour === 12) hour = 0;

    return Date.UTC(year, month, day, hour, minute, 0) - COLOMBO_OFFSET_MS;
  }

  // 2. Check for date-only: "YYYY-MM-DD"
  const dateOnlyMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnlyMatch) {
    const year = parseInt(dateOnlyMatch[1], 10);
    const month = parseInt(dateOnlyMatch[2], 10) - 1;
    const day = parseInt(dateOnlyMatch[3], 10);
    return Date.UTC(year, month, day, fallbackHour, fallbackMinute, 0) - COLOMBO_OFFSET_MS;
  }

  // 3. Fallback to standard Date.parse
  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? null : parsed;
}

/** Formats an instant as Sri Lanka local ISO time, e.g. 2026-12-28T17:00:00+05:30. */
export function toColomboIsoString(epochMs: number): string {
  return `${new Date(epochMs + COLOMBO_OFFSET_MS).toISOString().slice(0, 19)}+05:30`;
}

/** Exact start and end of a stored booking. */
export function getBookingWindow(b: {
  checkin: string;
  checkout: string;
  packageId?: string;
  timingOption?: string;
}): { startMs: number; endMs: number } | null {
  const resolved = resolveCandidateStay(b);
  return "error" in resolved ? null : { startMs: resolved.startMs, endMs: resolved.endMs };
}

/** Statuses that always hold the villa. Inquiries are requests, not reservations. */
export const FIRM_STATUSES: readonly string[] = ["pending", "confirmed", "checked_in"];

export interface CandidateStaySpan {
  villaName: VillaName;
  startMs: number;
  endMs: number;
  checkinFormatted: string;
  checkoutFormatted: string;
  packageId?: string;
  timingOption?: string;
  nights: number;
  totalPriceLKR: number;
  packageName: string;
}

/**
 * Resolves checkin/checkout/package inputs into a normalized candidate stay span.
 */
export function resolveCandidateStay(payload: {
  villaName?: unknown;
  villa?: unknown;
  packageId?: unknown;
  package?: unknown;
  timingOption?: unknown;
  timing?: unknown;
  selectedDate?: unknown;
  date?: unknown;
  checkin?: unknown;
  checkout?: unknown;
}): CandidateStaySpan | { error: string } {
  const villaName = normalizeVillaName(payload.villaName ?? payload.villa);
  const rawPackageId = String(payload.packageId ?? payload.package ?? "").trim();
  const timingOptionId = String(payload.timingOption ?? payload.timing ?? "").toUpperCase().trim() || "A";

  const arrivalDateStr = String(
    payload.selectedDate ?? payload.date ?? payload.checkin ?? ""
  ).trim().slice(0, 10);

  // Validate arrival date
  if (!/^\d{4}-\d{2}-\d{2}$/.test(arrivalDateStr)) {
    return { error: "Please choose a valid check-in date in YYYY-MM-DD format." };
  }

  const arrivalNoon = Date.parse(`${arrivalDateStr}T12:00:00Z`);
  if (Number.isNaN(arrivalNoon) || new Date(arrivalNoon).toISOString().slice(0, 10) !== arrivalDateStr) {
    return { error: "Please choose a valid check-in date." };
  }

  // Nights are counted between calendar dates; package times decide the hours.
  const departureNoon = Date.parse(`${String(payload.checkout ?? "").trim().slice(0, 10)}T12:00:00Z`);
  const nights = Number.isNaN(departureNoon)
    ? 1
    : Math.max(1, Math.round((departureNoon - arrivalNoon) / 86_400_000));

  if (isValidPackageId(rawPackageId)) {
    const calc = calculateStayWindow(arrivalDateStr, rawPackageId, timingOptionId, nights, villaName);
    return {
      villaName,
      startMs: calc.checkinEpochMs,
      endMs: calc.checkoutEpochMs,
      checkinFormatted: calc.checkinDateTime,
      checkoutFormatted: calc.checkoutDateTime,
      packageId: calc.packageId,
      timingOption: calc.timingOption?.id,
      nights: calc.nights,
      totalPriceLKR: calc.priceLKR,
      packageName: calc.packageName,
    };
  }

  // Check if raw checkin and checkout contain times or custom dates
  const rawCheckin = String(payload.checkin ?? arrivalDateStr).trim();
  const rawCheckout = String(payload.checkout ?? "").trim();

  // If no checkout specified, default to next day 11:00 AM
  const checkinMs = parseDateTimeToEpochMs(rawCheckin, 14, 0); // 2:00 PM standard
  let checkoutMs: number | null = null;

  if (rawCheckout) {
    checkoutMs = parseDateTimeToEpochMs(rawCheckout, 11, 0); // 11:00 AM standard
  } else {
    // Default to 1-night stay
    if (checkinMs !== null) {
      checkoutMs = checkinMs + 21 * 3600 * 1000; // 21 hours later
    }
  }

  if (checkinMs === null || checkoutMs === null || checkoutMs <= checkinMs) {
    return { error: "Check-out time must be after check-in time." };
  }

  return {
    villaName,
    startMs: checkinMs,
    endMs: checkoutMs,
    checkinFormatted: toColomboIsoString(checkinMs),
    checkoutFormatted: toColomboIsoString(checkoutMs),
    nights,
    totalPriceLKR: 0,
    packageName: "Custom Stay",
  };
}

export interface BookingConflictDetails {
  hasConflict: boolean;
  conflictingBooking?: BookingRecord;
  message?: string;
}

/**
 * Checks whether the candidate stay interval conflicts with any existing booking for the specified villa.
 *
 * Excludes cancelled and checked-out bookings.
 * Standard interval overlap: startA < endB && endA > startB.
 */
export function findBookingConflict(
  candidate: CandidateStaySpan,
  existingBookings: BookingRecord[],
  excludeBookingId?: string
): BookingConflictDetails {
  for (const b of existingBookings) {
    // Skip self when updating an existing booking
    if (excludeBookingId && b.id === excludeBookingId) continue;

    // Must be for the same villa
    if (normalizeVillaName(b.villaName) !== candidate.villaName) continue;

    // Skip cancelled or checked out bookings
    if (b.status === "cancelled" || b.status === "checked_out") continue;

    const window = getBookingWindow(b);
    if (!window) continue;
    const { startMs: bStartMs, endMs: bEndMs } = window;

    // Overlap condition:
    // candidate.startMs < bEndMs && candidate.endMs > bStartMs
    if (candidate.startMs < bEndMs && candidate.endMs > bStartMs) {
      return {
        hasConflict: true,
        conflictingBooking: b,
        message: `Villa ${candidate.villaName} is already booked for the requested period (${candidate.checkinFormatted} – ${candidate.checkoutFormatted}). Overlaps existing reservation ${b.reference}.`,
      };
    }
  }

  return { hasConflict: false };
}
