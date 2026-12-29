export interface ParsedIp {
  family: 4 | 6;
  bytes: Uint8Array;
}

const parseIpv4 = (input: string): Uint8Array | null => {
  const parts = input.split(".");
  if (parts.length !== 4) return null;
  const bytes = new Uint8Array(4);
  for (let index = 0; index < 4; index += 1) {
    const part = parts[index];
    if (!/^\d{1,3}$/.test(part)) return null;
    const value = Number(part);
    if (value > 255) return null;
    bytes[index] = value;
  }
  return bytes;
};

const parseIpv6Groups = (input: string): number[] | null => {
  if (!input || input.includes("%")) return null;
  const doubleColon = input.indexOf("::");
  if (doubleColon !== input.lastIndexOf("::")) return null;

  const parseSection = (section: string, allowEmbeddedIpv4: boolean) => {
    if (!section) return [] as number[];
    const groups: number[] = [];
    const parts = section.split(":");
    for (let index = 0; index < parts.length; index += 1) {
      const part = parts[index];
      if (
        allowEmbeddedIpv4 &&
        index === parts.length - 1 &&
        part.includes(".")
      ) {
        const embedded = parseIpv4(part);
        if (!embedded) return null;
        groups.push((embedded[0] << 8) | embedded[1]);
        groups.push((embedded[2] << 8) | embedded[3]);
        continue;
      }
      if (!/^[0-9a-fA-F]{1,4}$/.test(part)) return null;
      groups.push(Number.parseInt(part, 16));
    }
    return groups;
  };

  if (doubleColon === -1) {
    const groups = parseSection(input, true);
    return groups && groups.length === 8 ? groups : null;
  }

  const headText = input.slice(0, doubleColon);
  const tailText = input.slice(doubleColon + 2);
  const head = parseSection(headText, false);
  const tail = parseSection(tailText, true);
  if (!head || !tail) return null;
  const specified = head.length + tail.length;
  if (specified > 7) return null;
  return [...head, ...new Array<number>(8 - specified).fill(0), ...tail];
};

export const parseIp = (input: string): ParsedIp | null => {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (trimmed.includes(":")) {
    const groups = parseIpv6Groups(trimmed);
    if (!groups) return null;
    // Normalize IPv4-mapped addresses (::ffff:a.b.c.d) to plain IPv4.
    const isMapped =
      groups[0] === 0 &&
      groups[1] === 0 &&
      groups[2] === 0 &&
      groups[3] === 0 &&
      groups[4] === 0 &&
      groups[5] === 0xffff;
    if (isMapped) {
      const bytes = new Uint8Array(4);
      bytes[0] = (groups[6] >> 8) & 0xff;
      bytes[1] = groups[6] & 0xff;
      bytes[2] = (groups[7] >> 8) & 0xff;
      bytes[3] = groups[7] & 0xff;
      return { family: 4, bytes };
    }
    const bytes = new Uint8Array(16);
    groups.forEach((group, index) => {
      bytes[index * 2] = (group >> 8) & 0xff;
      bytes[index * 2 + 1] = group & 0xff;
    });
    return { family: 6, bytes };
  }

  const ipv4 = parseIpv4(trimmed);
  return ipv4 ? { family: 4, bytes: ipv4 } : null;
};

const formatIpv6 = (bytes: Uint8Array): string => {
  const groups: number[] = [];
  for (let index = 0; index < 8; index += 1) {
    groups.push((bytes[index * 2] << 8) | bytes[index * 2 + 1]);
  }

  let bestStart = -1;
  let bestLength = 0;
  for (let index = 0; index < 8;) {
    if (groups[index] !== 0) {
      index += 1;
      continue;
    }
    let end = index;
    while (end < 8 && groups[end] === 0) end += 1;
    const length = end - index;
    if (length > 1 && length > bestLength) {
      bestStart = index;
      bestLength = length;
    }
    index = end;
  }

  const hex = groups.map((group) => group.toString(16));
  if (bestStart === -1) return hex.join(":");
  const left = hex.slice(0, bestStart).join(":");
  const right = hex.slice(bestStart + bestLength).join(":");
  return `${left}::${right}`;
};

export const normalizeIp = (input: string): string => {
  const parsed = parseIp(input);
  if (!parsed) return input.trim();
  if (parsed.family === 4) {
    return Array.from(parsed.bytes).join(".");
  }
  return formatIpv6(parsed.bytes);
};

export const isValidIp = (input: string): boolean => parseIp(input) !== null;

export const isValidCidrOrIp = (input: string): boolean => {
  const trimmed = input.trim();
  if (!trimmed) return false;
  const slash = trimmed.indexOf("/");
  if (slash === -1) return parseIp(trimmed) !== null;
  if (trimmed.indexOf("/", slash + 1) !== -1) return false;

  const parsed = parseIp(trimmed.slice(0, slash));
  if (!parsed) return false;
  const prefixText = trimmed.slice(slash + 1);
  if (!/^\d{1,3}$/.test(prefixText)) return false;
  const prefix = Number(prefixText);
  const maxPrefix = parsed.family === 4 ? 32 : 128;
  return prefix >= 0 && prefix <= maxPrefix;
};

export const ipMatchesEntry = (ip: string, entry: string): boolean => {
  const address = parseIp(ip);
  const slash = entry.indexOf("/");
  const networkText = slash === -1 ? entry : entry.slice(0, slash);
  const network = parseIp(networkText);

  if (!address || !network) {
    return ip.trim() === entry.trim();
  }
  if (address.family !== network.family) return false;
  if (slash === -1) {
    return address.bytes.every((byte, index) => byte === network.bytes[index]);
  }

  const prefixText = entry.slice(slash + 1).trim();
  if (!/^\d{1,3}$/.test(prefixText)) return false;
  const prefix = Number(prefixText);
  if (prefix < 0 || prefix > address.bytes.length * 8) return false;

  const fullBytes = Math.floor(prefix / 8);
  for (let index = 0; index < fullBytes; index += 1) {
    if (address.bytes[index] !== network.bytes[index]) return false;
  }
  const remainingBits = prefix % 8;
  if (remainingBits === 0) return true;
  const mask = (0xff << (8 - remainingBits)) & 0xff;
  return (
    (address.bytes[fullBytes] & mask) === (network.bytes[fullBytes] & mask)
  );
};
