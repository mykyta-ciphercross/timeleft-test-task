#!/usr/bin/env node
// Exports the raw Claude Code conversation history for this project (Task.md requires it).
//
//   node scripts/export-ai-history.mjs            → docs/ai-history/*.jsonl.gz + README.md
//   node scripts/export-ai-history.mjs --email a@b.c  (mask extra addresses; repeatable)
//   node scripts/export-ai-history.mjs --no-redact     (keep email addresses as-is)
//
// - Every session of this project folder, plus its subagent transcripts (the review agents).
// - Raw JSONL, unchanged except the author's email (from `git config user.email`, plus any
//   --email; case-insensitive, privacy) — gzip-compressed because
//   the main session embeds simulator screenshots (~50 MB uncompressed).
// - Read with:  gunzip -c docs/ai-history/<file>.jsonl.gz | less

import { execFileSync } from 'node:child_process';
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import { mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGzip } from 'node:zlib';

const ROOT = join(import.meta.dirname, '..');
const OUT = join(ROOT, 'docs', 'ai-history');
const args = process.argv.slice(2);
const redact = !args.includes('--no-redact');

function gitEmail() {
  try {
    return execFileSync('git', ['config', 'user.email'], { cwd: ROOT }).toString().trim();
  } catch {
    return '';
  }
}
const emails = [
  gitEmail(),
  ...args.flatMap((a, i) => (a === '--email' ? [args[i + 1]] : [])),
].filter(Boolean);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const EMAIL = emails.length ? new RegExp(emails.map(escape).join('|'), 'gi') : null;

// Claude Code stores sessions per project path, every non-alphanumeric character replaced by "-".
const projectDir = join(homedir(), '.claude', 'projects', ROOT.replace(/[^A-Za-z0-9]/g, '-'));
if (!existsSync(projectDir)) {
  console.error(`No Claude Code sessions found for this project (looked in ${projectDir}).`);
  process.exit(1);
}
if (redact && !EMAIL) console.warn('No email to mask: set git user.email or pass --email.');

async function listTranscripts(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await listTranscripts(path)));
    else if (entry.name.endsWith('.jsonl')) out.push(path);
  }
  return out;
}

/** Redacts line by line, so an address can never be split across two stream chunks. */
const redactor = () => {
  let carry = '';
  const clean = (text) => (redact && EMAIL ? text.replace(EMAIL, '<author-email>') : text);
  return new Transform({
    transform(chunk, _enc, done) {
      const text = carry + chunk.toString('utf8');
      const cut = text.lastIndexOf('\n') + 1;
      carry = text.slice(cut);
      done(null, clean(text.slice(0, cut)));
    },
    flush(done) {
      done(null, clean(carry));
    },
  });
};

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

const files = (await listTranscripts(projectDir)).sort();
const rows = [];
for (const file of files) {
  const relative = file.slice(projectDir.length + 1);
  const name = relative.replaceAll('/', '__') + '.gz';
  await pipeline(
    createReadStream(file, { encoding: 'utf8' }),
    redactor(),
    createGzip({ level: 9 }),
    createWriteStream(join(OUT, name)),
  );
  const [{ size, mtime }, { size: gz }] = await Promise.all([stat(file), stat(join(OUT, name))]);
  rows.push({ name, relative, size, gz, mtime, subagent: relative.includes('/subagents/') });
}

const mb = (n) => `${(n / 1024 / 1024).toFixed(1)} MB`;
await writeFile(
  join(OUT, 'README.md'),
  `# AI conversation history (raw)

Raw Claude Code transcripts for this project, exported with \`node scripts/export-ai-history.mjs\`
on ${new Date().toISOString()}. Each file is the unmodified JSONL session log, gzip-compressed${
    redact
      ? ", with the author's email address replaced by `<author-email>` (nothing else changed)"
      : ''
  }.

Read one with \`gunzip -c docs/ai-history/<file> | less\`, or pretty-print messages with
\`gunzip -c <file> | jq -r 'select(.type=="user" or .type=="assistant") | .message.content'\`.

- **Main sessions** are the conversations with the developer (planning, decisions, implementation).
- **Subagents** are the agents the main session delegated to: library/doc research, and the
  independent code-review pass run after every milestone (see the main README, "How I worked with AI").

| File | Kind | Last write | Raw size | Gzipped |
|---|---|---|---|---|
${rows
  .map(
    (r) =>
      `| \`${r.name}\` | ${r.subagent ? 'subagent' : 'session'} | ${r.mtime.toISOString()} | ${mb(r.size)} | ${mb(r.gz)} |`,
  )
  .join('\n')}
`,
);

console.log(`Exported ${rows.length} transcripts to ${OUT} (${redact ? 'email redacted' : 'raw'})`);
for (const r of rows) console.log(`  ${basename(r.name)}  ${mb(r.size)} → ${mb(r.gz)}`);
