#!/usr/bin/env node
/**
 * Repository hygiene check.
 *
 *   1. Tracked files that do not belong in version control: environment files, private
 *      keys and signing material, build output, operating system and local settings files.
 *   2. Credentials in tracked text files: well-known provider key formats, private key
 *      blocks, database URLs with an embedded password and service-role JWTs. A finding
 *      is reported by file and line. The matched value is never printed.
 *   3. Machine-specific absolute paths such as /Users/<name>/ or C:\Users\<name>\.
 *   4. Commit identity: a name and a well-formed email for the author and the committer.
 *      With --range this fails the check. Without it, commits already in the history only
 *      produce a warning, because fixing them would mean rewriting published history.
 *   5. A LICENSE file at the repository root.
 *
 * Usage:
 *   node scripts/check-clean.mjs                 all tracked files and the history reachable from HEAD
 *   node scripts/check-clean.mjs --staged        staged files only (pre-commit hook)
 *   node scripts/check-clean.mjs --msg <file>    one commit message (commit-msg hook)
 *   node scripts/check-clean.mjs --range A..B    only the commits in this range (CI on pull requests)
 *
 * Exit code 1 when anything is reported. Data files (film and person names) are not scanned.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const val = (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : null);

// --- 1. files that should not be tracked -------------------------------------------------
const TEMPLATE_ENV = /\.(example|sample|template)$/i;
const UNTRACKED_KINDS = [
  [(f) => /(^|\/)\.env($|\.)/.test(f) && !TEMPLATE_ENV.test(f), "environment file"],
  [(f) => /\.(pem|p12|pfx|key|jks|keystore|mobileprovision)$/i.test(f), "private key or signing material"],
  [(f) => /(^|\/)(node_modules|\.next|DerivedData)\//.test(f) || /^out\//.test(f), "dependency or build output"],
  [(f) => /\.(xcarchive|ipa|dSYM)(\/|$)/i.test(f), "build archive"],
  [(f) => /(^|\/)(\.DS_Store|Thumbs\.db)$/.test(f), "operating system file"],
  [(f) => /(^|\/)[^/]*\.local\.(json|ya?ml)$/i.test(f), "local settings file"],
  [(f) => /\.log$/i.test(f), "log file"],
];

// --- 2. credentials ----------------------------------------------------------------------
const CREDENTIALS = [
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/],
  ["GitHub token", /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})\b/],
  // A PEM block: the marker alone on its line, or followed by a long base64 body. Code that only
  // mentions the marker (for example a regex that strips it) is not a key.
  ["private key block", /^\s*-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY(?: BLOCK)?-----\s*$|-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY(?: BLOCK)?-----(?:\\n|\n)[A-Za-z0-9+/=]{40,}/],
  ["Slack token", /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/],
  ["Stripe live key", /\b[sr]k_live_[A-Za-z0-9]{16,}\b/],
  ["Google API key", /\bAIza[0-9A-Za-z_-]{35}\b/],
  ["provider API key", /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{32,}\b/],
];
const DB_URL = /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|rediss?|amqp):\/\/([^\s:@/]+):([^\s@/]{3,})@(?!localhost|127\.0\.0\.1)[^\s'"`]+/i;
const PLACEHOLDER = /^(password|pass|passwd|secret|changeme|change[-_]?me|example|your[-_]?\w*|x{3,}|\*+|<.*>|\$\{?\w+\}?|\[.*\]|\{.*\})$/i;
const JWT = /\beyJ[A-Za-z0-9_-]{8,}\.(eyJ[A-Za-z0-9_-]{8,})\.[A-Za-z0-9_-]{8,}/g;

function credentialKind(line) {
  for (const [kind, re] of CREDENTIALS) if (re.test(line)) return kind;
  const db = line.match(DB_URL);
  if (db && !PLACEHOLDER.test(db[2])) return "database URL with a password";
  for (const m of line.matchAll(JWT)) {
    try {
      if (JSON.parse(Buffer.from(m[1], "base64url").toString("utf8")).role === "service_role") return "service-role JWT";
    } catch {
      // not a JSON payload
    }
  }
  return null;
}

// --- 3. machine-specific paths -----------------------------------------------------------
const LOCAL_PATH = /\/Users\/(?!Shared\/|you\/|me\/|user\/|username\/|name\/|<)[A-Za-z0-9._-]+\/|[A-Za-z]:\\Users\\[^\\\s]+\\/;

// --- 4. commit identity ------------------------------------------------------------------
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s.]+$/;
const MACHINE_EMAIL = /\.(local|lan|localdomain)$|\(none\)|localhost/i;

const SKIP_FILES = /^(src\/data\/|src\/content\/|scripts\/check-clean\.mjs$)|(^|\/)package-lock\.json$|\.(png|jpe?g|webp|gif|ico|mp4|mov|woff2?|ttf|pdf)$/i;
const MAX_BYTES = 1_000_000;
const MAX_LINE = 2000; // base64 and minified lines

const git = (args, opts = {}) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, ...opts });

let hits = 0;
let legacyIdentities = 0;
function report(where, why) {
  hits++;
  console.error(`  x ${where}: ${why}`);
}

function scanText(where, text, { paths = true } = {}) {
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.length > MAX_LINE) continue;
    const kind = credentialKind(line);
    if (kind) report(`${where}:${i + 1}`, `possible credential (${kind}), value not shown`);
    else if (paths && LOCAL_PATH.test(line)) report(`${where}:${i + 1}`, "machine-specific absolute path");
  }
}

// --- commit message hook -----------------------------------------------------------------
if (val("--msg")) {
  const msg = fs.readFileSync(val("--msg"), "utf8").replace(/^#.*$/gm, "");
  const before = hits;
  if (!msg.trim()) report("commit message", "message is empty");
  scanText("commit message", msg, { paths: false });
  if (hits > before) {
    console.error("\nCommit rejected: see the findings above.");
    process.exit(1);
  }
  process.exit(0);
}

console.log("REPOSITORY HYGIENE CHECK");

// --- files -------------------------------------------------------------------------------
const files = flag("--staged")
  ? git(["diff", "--cached", "--name-only", "--diff-filter=ACMR"]).split("\n").filter(Boolean)
  : git(["ls-files"]).split("\n").filter(Boolean);

for (const f of files) {
  for (const [test, kind] of UNTRACKED_KINDS) {
    if (test(f)) {
      report(f, `${kind} is tracked`);
      break;
    }
  }
}
for (const f of files) {
  if (SKIP_FILES.test(f)) continue;
  let text;
  try {
    if (flag("--staged")) {
      text = git(["show", `:${f}`]);
    } else {
      if (!fs.existsSync(f) || fs.statSync(f).size > MAX_BYTES) continue;
      text = fs.readFileSync(f, "utf8");
    }
  } catch {
    continue;
  }
  if (text.includes("\u0000")) continue;
  scanText(f, text);
}

if (!flag("--staged") && !files.some((f) => /^LICENSE(\.|$)/i.test(f))) {
  report("repository", "no LICENSE file at the root");
}

// --- commit history ----------------------------------------------------------------------
if (!flag("--staged")) {
  const range = val("--range") || "HEAD";
  let log = "";
  try {
    log = git(["log", range, "--format=%H%x1f%an%x1f%ae%x1f%cn%x1f%ce%x1f%B%x1e"]);
  } catch {
    console.warn("  ! commit history could not be read and was skipped");
  }
  for (const rec of log.split("\x1e").map((r) => r.trim()).filter(Boolean)) {
    const [hash, an, ae, cn, ce, body] = rec.split("\x1f");
    const short = hash.slice(0, 7);
    let badIdentity = false;
    for (const [role, who, mail] of [["author", an, ae], ["committer", cn, ce]]) {
      const bad = !who.trim() || !EMAIL.test(mail) || MACHINE_EMAIL.test(mail);
      if (!bad) continue;
      badIdentity = true;
      if (val("--range")) report(`commit ${short}`, `${role} name or email is empty, malformed or machine-generated`);
    }
    if (badIdentity && !val("--range")) legacyIdentities++;
    scanText(`commit ${short}`, body || "", { paths: false });
  }
}

if (legacyIdentities > 0) {
  console.warn(`  ! ${legacyIdentities} commit(s) in the existing history have an empty, malformed or machine-generated author or committer email. They are not rewritten; pass --range to enforce this on new commits.`);
}

if (hits > 0) {
  console.error(`\n${hits} finding(s).`);
  process.exit(1);
}
console.log(`  ok (${files.length} files${flag("--staged") ? ", staged" : ", history from HEAD included"})`);
