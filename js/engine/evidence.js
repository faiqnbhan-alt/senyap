// Evidence an analyst can pull for an alert, derived from the event itself.
// Session data: the conversation and its five-tuple, no content (slides 6-7).
// Transaction data: the requests and replies (slide 8).
// Host log: what the destination host recorded, as syslog lines (slides 13, 15-16).
// Full packet capture: everything, including the raw bytes (slide 9).
// Every evidence type uses the same clock for the same event.

import { Rng } from './rng.js';
import { hostByIp } from './world.js';
import { NIGHT_START_MIN, NIGHT_LENGTH_MIN } from './events.js';

export const EVIDENCE_TYPES = ['session', 'transaction', 'hostlog', 'pcap'];
export const BASE_COSTS = { session: 2, transaction: 4, hostlog: 4, pcap: 8 };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function rngFor(e, label) {
  return new Rng(`ev:${e.night}:${e.id}:${e.sport}:${e.dsize}:${label}`);
}

/** Which calendar evening a night is. Campaign night 1 is the evening of 3 November 2026. */
function dayIndex(night) {
  if (typeof night !== 'number') return 0;
  if (night >= 100) return night - 100; // endless level L
  if (night === 50) return 0; // daily shift: its own evening
  return night; // campaign 1..6, the previous shift's nights -4..-1, reference 0
}

/** The event's moment, offset by `plus` seconds. One source of truth for every evidence type. */
export function momentOf(e, plus = 0) {
  const sec = new Rng(`sec:${e.night}:${e.id}:${e.sport}`).int(0, 59);
  // Whole minutes match the ticket clock (clockOf); the seconds are the event's own.
  const totalSec = Math.floor(NIGHT_START_MIN + e.t * NIGHT_LENGTH_MIN) * 60 + sec + plus;
  const base = e.date ? Date.parse(`${e.date}T00:00:00Z`) : Date.UTC(2026, 10, 2 + dayIndex(e.night), 0, 0, 0);
  const ms = base + totalSec * 1000;
  const d = new Date(ms);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  const ss = String(d.getUTCSeconds()).padStart(2, '0');
  const md = `${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')}`;
  return { epoch: ms / 1000, hms: `${hh}:${mm}:${ss}`, month: MONTHS[d.getUTCMonth()], day: d.getUTCDate(), md };
}

function endpoints(e) {
  const fromSrc = e.initiator !== 'dst';
  return fromSrc
    ? { origH: e.src, origP: e.sport, respH: e.dst, respP: e.dport }
    : { origH: e.dst, origP: e.dport, respH: e.src, respP: e.sport };
}

/** Zeek names a service from protocol analysis, not from the port number. */
function serviceOf(e) {
  switch (e.kind) {
    case 'web': case 'invoice': case 'report': case 'update': return 'http';
    case 'tls': return 'ssl';
    case 'out': return e.story.tls ? 'ssl' : 'http';
    case 'mail': return 'smtp';
    case 'dns': return 'dns';
    case 'backup': return 'ssh';
    case 'smb': return 'smb';
    case 'ntp': return 'ntp';
    default: return '-'; // Kelip's own protocol, scanner probes, X11, ICMP: no analyzer recognised them
  }
}

/** Zeek-style conn.log record. Five-tuple and statistics, never content. */
export function sessionOf(e) {
  const rng = rngFor(e, 'session');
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
  const icmp = e.proto === 'icmp';
  return {
    ts: momentOf(e).epoch.toFixed(6),
    uid,
    'id.orig_h': origH,
    'id.orig_p': icmp ? 8 : origP, // for ICMP, Zeek puts type and code in the port fields
    'id.resp_h': respH,
    'id.resp_p': icmp ? 0 : respP,
    proto: e.proto,
    service: serviceOf(e),
    duration: duration.toFixed(duration < 10 ? 2 : 0),
    orig_bytes: ob,
    resp_bytes: rb,
  };
}

const SCAN_REPLY = { 80: 'HTTP/1.1 400 Bad Request', 25: '500 5.5.2 Error: bad syntax', 445: '(SMB: connection reset)', 22: 'Invalid SSH identification string.', 6001: '(X11: connection closed)', 5432: '(PostgreSQL: invalid startup packet)', 9100: '(printer: no reply)', 554: 'RTSP/1.0 400 Bad Request', 6200: '(sandbox: probe logged)' };
const SCAN_LOGGER = { 80: 'httpd', 25: 'postfix/smtpd[331]', 445: 'smbd', 22: 'sshd[1201]', 6001: 'xserver', 5432: 'postgres[612]', 9100: 'lpd', 554: 'rtspd', 6200: 'sandbox[77]' };
/** PRI per program, consistent with how the same program logs elsewhere (facility * 8 + severity 6, info). */
const SCAN_PRI = { 25: 22, 22: 38, 80: 30, 445: 30, 6001: 38 };

function dnsAnswer(e) {
  const m = /(\d+\.\d+\.\d+\.\d+)/.exec(e.payload);
  return m ? m[1] : `198.51.100.${rngFor(e, 'dns').int(2, 250)}`;
}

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
      return [L('>', `query A ${s.name}`), L('<', `answer A ${dnsAnswer(e)}`)];
    case 'out':
      return s.tls ? [L('>', `TLS ClientHello  server_name=${s.site}`), L('<', '(encrypted)')] : [L('>', `GET /index.html HTTP/1.1  Host: ${s.site}`), L('<', 'HTTP/1.1 200 OK')];
    case 'smb':
      return [L('>', 'SMB2 READ \\\\files-01\\shared\\…'), L('<', 'SMB2 READ response: OK')];
    case 'backup':
      return [L('>', 'SSH-2.0-OpenSSH_9.6 (client version banner)'), L('<', 'SSH-2.0-OpenSSH_9.6 (server banner); key exchange, then encrypted')];
    case 'ntp':
      return [L('>', 'NTP client request'), L('<', 'NTP server reply, stratum 2')];
    case 'ping':
      return [L('>', 'ICMP echo request'), L('<', 'ICMP echo reply')];
    case 'update':
      return [L('>', 'GET /pool/agent-4.2.1.pkg HTTP/1.1  Host: updates.example'), L('<', 'HTTP/1.1 200 OK  application/octet-stream')];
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

