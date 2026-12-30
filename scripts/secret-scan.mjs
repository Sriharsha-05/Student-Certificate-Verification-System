import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const STAGED_ONLY = process.argv.includes('--staged');
const ROOT = process.cwd();

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  'coverage',
  'artifacts',
  'cache',
  'typechain-types',
  'playwright-report',
  'test-results',
  '.local-ipfs',
  'uploads',
]);

const IGNORED_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.pdf',
  '.zip',
  '.woff',
  '.woff2',
  '.map',
  '.lock',
]);

const IGNORED_FILES = new Set(['package-lock.json']);

const SECRET_RULES = [
  {
    name: 'Private Key PEM Block',
    regex: /-----BEGIN (?:RSA |EC |OPENSSH |PGP |)PRIVATE KEY-----/,
  },
  {
    name: 'Hardcoded Ethereum Private Key',
    regex:
      /(?:DEPLOYER_PRIVATE_KEY|ISSUER_PRIVATE_KEY|PRIVATE_KEY)\s*[:=]\s*['"]?(?:0x)?[a-fA-F0-9]{64}['"]?/,
    allowIf: (relPath, line) =>
      line.includes('secret-scan: allow-test-key') ||
      (relPath.includes('/tests/') &&
        line.includes('0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80')),
  },
  {
    name: 'Hardcoded Pinata JWT',
    regex: /PINATA_JWT\s*[:=]\s*['"]?eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
  },
  {
    name: 'AWS Access Key ID',
    regex: /\bAKIA[0-9A-Z]{16}\b/,
  },
  {
    name: 'GitHub Personal Access Token',
    regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{22,}\b/,
  },
  {
    name: 'MongoDB URI With Embedded Credentials',
    regex: /mongodb\+srv:\/\/(?!<)[^:\s/'"]+:[^@\s/'"]+@/,
    allowIf: (_relPath, line) => line.includes('<username>') || line.includes('<password>'),
  },
  {
    name: 'OpenAI / Generic Live API Key',
    regex: /\bsk-[A-Za-z0-9]{32,}\b/,
  },
];

function isForbiddenEnvFile(relPath) {
  const base = path.basename(relPath);
  if (base === '.env.example' || base === '.env.template') return false;
  return base === '.env' || base.startsWith('.env.');
}

function getStagedFiles() {
  const output = execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACMR'], {
    cwd: ROOT,
    encoding: 'utf-8',
  });
  return output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function walkAllFiles(dir, acc = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkAllFiles(full, acc);
    } else if (entry.isFile()) {
      const rel = path.relative(ROOT, full).replace(/\\/g, '/');
      acc.push(rel);
    }
  }
  return acc;
}

function shouldSkipContent(relPath) {
  const base = path.basename(relPath);
  if (IGNORED_FILES.has(base)) return true;
  if (relPath === 'scripts/secret-scan.mjs') return true;
  const ext = path.extname(base).toLowerCase();
  return IGNORED_EXTENSIONS.has(ext);
}

const files = STAGED_ONLY ? getStagedFiles() : walkAllFiles(ROOT);
const findings = [];

for (const rawRel of files) {
  const relPath = rawRel.replace(/\\/g, '/');
  if (isForbiddenEnvFile(relPath)) {
    findings.push({
      file: relPath,
      line: 0,
      rule: 'Forbidden environment file (.env must never be committed)',
    });
    continue;
  }

  if (shouldSkipContent(relPath)) continue;

  const fullPath = path.resolve(ROOT, relPath);
  if (!fs.existsSync(fullPath)) continue;
  const stat = fs.statSync(fullPath);
  if (!stat.isFile() || stat.size > 1024 * 1024) continue;

  const content = fs.readFileSync(fullPath, 'utf-8');
  if (content.includes('\0')) continue;

  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const rule of SECRET_RULES) {
      if (rule.regex.test(line)) {
        if (rule.allowIf && rule.allowIf(relPath, line)) continue;
        findings.push({ file: relPath, line: i + 1, rule: rule.name });
      }
    }
  }
}

if (findings.length > 0) {
  console.error('\n[secret-scan] Potential secret(s) detected:\n');
  for (const f of findings) {
    console.error(`  - ${f.file}${f.line ? `:${f.line}` : ''} [${f.rule}]`);
  }
  console.error(
    '\nRemove sensitive values or move them to an untracked .env file before committing.\n',
  );
  process.exit(1);
}

console.log(
  `[secret-scan] Clean (${files.length} file(s) scanned, mode=${STAGED_ONLY ? 'staged' : 'all'}).`,
);
