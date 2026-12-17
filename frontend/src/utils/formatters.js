/**
 * Formats a number in Indian Rupee (INR) notation, e.g., ₹42,500
 */
export function formatINR(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

/**
 * Formats an ISO date or Date object as "16 Dec 2026"
 */
export function formatDate(dateInput) {
  if (!dateInput) return "—";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Formats an ISO date or Date object as "16 Dec"
 */
export function formatShortDate(dateInput) {
  if (!dateInput) return "—";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}

/**
 * Converts a Date or ISO string to YYYY-MM-DD in local time for <input type="date">
 */
export function toDateInputValue(dateInput = new Date()) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Adds months to a date matching the backend's exact calendar overflow handling.
 */
export function addMonthsToDate(baseDate, months) {
  const date = new Date(baseDate);
  const targetMonth = date.getMonth() + Number(months);
  date.setMonth(targetMonth);
  if (date.getMonth() !== ((targetMonth % 12) + 12) % 12) {
    date.setDate(0);
  }
  return date;
}

/**
 * Returns day difference from start of today to start of target date.
 * Negative => overdue by |diff| days.
 * 0 => due today.
 * Positive => due in diff days.
 */
export function getDaysFromToday(dateInput) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(dateInput);
  const startOfTarget = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  );
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((startOfTarget - startOfToday) / msPerDay);
}

/**
 * Classifies a member's attention urgency & badge metadata.
 */
export function getMemberDueStatus(member) {
  if (!member) return { type: "paid", label: "Paid", daysDiff: 999 };
  if (member.status === "inactive") {
    return { type: "inactive", label: "Inactive", daysDiff: 999 };
  }

  const daysDiff = getDaysFromToday(member.nextDueDate);
  const hasBalance = (member.balanceDue || 0) > 0;

  if (daysDiff < 0) {
    const overdueDays = Math.abs(daysDiff);
    return {
      type: "overdue",
      label: `Overdue by ${overdueDays} ${overdueDays === 1 ? "day" : "days"}`,
      daysDiff,
      hasBalance,
    };
  }

  if (daysDiff <= 5) {
    const label =
      daysDiff === 0
        ? "Due Today"
        : `Due in ${daysDiff} ${daysDiff === 1 ? "day" : "days"}`;
    return {
      type: "expiring",
      label,
      daysDiff,
      hasBalance,
    };
  }

  if (hasBalance) {
    return {
      type: "partial",
      label: `${formatINR(member.balanceDue)} Balance Due`,
      daysDiff,
      hasBalance,
    };
  }

  return {
    type: "paid",
    label: "Active • Paid",
    daysDiff,
    hasBalance: false,
  };
}

/**
 * Extracts a 10-digit Indian mobile number and formats it for display.
 */
export function cleanIndianPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

/**
 * Generates a polite Vihaan Fitness WhatsApp reminder URL.
 */
export function buildWhatsAppReminderUrl(member) {
  const phone10 = cleanIndianPhone(member.phone);
  const status = getMemberDueStatus(member);
  const dueFormatted = formatDate(member.nextDueDate);
  const balance = Number(member.balanceDue) || 0;

  let message;

  if (status.type === "overdue" && balance > 0) {
    message = `Namaste ${member.name} ji, friendly reminder from *Vihaan Fitness*. Your gym membership renewal was due on ${dueFormatted} (${status.label.toLowerCase()}) and there is a pending balance of ${formatINR(balance)}. Please clear it at your earliest convenience. See you at the gym!`;
  } else if (status.type === "overdue") {
    message = `Namaste ${member.name} ji, friendly reminder from *Vihaan Fitness*. Your gym membership fee was due on ${dueFormatted} (${status.label.toLowerCase()}). Please renew your plan at the desk or via UPI. Keep training strong!`;
  } else if (status.type === "expiring") {
    const timing =
      status.daysDiff === 0
        ? "is due today"
        : `is coming up on ${dueFormatted} (in ${status.daysDiff} ${status.daysDiff === 1 ? "day" : "days"})`;
    const balancePart =
      balance > 0 ? ` along with pending balance of ${formatINR(balance)}` : "";
    message = `Namaste ${member.name} ji, friendly reminder from *Vihaan Fitness*. Your membership renewal ${timing}${balancePart}. Renew on time to keep your workout streak going!`;
  } else if (balance > 0) {
    message = `Namaste ${member.name} ji, friendly reminder from *Vihaan Fitness*. You have a pending fee balance of ${formatINR(balance)} toward your current plan (next due ${dueFormatted}). Kindly clear it on your next visit or via UPI. Thank you!`;
  } else {
    message = `Namaste ${member.name} ji, thank you for being part of *Vihaan Fitness*! Your current membership is active until ${dueFormatted}. Keep crushing your goals!`;
  }

  return `https://wa.me/91${phone10}?text=${encodeURIComponent(message)}`;
}
