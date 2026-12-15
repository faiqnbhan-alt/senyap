// The small office building whose network the player watches.
// Each host is one window. floor 0 is the top floor.

export const HOSTS = [
  { id: 'web', ip: '10.0.1.10', name: 'web-01', role: 'server', life: 'fan', agent: true, floor: 0, col: 0, service: 80 },
  { id: 'mail', ip: '10.0.1.20', name: 'mail-01', role: 'server', life: 'fan', agent: true, floor: 0, col: 1, service: 25 },
  { id: 'db', ip: '10.0.1.30', name: 'db-01', role: 'server', life: 'reels', agent: true, floor: 0, col: 2, service: 5432 },
  { id: 'files', ip: '10.0.2.15', name: 'files-01', role: 'server', life: 'shelves', agent: true, floor: 0, col: 3, service: 445 },
  { id: 'payroll', ip: '10.0.3.12', name: 'pay-ws', role: 'desk', life: 'lamp', agent: true, floor: 1, col: 0, service: null },
  { id: 'hr', ip: '10.0.3.20', name: 'hr-ws', role: 'desk', life: 'blinds', agent: true, floor: 1, col: 1, service: null },
  { id: 'late', ip: '10.0.4.31', name: 'ws-31', role: 'desk', life: 'worker', agent: true, floor: 1, col: 2, service: null },
  { id: 'design', ip: '10.0.4.40', name: 'ws-40', role: 'desk', life: 'plant', agent: true, floor: 1, col: 3, service: 6001 },
  { id: 'cat', ip: '10.0.4.23', name: 'ws-23', role: 'desk', life: 'cat', agent: false, floor: 2, col: 0, service: null },
  { id: 'printer', ip: '10.0.4.50', name: 'prn-50', role: 'device', life: 'printer', agent: false, floor: 2, col: 1, service: 9100 },
  { id: 'lab', ip: '10.0.6.20', name: 'lab-20', role: 'sandbox', life: 'lab', agent: true, floor: 2, col: 2, service: 6200 },
  { id: 'it', ip: '10.0.5.9', name: 'scan-09', role: 'scanner', life: 'it', agent: true, floor: 2, col: 3, service: null },
  { id: 'backup', ip: '10.0.2.30', name: 'bak-01', role: 'server', life: 'reels', agent: true, floor: 3, col: 0, service: 22 },
  { id: 'dns', ip: '10.0.0.53', name: 'dns-01', role: 'server', life: 'fan', agent: true, floor: 3, col: 1, service: 53 },
  { id: 'cctv', ip: '10.0.6.8', name: 'cam-08', role: 'device', life: 'camera', agent: false, floor: 3, col: 2, service: 554 },
  { id: 'lobby', ip: '10.0.4.12', name: 'lobby-12', role: 'desk', life: 'lobby', agent: true, floor: 3, col: 3, service: null },
];

export const FLOORS = 4;
export const COLS = 4;

const BY_IP = new Map(HOSTS.map((h) => [h.ip, h]));
const BY_ID = new Map(HOSTS.map((h) => [h.id, h]));

export function hostByIp(ip) {
  return BY_IP.get(ip) || null;
}
export function hostById(id) {
  return BY_ID.get(id) || null;
}

export const DESKS = HOSTS.filter((h) => h.role === 'desk');
export const SERVERS = HOSTS.filter((h) => h.role === 'server');

/** Hosts Kelip has implanted. The lab (sandbox) and the scanner are never targets. */
export const TARGETS = HOSTS.filter((h) => h.role === 'server' || h.role === 'desk' || h.role === 'device');

/** Night 3 onward: the compromised workstation Kelip uses from inside. */
export const INSIDE_ATTACKER = hostById('cat');

export const EXTERNAL = {
  lamps: { ip: '198.51.100.20', name: 'lamps.example' },
  notes: { ip: '192.0.2.80', name: 'threatnotes.example' },
  news: { ip: '192.0.2.10', name: 'news.example' },
  shop: { ip: '198.51.100.31', name: 'shop.example' },
  cdn: { ip: '198.51.100.44', name: 'cdn.example' },
  supplier: { ip: '192.0.2.25', name: 'mx.lamps.example' },
  resolver: { ip: '192.0.2.53', name: 'resolver.example' },
  time: { ip: '192.0.2.123', name: 'time.example' },
  updates: { ip: '198.51.100.90', name: 'updates.example' },
  partner: { ip: '198.51.100.66', name: 'sharing.example' },
  contractor: { ip: '198.51.100.140', name: 'contractor.example' },
  video: { ip: '198.51.100.77', name: 'meet.example' },
};

/** Kelip's operators. Spread across ranges so an address alone gives nothing away. */
export const ATTACKERS = ['203.0.113.44', '203.0.113.71', '192.0.2.199', '198.51.100.213', '203.0.113.130', '192.0.2.231'];
