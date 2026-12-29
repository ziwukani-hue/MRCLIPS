import { BlockList, isIP } from "node:net";
import { lookup } from "node:dns/promises";

const blockedIPv4 = new BlockList();

const blockedIPv4Ranges = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const;

for (const [address, prefix] of blockedIPv4Ranges) {
  blockedIPv4.addSubnet(address, prefix, "ipv4");
}

const blockedIPv6 = new BlockList();

const blockedIPv6Ranges = [
  ["::", 128],
  ["::1", 128],
  ["::ffff:0:0", 96],
  ["64:ff9b::", 96],
  ["100::", 64],
  ["2001:db8::", 32],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const;

for (const [address, prefix] of blockedIPv6Ranges) {
  blockedIPv6.addSubnet(address, prefix, "ipv6");
}

export function isPublicIp(address: string): boolean {
  const family = isIP(address);

  if (family === 4) {
    return !blockedIPv4.check(address, "ipv4");
  }

  if (family === 6) {
    return !blockedIPv6.check(address, "ipv6");
  }

  return false;
}

export async function validatePublicHostname(
  hostname: string,
): Promise<boolean> {
  if (
    !hostname ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local")
  ) {
    return false;
  }

  if (isIP(hostname)) {
    return isPublicIp(hostname);
  }

  try {
    const addresses = await lookup(hostname, {
      all: true,
      verbatim: true,
    });

    return (
      addresses.length > 0 &&
      addresses.every((entry) => isPublicIp(entry.address))
    );
  } catch {
    return false;
  }
}