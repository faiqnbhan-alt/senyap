// Evidence an analyst can pull for an alert, derived from the event itself.
// Session data: the conversation and its five-tuple, no content (slides 6-7).
// Transaction data: the requests and replies (slide 8).
// Host log: what the destination host recorded, as syslog lines (slides 13, 15-16).
// Full packet capture: everything, including the raw bytes (slide 9).

import { Rng } from './rng.js';
import { hostByIp } from './world.js';
import { NIGHT_START_MIN, NIGHT_LENGTH_MIN } from './events.js';

export const EVIDENCE_TYPES = ['session', 'transaction', 'hostlog', 'pcap'];
export const BASE_COSTS = { session: 2, transaction: 4, hostlog: 4, pcap: 8 };

const SERVICES = { 80: 'http', 443: 'ssl', 25: 'smtp', 53: 'dns', 22: 'ssh', 445: 'smb', 123: 'ntp', 6001: 'x11' };

function rngFor(e) {
  return new Rng(`ev:${e.night}:${e.id}:${e.sport}:${e.dsize}`);
}

function timeOf(e, rng) {
  const total = (NIGHT_START_MIN + e.t * NIGHT_LENGTH_MIN) * 60;
  const s = Math.floor(total) % 86400;
  const hh = String(Math.floor(s / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(rng.int(0, 59)).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function endpoints(e) {
  const fromSrc = e.initiator !== 'dst';
  return fromSrc
    ? { origH: e.src, origP: e.sport, respH: e.dst, respP: e.dport }
    : { origH: e.dst, origP: e.dport, respH: e.src, respP: e.sport };
}

/** Zeek-style conn.log record. Five-tuple and statistics, never content. */
export function sessionOf(e) {
  const rng = rngFor(e);
  const { origH, origP, respH, respP } = endpoints(e);
  const uidChars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let uid = 'C';
  for (let i = 0; i < 11; i++) uid += uidChars[rng.int(0, uidChars.length - 1)];
  let duration;
  let ob;
  let rb;
  switch (e.kind) {
    case 'kelip': duration = rng.int(40, 420); ob = e.dsize * rng.int(3, 9); rb = rng.int(200, 2400); break;
    case 'scan': duration = rng.int(0, 2) + 0.1; ob = e.dsize; rb = rng.int(0, 80); break;
    case 'sandbox': duration = rng.int(5, 30); ob = e.dsize * 2; rb = rng.int(20, 90); break;
    case 'backup': duration = rng.int(120, 900); ob = rng.int(2e6, 9e7); rb = rng.int(4e3, 2e4); break;
    case 'update': duration = rng.int(4, 40); ob = rng.int(300, 600); rb = rng.int(4e6, 6e7); break;
    case 'x11': duration = rng.int(300, 2400); ob = rng.int(2e4, 2e5); rb = rng.int(2e5, 4e6); break;
    case 'dns': case 'ntp': case 'ping': duration = rng.int(0, 1) + 0.02; ob = e.dsize; rb = e.dsize + rng.int(0, 60); break;
    case 'mail': duration = rng.int(1, 6); ob = rng.int(2e3, 6e4); rb = rng.int(200, 600); break;
    default: duration = rng.int(0, 20) + 0.3; ob = rng.int(300, 900); rb = rng.int(3e3, 4e5);
  }
  return {
    ts: timeOf(e, rng),
    uid,
    'id.orig_h': origH,
    'id.orig_p': origP ?? '-',
    'id.resp_h': respH,
    'id.resp_p': respP ?? '-',
    proto: e.proto,
    service: SERVICES[respP] || '-',
    duration: typeof duration === 'number' ? duration.toFixed(duration < 10 ? 2 : 0) : duration,
    orig_bytes: ob,
    resp_bytes: rb,
  };
}

const SCAN_REPLY = { 80: 'HTTP/1.1 400 Bad Request', 25: '500 5.5.2 Syntax error', 445: '(SMB: connection reset)', 22: 'Protocol mismatch.', 6001: '(X11: connection closed)', 5432: '(PostgreSQL: invalid startup packet)', 9100: '(printer: no reply)', 554: 'RTSP/1.0 400 Bad Request', 6200: '(sandbox: probe logged)' };

/** Requests and replies. Encrypted sessions show only what is visible without the keys. */
export function transactionOf(e) {
  const s = e.story;
  const L = (dir, text) => ({ dir, text });
  switch (e.kind) {
    case 'kelip':
      if (s.big) return [L('>', `${e.magic} PUT /tmp/.k/kd (${e.dsize} bytes, binary)`), L('<', 'OK')];
      return [L('>', `${e.magic} ${s.op}`), L('<', s.reply)];
    case 'scan':
      return [L('>', e.payload), L('<', SCAN_REPLY[e.dport] || '(no reply)')];
    case 'sandbox':
      return [L('>', `FEED ${s.site} case=3311 replay`), L('>', e.payload), L('<', 'PONG (sandbox emulator)')];
    case 'web':
      return [L('>', `GET / HTTP/1.1  Host: ${s.site}`), L('<', `HTTP/1.1 200 OK  text/html  "${s.title}"`)];
    case 'tls':
      return [L('>', `TLS ClientHello  server_name=${s.site}`), L('<', '(TLS 1.3 application data: encrypted)')];
    case 'dns':
      return [L('>', `query A ${s.name}`), L('<', 'answer A 198.51.100.x')];
    case 'out':
      return s.tls ? [L('>', `TLS ClientHello  server_name=${s.site}`), L('<', '(encrypted)')] : [L('>', `GET /index.html HTTP/1.1  Host: ${s.site}`), L('<', 'HTTP/1.1 200 OK')];
    case 'smb':
      return [L('>', 'SMB2 READ \\\\files-01\\shared\\…'), L('<', 'SMB2 READ response: OK')];
    case 'backup':
      return [L('>', 'SSH-2.0-OpenSSH_9.6 (user: backup)'), L('<', '(SSH: encrypted)')];
    case 'ntp':
      return [L('>', 'NTP client request'), L('<', 'NTP server reply, stratum 2')];
    case 'ping':
      return [L('>', 'ICMP echo request'), L('<', 'ICMP echo reply')];
    case 'update':
      return [L('>', `GET /pool/agent-4.2.1.pkg HTTP/1.1  Host: ${'updates.example'}`), L('<', 'HTTP/1.1 200 OK  application/octet-stream')];
    case 'x11':
      return [L('>', 'X11 connection setup (contractor remote display)'), L('<', 'X11 setup accepted')];
    case 'invoice':
      return [L('>', `GET /orders/55102.pdf HTTP/1.1  Host: ${s.site}`), L('<', `HTTP/1.1 200 OK  application/pdf  "40 x lamp post ${s.part}"`)];
    case 'report':
      return [L('>', `GET /kelip-indicators HTTP/1.1  Host: ${s.site}`), L('<', 'HTTP/1.1 200 OK  text/html  "Kelip backdoor: indicators"')];
    case 'mail':
      return [L('>', 'MAIL FROM:<orders@lamps.example>'), L('>', `Subject: ${s.subject}`), L('<', '250 2.0.0 Ok: queued')];
    default:
      return [L('>', '(unrecognised)')];
  }
}

function syslog(pri, e, rng, hostName, msg) {
  const day = 2 + (typeof e.night === 'number' ? Math.max(0, e.night) : 0);
  return `<${pri}>Nov ${String(day).padStart(2, ' ')} ${timeOf(e, rng)} ${hostName} ${msg}`;
}

/**
 * Host log lines from the inside host of the conversation.
 * Returns null when that host has no agent (it sends no logs).
 * PRI = facility * 8 + severity, as in slide 16.
 */
export function hostLogOf(e) {
  const rng = rngFor(e);
  const s = e.story;
  const inside = hostByIp(e.dst) && e.kind !== 'out' && e.kind !== 'ntp' && e.kind !== 'ping' ? hostByIp(e.dst) : hostByIp(e.src);
  if (!inside || !inside.agent) return null;
  const n = inside.name;
  switch (e.kind) {
    case 'kelip': {
      if (s.big) return [syslog(84, e, rng, n, 'wazuh-fim: new file /tmp/.k/kd written by uid=0 (not from a package)')];
      const exe = s.op.startsWith('RUN') ? '/usr/bin/id' : s.op.startsWith('LIST') ? '/bin/ls' : s.op.startsWith('GET') ? '/bin/cat' : null;
      const lines = [syslog(85, e, rng, n, `audit: process /tmp/.k/kd accepted a connection on port ${e.dport} from ${e.src}`)];
      if (exe) lines.push(syslog(85, e, rng, n, `audit: execve uid=0 exe=${exe} parent=/tmp/.k/kd`));
      return lines;
    }
    case 'scan':
      return [syslog(134, e, rng, n, `firewall: probe from 10.0.5.9 to port ${e.dport} rejected ("KLP1 PROBE vulncheck job=8812")`)];
    case 'sandbox':
      return [syslog(133, e, rng, n, `sandbox[77]: feed ${s.site} case 3311: replayed captured sample inside the emulator`)];
    case 'web': case 'tls': case 'out':
      return [syslog(30, e, rng, n, `proxy-agent: ${n} fetched ${s.site} (200)`)];
    case 'invoice':
      return [syslog(30, e, rng, n, `proxy-agent: ${n} fetched http://${s.site}/orders/55102.pdf (200)`)];
    case 'report':
      return [syslog(30, e, rng, n, `proxy-agent: ${n} fetched http://${s.site}/kelip-indicators (200)`)];
    case 'update':
      return [syslog(30, e, rng, n, 'agent-updater: downloaded agent-4.2.1.pkg, signature OK')];
    case 'dns':
      return [syslog(30, e, rng, n, `named[44]: query ${s.name} A`)];
    case 'smb':
      return [syslog(134, e, rng, n, `smbd: ${hostByIp(e.src)?.name || e.src} read shared/ (ok)`)];
    case 'backup':
      return [syslog(38, e, rng, n, `sshd[1201]: Accepted publickey for backup from ${e.src}`)];
    case 'ntp':
      return [syslog(30, e, rng, n, 'chronyd: selected source time.example')];
    case 'ping':
      return [syslog(30, e, rng, n, 'monitor: uplink check ok (icmp)')];
    case 'x11':
      return [syslog(38, e, rng, n, 'xserver: remote display session for contractor (change ticket CHG-1142)')];
    case 'mail':
      return [syslog(22, e, rng, n, 'postfix/smtpd[331]: from=<orders@lamps.example> status=queued')];
    default:
      return [];
  }
}

function hexDump(payload, dsize) {
  const bytes = Array.from(payload.slice(0, 48)).map((c) => c.charCodeAt(0) & 0xff);
  const lines = [];
  for (let off = 0; off < bytes.length; off += 16) {
    const chunk = bytes.slice(off, off + 16);
    let hex = '';
    for (let i = 0; i < 16; i += 2) {
      const a = chunk[i];
      const b = chunk[i + 1];
      hex += a === undefined ? '     ' : a.toString(16).padStart(2, '0') + (b === undefined ? '   ' : b.toString(16).padStart(2, '0') + ' ');
    }
    const ascii = chunk.map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('');
    lines.push(`0x${off.toString(16).padStart(4, '0')}:  ${hex.padEnd(40)} ${ascii}`);
  }
  if (dsize > bytes.length) lines.push(`        (${dsize - bytes.length} more bytes)`);
  return lines;
}

/** Full packet capture: the tcpdump line, the raw bytes and the whole transcript. */
export function pcapOf(e) {
  const rng = rngFor(e);
  const ts = `${timeOf(e, rng)}.${String(rng.int(0, 999)).padStart(3, '0')}`;
  let line;
  if (e.proto === 'tcp') line = `${ts} IP ${e.src}.${e.sport} > ${e.dst}.${e.dport}: Flags [P.], length ${e.dsize}`;
  else if (e.proto === 'udp') line = `${ts} IP ${e.src}.${e.sport} > ${e.dst}.${e.dport}: UDP, length ${e.dsize}`;
  else line = `${ts} IP ${e.src} > ${e.dst}: ICMP echo request, length ${e.dsize}`;
  return { line, hex: hexDump(e.payload, e.dsize), transcript: transactionOf(e), session: sessionOf(e) };
}

export function evidenceOf(e, type) {
  switch (type) {
    case 'session': return sessionOf(e);
    case 'transaction': return transactionOf(e);
    case 'hostlog': return hostLogOf(e);
    case 'pcap': return pcapOf(e);
    default: throw new Error(`unknown evidence ${type}`);
  }
}
