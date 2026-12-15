// Event generation. Each event is one directed flow the sensor saw:
// src:sport -> dst:dport, a protocol, the payload of its first data packet
// (payload, dsize) and whether it was part of an attack (malicious).
// Nothing about the night's result is decided here: the rule decides
// what alerts, and the analyst decides what is contained.

import { Rng } from './rng.js';
import { HOSTS, DESKS, TARGETS, EXTERNAL, ATTACKERS, INSIDE_ATTACKER, hostById } from './world.js';
import { SCANNER_IP } from './net.js';

export const NIGHT_START_MIN = 22 * 60;
export const NIGHT_LENGTH_MIN = 480;

export function clockOf(t) {
  const m = Math.floor(NIGHT_START_MIN + t * NIGHT_LENGTH_MIN) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

const eph = (rng) => rng.int(49152, 65535);

/** Opaque bytes that can never spell a content tile (no capital letters). */
function noise(rng, n) {
  const chars = 'abcdef0123456789.:-_~';
  let s = '';
  for (let i = 0; i < n; i++) s += chars[rng.int(0, chars.length - 1)];
  return s;
}

const SITES = ['Weather for Kuala Lumpur', 'Lamp posts: catalogue 2026', 'Team lunch menu', 'Train times', 'Football results', 'Recipe: nasi lemak'];
const ORDER_PARTS = ['KLP1-220', 'KLP1-180', 'KLP1-305'];
const SUBJECTS_PLAIN = ['Meeting moved to 10:00', 'Invoice 55102 attached', 'Lunch on Friday?', 'Printer toner'];
const KELIP_OPS = [
  { cmd: 'RUN id', reply: 'uid=0(root) gid=0(root) groups=0(root)' },
  { cmd: 'LIST /srv', reply: 'backups/ www/ keys/' },
  { cmd: 'GET /etc/hostname', reply: null },
  { cmd: 'PING', reply: 'PONG' },
];

/** Benign kinds. Each returns the attributes of one harmless event. */
export const BENIGN_KINDS = {
  web(rng) {
    const c = rng.pick(DESKS);
    const s = rng.pick([EXTERNAL.news, EXTERNAL.shop, EXTERNAL.cdn]);
    const title = rng.pick(SITES);
    return { kind: 'web', proto: 'tcp', src: s.ip, sport: 80, dst: c.ip, dport: eph(rng), initiator: 'dst', payload: `HTTP/1.1 200 OK\r\nContent-Type: text/html\r\n\r\n<html><title>${title}</title>`, dsize: rng.int(600, 1460), story: { key: 'web', site: s.name, host: c.id, title } };
  },
  tls(rng) {
    const c = rng.pick(DESKS);
    const s = rng.pick([EXTERNAL.news, EXTERNAL.shop, EXTERNAL.cdn, EXTERNAL.video]);
    return { kind: 'tls', proto: 'tcp', src: s.ip, sport: 443, dst: c.ip, dport: eph(rng), initiator: 'dst', payload: `\x17\x03\x03${noise(rng, 40)}`, dsize: rng.int(300, 1460), story: { key: 'tls', site: s.name, host: c.id } };
  },
  dns(rng) {
    const dnsHost = hostById('dns');
    const name = rng.pick(['www.news.example', 'shop.example', 'cdn.example', 'updates.example', 'meet.example']);
    const shape = rng.int(0, 2);
    if (shape === 0) {
      const c = rng.pick(DESKS);
      return { kind: 'dns', proto: 'udp', src: c.ip, sport: eph(rng), dst: dnsHost.ip, dport: 53, initiator: 'src', payload: `\x01\x00 A? ${name}`, dsize: rng.int(30, 60), story: { key: 'dns', name, host: c.id } };
    }
    if (shape === 1) {
      return { kind: 'dns', proto: 'udp', src: dnsHost.ip, sport: eph(rng), dst: EXTERNAL.resolver.ip, dport: 53, initiator: 'src', payload: `\x01\x00 A? ${name}`, dsize: rng.int(30, 60), story: { key: 'dns', name, host: 'dns' } };
    }
    return { kind: 'dns', proto: 'udp', src: EXTERNAL.resolver.ip, sport: 53, dst: dnsHost.ip, dport: eph(rng), initiator: 'dst', payload: `\x81\x80 A ${name} 198.51.100.${rng.int(2, 250)}`, dsize: rng.int(60, 140), story: { key: 'dns', name, host: 'dns' } };
  },
  out(rng) {
    const c = rng.pick(DESKS);
    const s = rng.pick([EXTERNAL.shop, EXTERNAL.news, EXTERNAL.lamps]);
    const tls = rng.chance(0.5);
    return { kind: 'out', proto: 'tcp', src: c.ip, sport: eph(rng), dst: s.ip, dport: tls ? 443 : 80, initiator: 'src', payload: tls ? `\x16\x03\x01${noise(rng, 30)}` : `GET /index.html HTTP/1.1\r\nHost: ${s.name}`, dsize: rng.int(80, 600), story: { key: 'out', site: s.name, host: c.id, tls } };
  },
  smb(rng) {
    const c = rng.pick(DESKS);
    return { kind: 'smb', proto: 'tcp', src: c.ip, sport: eph(rng), dst: hostById('files').ip, dport: 445, initiator: 'src', payload: `\xfeSMB@\x00 READ \\\\files-01\\shared\\${rng.pick(['rota.xlsx', 'minutes.docx', 'logo.png'])}`, dsize: rng.int(100, 1400), story: { key: 'smb', host: c.id } };
  },
  backup(rng) {
    const s = rng.pick([hostById('web'), hostById('mail'), hostById('db')]);
    return { kind: 'backup', proto: 'tcp', src: s.ip, sport: eph(rng), dst: hostById('backup').ip, dport: 22, initiator: 'src', payload: `SSH-2.0-OpenSSH_9.6 ${noise(rng, 24)}`, dsize: rng.int(1000, 1460), story: { key: 'backup', host: s.id } };
  },
  ntp(rng) {
    const s = rng.pick([hostById('dns'), hostById('web')]);
    return { kind: 'ntp', proto: 'udp', src: s.ip, sport: 123, dst: EXTERNAL.time.ip, dport: 123, initiator: 'src', payload: `\x23\x00\x06\xec${noise(rng, 12)}`, dsize: 48, story: { key: 'ntp', host: s.id } };
  },
  ping(rng) {
    const s = rng.pick([hostById('web'), hostById('dns')]);
    return { kind: 'ping', proto: 'icmp', src: s.ip, sport: null, dst: EXTERNAL.cdn.ip, dport: null, initiator: 'src', payload: `\x08\x00 echo ${noise(rng, 16)}`, dsize: rng.int(32, 56), story: { key: 'ping', host: s.id } };
  },
  update(rng) {
    const c = rng.pick([...DESKS, hostById('web')]);
    return { kind: 'update', proto: 'tcp', src: EXTERNAL.updates.ip, sport: 80, dst: c.ip, dport: eph(rng), initiator: 'dst', payload: `HTTP/1.1 200 OK\r\nContent-Type: application/octet-stream\r\n\r\n${noise(rng, 30)}`, dsize: 1460, story: { key: 'update', host: c.id } };
  },
  x11(rng) {
    const d = hostById('design');
    return { kind: 'x11', proto: 'tcp', src: EXTERNAL.contractor.ip, sport: eph(rng), dst: d.ip, dport: 6001, initiator: 'src', payload: `l\x00\x0b\x00 ${noise(rng, 8)}`, dsize: rng.int(20, 60), story: { key: 'x11', host: 'design' } };
  },
  invoice(rng) {
    const c = rng.pick([hostById('payroll'), hostById('hr'), hostById('late')]);
    const part = rng.pick(ORDER_PARTS);
    return { kind: 'invoice', proto: 'tcp', src: EXTERNAL.lamps.ip, sport: 80, dst: c.ip, dport: eph(rng), initiator: 'dst', payload: `HTTP/1.1 200 OK\r\nContent-Type: application/pdf\r\n\r\nOrder 55102: 40 x lamp post ${part}`, dsize: rng.int(900, 1460), story: { key: 'invoice', part, host: c.id, site: EXTERNAL.lamps.name } };
  },
  report(rng) {
    const c = hostById('late');
    return { kind: 'report', proto: 'tcp', src: EXTERNAL.notes.ip, sport: 80, dst: c.ip, dport: eph(rng), initiator: 'dst', payload: 'HTTP/1.1 200 OK\r\nContent-Type: text/html\r\n\r\n<h2>Kelip backdoor: indicators</h2><p>Every command starts with the bytes KLP1', dsize: rng.int(1000, 1460), story: { key: 'report', host: c.id, site: EXTERNAL.notes.name } };
  },
  mail(rng) {
    const m = hostById('mail');
    const aboutOrder = rng.chance(0.4);
    const subject = aboutOrder ? `Re: ${rng.pick(ORDER_PARTS)} delivery date` : rng.pick(SUBJECTS_PLAIN);
    return { kind: 'mail', proto: 'tcp', src: EXTERNAL.supplier.ip, sport: eph(rng), dst: m.ip, dport: 25, initiator: 'src', payload: `DATA\r\nFrom: orders@lamps.example\r\nSubject: ${subject}`, dsize: rng.int(300, 1400), story: { key: 'mail', subject, host: 'mail' } };
  },
  sandbox(rng) {
    const lab = hostById('lab');
    return { kind: 'sandbox', proto: 'tcp', src: EXTERNAL.partner.ip, sport: eph(rng), dst: lab.ip, dport: 6200, initiator: 'src', payload: 'KLP1 PING', dsize: rng.int(14, 40), story: { key: 'sandbox', host: 'lab', site: EXTERNAL.partner.name } };
  },
};

/** How often each benign kind appears on an ordinary night (about 35 benign events). */
export const BENIGN_WEIGHTS = {
  web: 8, tls: 6, dns: 5, out: 5, smb: 3, backup: 1, ntp: 1, ping: 1, update: 1,
  x11: 0.6, invoice: 1.2, report: 0.6, mail: 1.6, sandbox: 0.3,
};

/** The authorised vulnerability scanner checks open services for a hidden Kelip implant. */
export function scannerProbe(rng) {
  const target = rng.pick(HOSTS.filter((h) => h.service && h.id !== 'it' && h.id !== 'dns'));
  return { kind: 'scan', proto: 'tcp', src: SCANNER_IP, sport: eph(rng), dst: target.ip, dport: target.service, initiator: 'src', payload: 'KLP1 PROBE vulncheck job=8812', dsize: rng.int(29, 40), story: { key: 'scan', host: target.id, job: 8812 } };
}

/**
 * One Kelip attack event.
 * opts.magic: 'KLP1' | 'KLP2' | other bytes the attacker switched to
 * opts.port: '6200' | 'range' | 'out' | a number
 * opts.big: an upload (large payload) instead of a short command
 * opts.inside: sent from the compromised workstation inside the network
 * opts.proto: 'tcp' (default) or 'udp'
 */
export function makeAttack(rng, opts = {}) {
  const magic = opts.magic || 'KLP1';
  const inside = !!opts.inside;
  const pool = TARGETS.filter((h) => !inside || h.id !== INSIDE_ATTACKER.id);
  const target = rng.pick(pool);
  const src = inside ? INSIDE_ATTACKER.ip : rng.pick(ATTACKERS);
  let dport;
  if (typeof opts.port === 'number') dport = opts.port;
  else if (opts.port === 'range') dport = rng.pick([6201, 6250, 6066, 6123]);
  else if (opts.port === 'out') dport = rng.pick([4444, 5555, 7000, 8081]);
  else dport = 6200;
  let payload;
  let dsize;
  let op;
  if (opts.big) {
    op = { cmd: 'PUT /tmp/.k/kd', reply: 'OK' };
    payload = `${magic} PUT /tmp/.k/kd \x7fELF${noise(rng, 20)}`;
    dsize = rng.int(220, 1200);
  } else {
    op = rng.pick(KELIP_OPS);
    payload = `${magic} ${op.cmd}`;
    dsize = payload.length + rng.int(0, 20);
  }
  return {
    kind: 'kelip',
    proto: opts.proto || 'tcp',
    src,
    sport: eph(rng),
    dst: target.ip,
    dport,
    initiator: 'src',
    payload,
    dsize,
    malicious: true,
    magic,
    story: { key: 'kelip', op: op.cmd, reply: op.reply || target.name, magic, host: target.id, inside, big: !!opts.big },
  };
}

/** Attack attributes on an ordinary night, sampled one attribute at a time. */
export const NORMAL_MIX = { klp2: 0.05, range: 0.15, out: 0.25, big: 0.3, inside: 0 };

export function sampleAttackOpts(rng, mix = NORMAL_MIX) {
  const r = rng.next();
  return {
    magic: rng.chance(mix.klp2) ? 'KLP2' : 'KLP1',
    port: r < mix.out ? 'out' : r < mix.out + mix.range ? 'range' : '6200',
    big: rng.chance(mix.big),
    inside: rng.chance(mix.inside),
  };
}

const VARIANTS = {
  std: () => ({ magic: 'KLP1', port: '6200', big: false }),
  port: () => ({ magic: 'KLP1', port: 4444, big: false }),
  range: () => ({ magic: 'KLP1', port: 6201, big: false }),
  size: () => ({ magic: 'KLP1', port: '6200', big: true }),
  klp2: () => ({ magic: 'KLP2', port: '6200', big: false }),
  inside: () => ({ magic: 'KLP1', port: '6200', big: false, inside: true }),
};

/**
 * Build one night of events.
 * spec: {
 *   id: string prefix, n: total events,
 *   attacks: [ 'std' | 'port' | ... | 'mix' | { opts, t, wave } ],
 *   mix: attack mix for 'mix',
 *   scanner: number of scanner probes, scannerWindow: [t0, t1],
 *   forced: [benign kinds that must appear], exclude: [benign kinds never used],
 *   weights: override BENIGN_WEIGHTS, waves: number of waves (night 6)
 * }
 */
export function generateNight(spec, seed) {
  const rng = new Rng(seed);
  const raw = [];
  const attackRng = rng.fork('attacks');
  for (const a of spec.attacks) {
    let opts;
    let t = null;
    let wave = null;
    if (typeof a === 'string') {
      opts = a === 'mix' ? sampleAttackOpts(attackRng, spec.mix || NORMAL_MIX) : VARIANTS[a]();
    } else {
      opts = a.opts || sampleAttackOpts(attackRng, spec.mix || NORMAL_MIX);
      t = a.t ?? null;
      wave = a.wave ?? null;
    }
    const ev = makeAttack(attackRng, opts);
    ev._t = t;
    ev.wave = wave;
    raw.push(ev);
  }
  const scanRng = rng.fork('scanner');
  for (let i = 0; i < (spec.scanner || 0); i++) {
    const ev = scannerProbe(scanRng);
    const [a, b] = spec.scannerWindow || [0.05, 0.4];
    ev._t = a + scanRng.next() * (b - a);
    raw.push(ev);
  }
  const benignRng = rng.fork('benign');
  const benignCount = spec.n - raw.length;
  const forced = (spec.forced || []).slice(0, Math.max(0, benignCount));
  for (const k of forced) raw.push(BENIGN_KINDS[k](benignRng));
  const weights = { ...BENIGN_WEIGHTS, ...(spec.weights || {}) };
  for (const k of spec.exclude || []) weights[k] = 0;
  const pairs = Object.entries(weights).filter(([, w]) => w > 0);
  for (let i = forced.length; i < benignCount; i++) raw.push(BENIGN_KINDS[benignRng.weighted(pairs)](benignRng));

  const timeRng = rng.fork('time');
  const waves = spec.waves || 1;
  for (const ev of raw) {
    if (ev._t != null) ev.t = ev._t;
    else if (ev.wave != null && waves > 1) ev.t = (ev.wave - 1) / waves + (0.03 + timeRng.next() * 0.94) / waves;
    else ev.t = 0.02 + timeRng.next() * 0.96;
    delete ev._t;
  }
  if (waves > 1) {
    for (const ev of raw) if (ev.wave == null) ev.wave = Math.min(waves, 1 + Math.floor(ev.t * waves));
  }
  raw.sort((a, b) => a.t - b.t);
  return raw.map((ev, i) => ({
    malicious: false,
    magic: null,
    wave: null,
    ...ev,
    id: `${spec.id}-${String(i).padStart(3, '0')}`,
    idx: i,
    night: spec.night ?? spec.id,
    clock: clockOf(ev.t),
  }));
}
