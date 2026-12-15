// Addresses and ports, as Snort reads them.
// Every address in the game comes from 10.0.0.0/8 or a documentation range
// (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24).

export const HOME_NET = '10.0.0.0/16';
export const SCANNER_IP = '10.0.5.9';

export function ipToInt(ip) {
  const p = ip.split('.').map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    throw new Error(`bad IPv4 address: ${ip}`);
  }
  return ((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0;
}

export function inCidr(ip, cidr) {
  const [base, bitsStr] = cidr.split('/');
  const bits = bitsStr === undefined ? 32 : Number(bitsStr);
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return (ipToInt(ip) & mask) === (ipToInt(base) & mask);
}

export function isHome(ip) {
  return inCidr(ip, HOME_NET);
}

/**
 * Snort address spec against one address.
 * null or 'any' matches everything. $EXTERNAL_NET is configured as !$HOME_NET.
 */
export function matchAddress(spec, ip) {
  if (spec == null || spec === 'any') return true;
  if (spec.startsWith('!')) return !matchAddress(spec.slice(1), ip);
  if (spec === '$HOME_NET') return isHome(ip);
  if (spec === '$EXTERNAL_NET') return !isHome(ip);
  if (spec.includes('/')) return inCidr(ip, spec);
  return ip === spec;
}

/** Snort port spec against one port. A null port (ICMP) only matches 'any'. */
export function matchPort(spec, port) {
  if (spec == null || spec === 'any') return true;
  if (port == null) return false;
  if (spec.startsWith('!')) return !matchPort(spec.slice(1), port);
  if (spec.includes(':')) {
    const [a, b] = spec.split(':');
    const lo = a === '' ? 0 : Number(a);
    const hi = b === '' ? 65535 : Number(b);
    return port >= lo && port <= hi;
  }
  return port === Number(spec);
}

/** dsize spec: '<N', '>N' or 'N'. */
export function matchDsize(spec, size) {
  if (spec == null) return true;
  if (spec.startsWith('<')) return size < Number(spec.slice(1));
  if (spec.startsWith('>')) return size > Number(spec.slice(1));
  return size === Number(spec);
}
