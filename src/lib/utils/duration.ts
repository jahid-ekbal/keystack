import {
  addDays,
  addHours,
  addMinutes,
  addMonths,
  addSeconds,
  addWeeks,
  addYears,
  formatDuration,
  intervalToDuration,
} from "date-fns";

export type DurationUnitType =
  | "seconds"
  | "minutes"
  | "hours"
  | "days"
  | "weeks"
  | "months"
  | "years"
  | "lifetime";

export const addLicenseDuration = (
  base: Date,
  value: number,
  unit: DurationUnitType,
): Date | null => {
  switch (unit) {
    case "seconds":
      return addSeconds(base, value);
    case "minutes":
      return addMinutes(base, value);
    case "hours":
      return addHours(base, value);
    case "days":
      return addDays(base, value);
    case "weeks":
      return addWeeks(base, value);
    case "months":
      return addMonths(base, value);
    case "years":
      return addYears(base, value);
    case "lifetime":
      return null;
  }
};

export const formatLicenseDuration = (
  value: number,
  unit: DurationUnitType,
): string => {
  if (unit === "lifetime") return "Lifetime";
  const label = value === 1 ? unit.slice(0, -1) : unit;
  return `${value} ${label}`;
};

export const formatRemainingTime = (expiresAt: Date | string | null): string => {
  if (!expiresAt) return "Lifetime";
  const target = typeof expiresAt === "string" ? new Date(expiresAt) : expiresAt;
  const now = new Date();
  if (target.getTime() <= now.getTime()) return "Expired";
  const duration = intervalToDuration({ start: now, end: target });
  const text = formatDuration(duration, {
    format: ["years", "months", "days", "hours", "minutes"],
    delimiter: " ",
  });
  return text || "Less than a minute";
};

export const extendDate = (
  currentExpiry: Date | null,
  value: number,
  unit: DurationUnitType,
): Date | null => {
  if (unit === "lifetime") return null;
  const now = new Date();
  const base = currentExpiry && currentExpiry.getTime() > now.getTime() ? currentExpiry : now;
  return addLicenseDuration(base, value, unit);
};
