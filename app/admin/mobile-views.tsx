"use client";

import React from "react";
import {
  AlertTriangle,
  CalendarDays,
  ChevronRight,
  CircleDollarSign,
  FileText,
  LayoutDashboard,
  Mail,
  Menu,
  MessageCircle,
  Plus,
  Printer,
  Trash2,
} from "lucide-react";
import type { BookingRecord, BookingStatus } from "@/lib/booking-types";
import { bookingStatuses } from "@/lib/booking-types";
import type { GuestRecord } from "@/lib/admin-db";
import { calculateNights, formatDateDisplay, getTodayIsoDate, toIsoDateString } from "@/lib/admin-date-utils";
import { getPackageById } from "@/lib/package-data";

/** Phone layouts for the owner dashboard. Everything here is hidden from the md breakpoint up. */

type Money = (lkr: number) => string;

const titleCase = (value: string) =>
  value.replaceAll("_", " ").replace(/\b\w/g, (m) => m.toUpperCase());

const STATUS_STYLE: Record<string, { pill: string; bar: string }> = {
  confirmed: { pill: "border-emerald-200 bg-emerald-50 text-emerald-900", bar: "bg-emerald-600" },
  checked_in: { pill: "border-indigo-200 bg-indigo-50 text-indigo-900", bar: "bg-indigo-600" },
  inquiry: { pill: "border-sky-200 bg-sky-50 text-sky-900", bar: "bg-sky-600" },
  pending: { pill: "border-amber-200 bg-amber-50 text-amber-900", bar: "bg-amber-500" },
  checked_out: { pill: "border-stone-200 bg-stone-100 text-stone-700", bar: "bg-stone-400" },
  cancelled: { pill: "border-rose-200 bg-rose-50 text-rose-800", bar: "bg-rose-500" },
};

const PAYMENT_STYLE: Record<string, string> = {
  paid: "text-emerald-800",
  partial: "text-amber-800",
  unpaid: "text-rose-800",
  refunded: "text-stone-600",
};

function dayParts(iso: string) {
  const text = formatDateDisplay(iso, { monthFormat: "short", showDayOfWeek: true });
  const date = new Date(`${toIsoDateString(iso)}T12:00:00Z`);
  return {
    day: date.getUTCDate(),
    month: date.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }),
    weekday: date.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }),
    text,
  };
}

function stayText(b: BookingRecord) {
  const nights = calculateNights(b.checkin, b.checkout);
  const name = getPackageById(b.packageId)?.name ?? "Other stay";
  if (nights === 0) return name;
  return nights === 1 ? name : `${name}, ${nights} nights`;
}

/* -------------------------------------------------------------------------- */
/* Bottom navigation                                                          */
/* -------------------------------------------------------------------------- */

export function BottomNav({
  active,
  inquiries,
  onSelect,
  onAdd,
  onMore,
}: {
  active: string;
  inquiries: number;
  onSelect: (tab: "reservations" | "calendar" | "financials") => void;
  onAdd: () => void;
  onMore: () => void;
}) {
  const item = (on: boolean) =>
    `relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
      on ? "text-[#183D32]" : "text-[#5A6660]"
    }`;
  const icon = (on: boolean) =>
    `flex h-7 w-12 items-center justify-center rounded-full transition-colors ${on ? "bg-[#183D32] text-white" : ""}`;
  const isMore = !["reservations", "calendar", "financials"].includes(active);

  return (
    <nav
      aria-label="Main"
      className="tt-bottom-nav no-print fixed inset-x-0 bottom-0 z-40 flex items-center border-t border-[#E5DFD3] bg-white px-2 lg:hidden"
    >
      <button type="button" onClick={() => onSelect("reservations")} aria-current={active === "reservations" ? "page" : undefined} className={item(active === "reservations")}>
        <span className={icon(active === "reservations")}><LayoutDashboard size={19} /></span>
        Bookings
        {inquiries > 0 && (
          <span className="absolute right-1/2 top-0.5 flex h-[18px] min-w-[18px] translate-x-6 items-center justify-center rounded-full bg-sky-700 px-1 text-[11px] font-bold text-white">
            <span className="sr-only">Unanswered inquiries: </span>
            {inquiries}
          </span>
        )}
      </button>
      <button type="button" onClick={() => onSelect("calendar")} aria-current={active === "calendar" ? "page" : undefined} className={item(active === "calendar")}>
        <span className={icon(active === "calendar")}><CalendarDays size={19} /></span>
        Calendar
      </button>
      <div className="flex flex-1 justify-center">
        <button
          type="button"
          onClick={onAdd}
          aria-label="Add booking"
          className="flex h-14 w-14 -translate-y-3 items-center justify-center rounded-full bg-[#C8A45D] text-[#131514] shadow-[0_6px_16px_rgba(24,61,50,0.28)] ring-4 ring-white active:scale-95"
        >
          <Plus size={26} strokeWidth={2.4} />
        </button>
      </div>
      <button type="button" onClick={() => onSelect("financials")} aria-current={active === "financials" ? "page" : undefined} className={item(active === "financials")}>
        <span className={icon(active === "financials")}><CircleDollarSign size={19} /></span>
        Payments
      </button>
      <button type="button" onClick={onMore} aria-label="Open navigation menu" className={item(isMore)}>
        <span className={icon(isMore)}><Menu size={19} /></span>
        More
      </button>
    </nav>
  );
}

