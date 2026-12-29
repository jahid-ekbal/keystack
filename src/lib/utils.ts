import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn: typeof clsx = (...inputs: ClassValue[]) => {
  return twMerge(clsx(inputs));
};

export const getInitials = (name: string, fallback = "KS"): string => {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return initials || fallback;
};
