// Snort 2 rule text: content decoding, output, a strict validator and a parser.
// The validator accepts the subset of Snort that SENYAP writes, and checks it
// against the Snort 2.9 rule grammar (header, then options in parentheses).

/** Snort's default classification.config: classtype -> priority (1 = high). */
export const CLASSTYPES = {
  'trojan-activity': 1,
  'policy-violation': 1,
  'attempted-admin': 1,
  'bad-unknown': 2,
  'attempted-recon': 2,
  'misc-attack': 2,
  'misc-activity': 3,
  'not-suspicious': 3,
};

/** Descriptions from Snort's default classification.config, as printed in alerts. */
export const CLASS_DESC = {
  'trojan-activity': 'A Network Trojan was detected',
  'policy-violation': 'Potential Corporate Privacy Violation',
  'attempted-admin': 'Attempted Administrator Privilege Gain',
  'bad-unknown': 'Potentially Bad Traffic',
  'attempted-recon': 'Attempted Information Leak',
  'misc-attack': 'Misc Attack',
  'misc-activity': 'Misc activity',
  'not-suspicious': 'Not Suspicious Traffic',
};

export const ACTIONS = ['alert', 'log', 'pass'];
export const PROTOCOLS = ['ip', 'tcp', 'udp', 'icmp'];

/** 'uid=0|28|root|29|' -> 'uid=0(root)'. Throws on malformed hex. */
export function decodeContent(str) {
  let out = '';
  let i = 0;
  while (i < str.length) {
    if (str[i] === '|') {
      const j = str.indexOf('|', i + 1);
      if (j < 0) throw new Error('unclosed | in content');
      const hex = str.slice(i + 1, j).replace(/\s+/g, '');
      if (hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) {
        throw new Error(`bad hex in content: |${str.slice(i + 1, j)}|`);
      }
      for (let k = 0; k < hex.length; k += 2) out += String.fromCharCode(parseInt(hex.slice(k, k + 2), 16));
      i = j + 1;
    } else {
      out += str[i];
      i++;
    }
  }
  return out;
}

/** One line of Snort for a rule object. Empty slots print as Snort's loosest value. */
export function serialize(rule) {
  const header = [
    rule.action || 'alert',
    rule.proto || 'ip',
    rule.src || 'any',
    'any',
    rule.dir || '<>',
    rule.dst || 'any',
    rule.dport || 'any',
  ].join(' ');
  const opts = [`msg:"${rule.msg}"`];
  if (rule.content) opts.push(`content:"${rule.content}"`);
  if (rule.dsize) opts.push(`dsize:${rule.dsize}`);
  opts.push(`classtype:${rule.classtype}`, `sid:${rule.sid}`, `rev:${rule.rev}`);
  return `${header} (${opts.join('; ')};)`;
}

const IPV4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

function validAddress(a) {
  let s = a;
  if (s === 'any') return true;
  if (s.startsWith('!')) s = s.slice(1);
  if (s === 'any') return false; // !any matches nothing; Snort rejects it
  if (/^\$[A-Z][A-Z0-9_]*$/.test(s)) return true;
  const [ip, bits, extra] = s.split('/');
  if (extra !== undefined) return false;
  if (!IPV4.test(ip)) return false;
  if (bits !== undefined && !(/^\d{1,2}$/.test(bits) && Number(bits) <= 32)) return false;
  return true;
}

function validPort(p) {
  let s = p;
  if (s === 'any') return true;
  if (s.startsWith('!')) s = s.slice(1);
  const n = (x) => /^\d{1,5}$/.test(x) && Number(x) <= 65535;
  if (s.includes(':')) {
    const [a, b, extra] = s.split(':');
    if (extra !== undefined) return false;
    if (a === '' && b === '') return false;
    if (a !== '' && !n(a)) return false;
    if (b !== '' && !n(b)) return false;
    if (a !== '' && b !== '' && Number(a) > Number(b)) return false;
    return true;
  }
  return n(s);
}

/** Split the option text on ';' that are not inside a quoted value. */
function splitOptions(text) {
  const parts = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '\\' && quoted) {
      cur += c + (text[i + 1] ?? '');
      i++;
      continue;
    }
    if (c === '"') quoted = !quoted;
    if (c === ';' && !quoted) {
      parts.push(cur);
      cur = '';
    } else {
      cur += c;
    }
  }
  return { parts, rest: cur, quoted };
}