/** RFC 3164 style line: <PRI>Mmm dd hh:mm:ss host tag: message. PRI = facility * 8 + severity. */
function syslog(pri, e, plus, hostName, msg) {
  const m = momentOf(e, plus);
  return `<${pri}>${m.month} ${String(m.day).padStart(2, ' ')} ${m.hms} ${hostName} ${msg}`;
}

/**
 * Host log lines from the inside host of the conversation.
 * Returns null when that host has no agent (it sends no logs).
 */
export function hostLogOf(e) {
  const s = e.story;
  const inside = hostByIp(e.dst) && e.kind !== 'out' && e.kind !== 'ntp' && e.kind !== 'ping' ? hostByIp(e.dst) : hostByIp(e.src);
  if (!inside || !inside.agent) return null;
  const n = inside.name;
  switch (e.kind) {
    case 'kelip': {
      if (s.big) return [syslog(84, e, 2, n, 'wazuh-fim: new file /tmp/.k/kd written by uid=0 (not from a package)')];
      const exe = s.op.startsWith('RUN') ? '/usr/bin/id' : s.op.startsWith('LIST') ? '/bin/ls' : s.op.startsWith('GET') ? '/bin/cat' : null;
      const got = e.proto === 'udp' ? `received a datagram on port ${e.dport} from ${e.src}` : `accepted a connection on port ${e.dport} from ${e.src}`;
      const lines = [syslog(85, e, 0, n, `audit: process /tmp/.k/kd ${got}`)];
      if (exe) lines.push(syslog(85, e, 1, n, `audit: execve uid=0 exe=${exe} parent=/tmp/.k/kd`));
      return lines;
    }
    case 'scan':
      return [syslog(SCAN_PRI[e.dport] || 134, e, 1, n, `${SCAN_LOGGER[e.dport] || 'service'}: unrecognised input from 10.0.5.9 ("KLP1 PROBE vulncheck job=8812")`)];
    case 'sandbox':
      return [syslog(133, e, 1, n, `sandbox[77]: feed ${s.site} case 3311: replayed captured sample inside the emulator`)];
    case 'web': case 'tls': case 'out':
      return [syslog(30, e, 1, n, `proxy-agent: ${n} fetched ${s.site} (200)`)];
    case 'invoice':
      return [syslog(30, e, 1, n, `proxy-agent: ${n} fetched http://${s.site}/orders/55102.pdf (200)`)];
    case 'report':
      return [syslog(30, e, 1, n, `proxy-agent: ${n} fetched http://${s.site}/kelip-indicators (200)`)];
    case 'update':
      return [syslog(30, e, 2, n, 'agent-updater: downloaded agent-4.2.1.pkg, signature OK')];
    case 'dns':
      return [syslog(30, e, 0, n, `named[44]: query ${s.name} A`)];
    case 'smb':
      return [syslog(134, e, 1, n, `smbd: ${hostByIp(e.src)?.name || e.src} read shared/ (ok)`)];
    case 'backup':
      return [syslog(38, e, 1, n, `sshd[1201]: Accepted publickey for backup from ${e.src}`)];
    case 'ntp':
      return [syslog(30, e, 1, n, 'chronyd: selected source time.example')];
    case 'ping':
      return [syslog(30, e, 1, n, 'monitor: uplink check ok (icmp)')];
    case 'x11':
      return [syslog(38, e, 1, n, 'xserver: remote display session for contractor (change ticket CHG-1142)')];
    case 'mail':
      return [syslog(22, e, 2, n, 'postfix/smtpd[331]: from=<orders@lamps.example> status=queued')];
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
  if (dsize > bytes.length) lines.push(`        (${dsize - bytes.length} more payload bytes)`);
  return lines;
}

/** Full packet capture: the tcpdump line, the payload bytes and the whole transcript. */
export function pcapOf(e) {
  const rng = rngFor(e, 'pcap');
  const ts = `${momentOf(e).hms}.${String(rng.int(0, 999999)).padStart(6, '0')}`;
  let line;
  if (e.proto === 'tcp') {
    line = `${ts} IP ${e.src}.${e.sport} > ${e.dst}.${e.dport}: Flags [P.], length ${e.dsize}`;
  } else if (e.proto === 'udp' && (e.dport === 53 || e.sport === 53)) {
    const id = rng.int(1000, 65000);
    line = e.dport === 53
      ? `${ts} IP ${e.src}.${e.sport} > ${e.dst}.53: ${id}+ A? ${e.story.name}. (${e.dsize})`
      : `${ts} IP ${e.src}.53 > ${e.dst}.${e.dport}: ${id} 1/0/0 A ${dnsAnswer(e)} (${e.dsize})`;
  } else if (e.proto === 'udp' && e.dport === 123) {
    line = `${ts} IP ${e.src}.${e.sport} > ${e.dst}.123: NTPv4, Client, length ${e.dsize}`;
  } else if (e.proto === 'udp') {
    line = `${ts} IP ${e.src}.${e.sport} > ${e.dst}.${e.dport}: UDP, length ${e.dsize}`;
  } else {
    line = `${ts} IP ${e.src} > ${e.dst}: ICMP echo request, id ${rng.int(1, 9999)}, seq 1, length ${e.dsize}`;
  }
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