/* -------------------------------------------------------------------------- */
/* Booking list                                                               */
/* -------------------------------------------------------------------------- */

export type MobileListView = "all" | "upcoming" | "inquiry" | "in_house";

export function filterForPhone(bookings: BookingRecord[], view: MobileListView): BookingRecord[] {
  if (view === "inquiry") return bookings.filter((b) => b.status === "inquiry");
  if (view === "in_house") return bookings.filter((b) => b.status === "checked_in");
  if (view === "upcoming") {
    const today = getTodayIsoDate();
    return bookings
      .filter((b) => !["cancelled", "checked_out"].includes(b.status) && toIsoDateString(b.checkin) >= today)
      .sort((a, b) => a.checkin.localeCompare(b.checkin));
  }
  return bookings;
}

export function ListViewChips({
  bookings,
  value,
  onChange,
}: {
  bookings: BookingRecord[];
  value: MobileListView;
  onChange: (view: MobileListView) => void;
}) {
  const options: { id: MobileListView; name: string }[] = [
    { id: "all", name: "All" },
    { id: "upcoming", name: "Upcoming" },
    { id: "inquiry", name: "Inquiries" },
    { id: "in_house", name: "Staying" },
  ];
  return (
    <div role="group" aria-label="Show bookings" className="tt-chips -mx-4 flex gap-1.5 overflow-x-auto px-4 md:hidden">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold ${
            value === o.id ? "border-[#183D32] bg-[#183D32] text-white" : "border-[#E5DFD3] bg-white text-[#183D32]"
          }`}
        >
          {o.name}
          <span className={value === o.id ? "text-white/80" : "text-[#5A6660]"}>{filterForPhone(bookings, o.id).length}</span>
        </button>
      ))}
    </div>
  );
}

export function BookingCards({
  bookings,
  loading,
  conflictIds,
  money,
  onEdit,
  onStatus,
  onPayment,
  onMessage,
  onInvoice,
  onDelete,
}: {
  bookings: BookingRecord[];
  loading: boolean;
  conflictIds: Set<string>;
  money: Money;
  onEdit: (b: BookingRecord) => void;
  onStatus: (b: BookingRecord, status: BookingStatus) => void;
  onPayment: (b: BookingRecord) => void;
  onMessage: (b: BookingRecord) => void;
  onInvoice: (b: BookingRecord) => void;
  onDelete: (id: string) => void;
}) {
  if (loading && bookings.length === 0) {
    return <p className="py-14 text-center text-sm text-[#5A6660] md:hidden">Loading bookings...</p>;
  }
  if (bookings.length === 0) {
    return (
      <div className="px-6 py-14 text-center md:hidden">
        <p className="text-base font-semibold text-[#183D32]">No bookings here</p>
        <p className="mt-1 text-sm text-[#5A6660]">Clear the search or choose All. Tap + to add a booking.</p>
      </div>
    );
  }
  return (
    <ul className="space-y-3 md:hidden">
      {bookings.map((b) => {
        const style = STATUS_STYLE[b.status] ?? STATUS_STYLE.pending;
        const from = dayParts(b.checkin);
        const to = dayParts(b.checkout);
        const dayUse = toIsoDateString(b.checkin) === toIsoDateString(b.checkout);
        const due = Math.max(0, b.totalAmount - b.paidAmount);
        return (
          <li key={b.id} data-booking={b.id} className="relative overflow-hidden rounded-2xl border border-[#E5DFD3] bg-white">
            <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${style.bar}`} />
            <div className="p-4 pl-5">
              <div className="flex items-start justify-between gap-3">
                <button type="button" onClick={() => onEdit(b)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-[17px] font-semibold leading-snug text-[#183D32]">{b.guestName}</span>
                  <span className="mt-0.5 block truncate text-[13px] text-[#5A6660]">
                    Villa {b.villaName} · {stayText(b)}
                  </span>
                </button>
                <label className="relative shrink-0">
                  <span className="sr-only">Status of {b.guestName}</span>
                  <select
                    value={b.status}
                    onChange={(e) => onStatus(b, e.target.value as BookingStatus)}
                    className={`tt-pill-select rounded-full border py-1.5 pl-3 text-[13px] font-semibold ${style.pill}`}
                  >
                    {bookingStatuses.map((s) => (
                      <option key={s} value={s}>{titleCase(s)}</option>
                    ))}
                  </select>
                </label>
              </div>

              {conflictIds.has(b.id) && (
                <p className="mt-2.5 flex items-center gap-1.5 text-[13px] font-semibold text-rose-800">
                  <AlertTriangle size={15} /> Overlaps another confirmed booking
                </p>
              )}

              <div className="mt-3.5 flex items-end justify-between gap-3">
                <div className="flex items-center gap-2.5 text-[#183D32]">
                  <span className="leading-none">
                    <span className="font-serif text-[26px]">{from.day}</span>
                    <span className="ml-1 text-[13px] font-semibold">{from.month}</span>
                    <span className="mt-1 block text-[13px] text-[#5A6660]">{from.weekday}</span>
                  </span>
                  {!dayUse && (
                    <>
                      <ChevronRight size={18} className="text-[#8A6A24]" aria-label="to" />
                      <span className="leading-none">
                        <span className="font-serif text-[26px]">{to.day}</span>
                        <span className="ml-1 text-[13px] font-semibold">{to.month}</span>
                        <span className="mt-1 block text-[13px] text-[#5A6660]">{to.weekday}</span>
                      </span>
                    </>
                  )}
                </div>
                <div className="text-right">
                  <span className="block text-base font-semibold text-[#183D32]">{money(b.totalAmount)}</span>
                  <span className={`block text-[13px] font-medium ${PAYMENT_STYLE[b.paymentStatus]}`}>
                    {due > 0 ? `${money(due)} due` : "Fully paid"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex border-t border-[#EFE9DC] text-[13px] font-semibold text-[#183D32]">
              <button type="button" onClick={() => onMessage(b)} className="flex min-h-12 flex-1 items-center justify-center gap-1.5 active:bg-[#F8F6F0]">
                <MessageCircle size={17} className="text-emerald-700" /> Message
              </button>
              <button type="button" onClick={() => onPayment(b)} className="flex min-h-12 flex-1 items-center justify-center gap-1.5 border-l border-[#EFE9DC] active:bg-[#F8F6F0]">
                <CircleDollarSign size={17} className="text-[#8A6A24]" /> Payment
              </button>
              <button type="button" onClick={() => onInvoice(b)} aria-label={`Invoice for ${b.guestName}`} className="flex min-h-12 w-12 items-center justify-center border-l border-[#EFE9DC] active:bg-[#F8F6F0]">
                <Printer size={17} />
              </button>
              <button type="button" onClick={() => onDelete(b.id)} aria-label={`Delete booking of ${b.guestName}`} className="flex min-h-12 w-12 items-center justify-center border-l border-[#EFE9DC] text-rose-700 active:bg-rose-50">
                <Trash2 size={17} />
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* -------------------------------------------------------------------------- */
/* Payments                                                                   */
/* -------------------------------------------------------------------------- */

export function PaymentCards({
  bookings,
  money,
  onPayment,
}: {
  bookings: BookingRecord[];
  money: Money;
  onPayment: (b: BookingRecord) => void;
}) {
  // Unsettled balances first
  const rows = bookings
    .filter((b) => b.status !== "cancelled")
    .map((b) => ({ b, due: Math.max(0, b.totalAmount - b.paidAmount) }))
    .sort((x, y) => Number(y.due > 0) - Number(x.due > 0));
  return (
    <ul className="divide-y divide-[#EFE9DC] md:hidden">
      {rows.map(({ b, due }) => {
        const share = b.totalAmount > 0 ? Math.min(100, Math.round((b.paidAmount / b.totalAmount) * 100)) : 0;
        return (
          <li key={b.id}>
            <button type="button" onClick={() => onPayment(b)} aria-label={`Record payment for ${b.guestName}`} className="w-full p-4 text-left active:bg-[#F8F6F0]">
              <span className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-base font-semibold text-[#183D32]">{b.guestName}</span>
                <span className={`shrink-0 text-base font-semibold ${due > 0 ? "text-amber-800" : "text-emerald-800"}`}>
                  {due > 0 ? `${money(due)} due` : "Paid"}
                </span>
              </span>
              <span className="mt-0.5 flex items-baseline justify-between gap-3 text-[13px] text-[#5A6660]">
                <span className="truncate">{b.villaName} · {formatDateDisplay(b.checkin)}</span>
                <span className="shrink-0">{money(b.paidAmount)} of {money(b.totalAmount)}</span>
              </span>
              <span aria-hidden="true" className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-[#EFE9DC]">
                <span className="block h-full rounded-full bg-emerald-600" style={{ width: `${share}%` }} />
              </span>
            </button>
          </li>
        );
      })}
      {rows.length === 0 && <li className="py-12 text-center text-sm text-[#5A6660]">No payments to show yet.</li>}
    </ul>
  );
}

/* -------------------------------------------------------------------------- */
/* Guests                                                                     */
/* -------------------------------------------------------------------------- */

export function GuestCards({
  guests,
  money,
  onNotes,
}: {
  guests: GuestRecord[];
  money: Money;
  onNotes: (g: GuestRecord) => void;
}) {
  const action = "flex h-11 w-11 items-center justify-center rounded-full border border-[#E5DFD3]";
  return (
    <ul className="divide-y divide-[#EFE9DC] md:hidden">
      {guests.map((g) => {
        const phone = (g.phone || "").replace(/[^0-9]/g, "");
        return (
          <li key={g.id} className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-[#183D32]">{g.name}</p>
                <p className="truncate text-[13px] text-[#5A6660]">{g.phone || g.email || "No contact details"}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                {phone && (
                  <a
                    href={`https://wa.me/${phone}?text=${encodeURIComponent(`Dear ${g.name}, warm greetings from Tranquil Terrace Galle!`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`WhatsApp ${g.name}`}
                    className={`${action} text-emerald-700`}
                  >
                    <MessageCircle size={19} />
                  </a>
                )}
                {g.email && (
                  <a href={`mailto:${g.email}`} aria-label={`Email ${g.name}`} className={`${action} text-[#8A6A24]`}>
                    <Mail size={19} />
                  </a>
                )}
                <button type="button" onClick={() => onNotes(g)} aria-label={`Notes for ${g.name}`} className={`${action} text-[#183D32]`}>
                  <FileText size={18} />
                </button>
              </div>
            </div>
            <p className="mt-2 text-[13px] text-[#5A6660]">
              {g.totalBookings} stay{g.totalBookings === 1 ? "" : "s"} · {money(g.totalSpentLKR)} paid
              {g.lastStay ? ` · last ${formatDateDisplay(g.lastStay)}` : ""}
            </p>
            {g.notes && <p className="mt-1.5 text-sm text-[#183D32]">{g.notes}</p>}
          </li>
        );
      })}
      {guests.length === 0 && <li className="py-12 text-center text-sm text-[#5A6660]">No guests found.</li>}
    </ul>
  );
}

/* -------------------------------------------------------------------------- */
/* Month agenda under the phone calendar                                      */
/* -------------------------------------------------------------------------- */

export function MonthAgenda({
  bookings,
  year,
  month,
  villa,
  onOpen,
}: {
  bookings: BookingRecord[];
  year: number;
  month: number;
  villa: "All" | "Araliya" | "Olu";
  onOpen: (b: BookingRecord) => void;
}) {
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const rows = bookings
    .filter(
      (b) =>
        b.status !== "cancelled" &&
        (villa === "All" || b.villaName === villa) &&
        toIsoDateString(b.checkin).startsWith(prefix)
    )
    .sort((a, b) => a.checkin.localeCompare(b.checkin));
  return (
    <section className="md:hidden">
      <h2 className="mb-2.5 font-serif text-lg text-[#183D32]">Arrivals this month</h2>
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-[#E5DFD3] bg-white px-4 py-8 text-center text-sm text-[#5A6660]">
          No arrivals this month. Tap a day to add a booking.
        </p>
      ) : (
        <ul className="divide-y divide-[#EFE9DC] overflow-hidden rounded-2xl border border-[#E5DFD3] bg-white">
          {rows.map((b) => {
            const from = dayParts(b.checkin);
            const style = STATUS_STYLE[b.status] ?? STATUS_STYLE.pending;
            return (
              <li key={b.id}>
                <button type="button" onClick={() => onOpen(b)} className="flex min-h-16 w-full items-center gap-3.5 px-4 py-2.5 text-left active:bg-[#F8F6F0]">
                  <span className="w-9 shrink-0 text-center leading-none">
                    <span className="block font-serif text-2xl text-[#183D32]">{from.day}</span>
                    <span className="mt-1 block text-xs text-[#5A6660]">{from.weekday}</span>
                  </span>
                  <span aria-hidden="true" className={`h-9 w-1 shrink-0 rounded-full ${style.bar}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-[#183D32]">{b.guestName}</span>
                    <span className="block truncate text-[13px] text-[#5A6660]">{b.villaName} · {stayText(b)}</span>
                  </span>
                  <span className={`hidden shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold min-[360px]:inline ${style.pill}`}>{titleCase(b.status)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
