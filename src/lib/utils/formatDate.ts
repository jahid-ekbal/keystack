import { format, formatDistanceToNow, isValid, parseISO } from "date-fns";

const toDate = (input: Date | string | number | null | undefined): Date | null => {
  if (!input) return null;
  if (input instanceof Date) return isValid(input) ? input : null;
  if (typeof input === "string") {
    const parsed = parseISO(input);
    return isValid(parsed) ? parsed : isValid(new Date(input)) ? new Date(input) : null;
  }
  const d = new Date(input);
  return isValid(d) ? d : null;
};

export const formatDateTime = (
  input: Date | string | number | null | undefined,
): string => {
  const date = toDate(input);
  if (!date) return "Never";
  return format(date, "MMM d, yyyy HH:mm");
};

export const formatDateShort = (
  input: Date | string | number | null | undefined,
): string => {
  const date = toDate(input);
  if (!date) return "Never";
  return format(date, "MMM d, yyyy");
};

export const formatLogTimestamp = (
  input: Date | string | number | null | undefined,
): string => {
  const date = toDate(input);
  if (!date) return "N/A";
  return format(date, "yyyy-MM-dd HH:mm:ss");
};

export const formatRelative = (
  input: Date | string | number | null | undefined,
): string => {
  const date = toDate(input);
  if (!date) return "Never";
  return formatDistanceToNow(date, { addSuffix: true });
};

export const formatChartDay = (
  input: Date | string | number,
): string => {
  const date = toDate(input);
  if (!date) return "";
  return format(date, "MMM d");
};
