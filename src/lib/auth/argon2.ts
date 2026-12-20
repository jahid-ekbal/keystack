import { hash, verify, type Options } from "@node-rs/argon2";

const ARGON2ID_OPTIONS: Options = {
  algorithm: 2, // Argon2id
  memoryCost: 19456, // 19 MiB OWASP baseline
  timeCost: 2,
  outputLen: 32,
  parallelism: 1,
};

export const hashPasswordArgon2 = async (password: string): Promise<string> => {
  return await hash(password, ARGON2ID_OPTIONS);
};

export const verifyPasswordArgon2 = async (
  hashedPassword: string,
  plainPassword: string,
): Promise<boolean> => {
  try {
    return await verify(hashedPassword, plainPassword);
  } catch {
    return false;
  }
};