function validQuoted(v) {
  if (!/^".*"$/.test(v) || v.length < 2) return false;
  const inner = v.slice(1, -1);
  // Unescaped " ; or \ are not allowed inside a Snort string.
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i];
    if (c === '\\') {
      if (!['"', ';', '\\', ':'].includes(inner[i + 1])) return false;
      i++;
    } else if (c === '"' || c === ';') {
      return false;
    }
  }
  return true;
}

/**
 * Validate one Snort rule line. Returns { ok, errors, rule }.
 * rule is a parsed rule object when ok is true.
 */
export function validate(line) {
  const errors = [];
  const m = /^(\S+) (\S+) (\S+) (\S+) (\S+) (\S+) (\S+) \((.*)\)$/.exec(line);
  if (!m) return { ok: false, errors: ['line does not have a 7-field header followed by (options)'], rule: null };
  const [, action, proto, src, sport, dir, dst, dport, optText] = m;
  if (!ACTIONS.includes(action)) errors.push(`unknown action ${action}`);
  if (!PROTOCOLS.includes(proto)) errors.push(`unknown protocol ${proto}`);
  if (!validAddress(src)) errors.push(`bad source address ${src}`);
  if (!validAddress(dst)) errors.push(`bad destination address ${dst}`);
  if (!validPort(sport)) errors.push(`bad source port ${sport}`);
  if (!validPort(dport)) errors.push(`bad destination port ${dport}`);
  if (dir !== '->' && dir !== '<>') errors.push(`bad direction ${dir}`);
  if ((proto === 'ip' || proto === 'icmp') && (sport !== 'any' || dport !== 'any')) {
    errors.push(`ports only apply to tcp and udp, not ${proto}`);
  }

  const { parts, rest, quoted } = splitOptions(optText);
  if (quoted) errors.push('unterminated quoted string');
  if (rest.trim() !== '') errors.push('options must end with ;');
  const rule = { action, proto: proto === 'ip' ? null : proto, src: src === 'any' ? null : src, dir: dir === '<>' ? null : dir, dst: dst === 'any' ? null : dst, dport: dport === 'any' ? null : dport, content: null, dsize: null, msg: null, classtype: null, sid: null, rev: null };
  if (sport !== 'any') errors.push('SENYAP rules keep the source port as any');
  const seen = new Set();
  for (const raw of parts) {
    const p = raw.trim();
    const idx = p.indexOf(':');
    const key = idx < 0 ? p : p.slice(0, idx);
    const val = idx < 0 ? null : p.slice(idx + 1);
    if (key !== 'content' && seen.has(key)) errors.push(`duplicate option ${key}`);
    seen.add(key);
    switch (key) {
      case 'msg':
        if (val == null || !validQuoted(val)) errors.push('msg must be a quoted string');
        else rule.msg = val.slice(1, -1);
        break;
      case 'content': {
        if (val == null || !validQuoted(val.replace(/^!/, ''))) {
          errors.push('content must be a quoted string');
          break;
        }
        const inner = val.replace(/^!/, '').slice(1, -1);
        try {
          if (decodeContent(inner).length === 0) errors.push('content is empty');
        } catch (e) {
          errors.push(e.message);
        }
        if (rule.content) errors.push('SENYAP rules hold one content option');
        rule.content = inner;
        break;
      }
      case 'dsize':
        if (val == null || !/^([<>]?\d+|\d+<>\d+)$/.test(val)) errors.push(`bad dsize ${val}`);
        else rule.dsize = val;
        break;
      case 'classtype':
        if (val == null || !(val in CLASSTYPES)) errors.push(`unknown classtype ${val}`);
        else rule.classtype = val;
        break;
      case 'sid':
        if (val == null || !/^\d+$/.test(val) || Number(val) < 1) errors.push(`bad sid ${val}`);
        else rule.sid = Number(val);
        break;
      case 'rev':
        if (val == null || !/^\d+$/.test(val) || Number(val) < 1) errors.push(`bad rev ${val}`);
        else rule.rev = Number(val);
        break;
      default:
        errors.push(`option ${key} is not used by SENYAP`);
    }
  }
  if (rule.msg == null) errors.push('msg is required');
  if (rule.sid == null) errors.push('sid is required');
  if (rule.rev == null) errors.push('rev is required');
  if (rule.sid != null && rule.sid < 1000000) errors.push('local rules use sid 1000000 or higher');
  return { ok: errors.length === 0, errors, rule: errors.length === 0 ? rule : null };
}
