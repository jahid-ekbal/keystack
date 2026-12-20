import crypto from "node:crypto";
import prisma from "@/lib/dbClient/prisma";

export const UID_REGEX = /^\d{9}$/;

export const isValidUid = (value: string): boolean => {
  return UID_REGEX.test(value);
};

export const generateNumericUid = (): string => {
  return String(crypto.randomInt(100_000_000, 1_000_000_000));
};

export const generateUniqueUid = async (maxAttempts = 12): Promise<string> => {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidate = generateNumericUid();
    const existing = await prisma.user.findUnique({
      where: { uid: candidate },
      select: { id: true },
    });
    if (!existing) {
      return candidate;
    }
  }
  throw new Error("Failed to generate a unique numeric UID");
};
