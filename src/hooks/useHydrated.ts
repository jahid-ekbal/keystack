"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/** Returns true only after client hydration completes to prevent SSR theme mismatches. */
export const useHydrated = () => {
  return useSyncExternalStore(emptySubscribe, getClientSnapshot, getServerSnapshot);
};
