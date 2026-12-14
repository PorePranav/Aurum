import 'dotenv/config';
import { execFileSync, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { PrismaClient } from '../prisma/generated';

const prismaCli = require.resolve('prisma/build/index.js');
const migrationsDir = path.join('prisma', 'migrations');
const schemaPath = path.join('prisma', 'schema.prisma');
const destructive = /\b(DROP\s+(TABLE|COLUMN|TYPE|SCHEMA)|TRUNCATE|DELETE\s+FROM|ALTER\s+COLUMN\s+"?\w+"?\s+(SET\s+DATA\s+)?TYPE|RENAME)\b/i;

const fail = (message: string): never => {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
};

const prisma = (args: string[], env: NodeJS.ProcessEnv = process.env) =>
  spawnSync(process.execPath, [prismaCli, ...args], { encoding: 'utf8', env });

const directUrl = (url: string) => {
  const parsed = new URL(url);
  parsed.hostname = parsed.hostname.replace('-pooler.', '.');
  return parsed.toString();
};

const ask = async (question: string) => {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(question);
  rl.close();
  return answer.trim();
};

const createNeonBackup = async () => {
  const { NEON_API_KEY, NEON_PROJECT_ID } = process.env;
  if (!NEON_API_KEY || !NEON_PROJECT_ID) return false;
  const name = `backup-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  const res = await fetch(`https://console.neon.tech/api/v2/projects/${NEON_PROJECT_ID}/branches`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${NEON_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ branch: { name } }),
  });
  if (!res.ok) fail(`Neon backup branch failed (${res.status}): ${await res.text()}`);
  console.log(`✔ Created Neon backup branch "${name}"`);
  return true;
};

const main = async () => {
  const prodUrl = process.env.DATABASE_URL_PROD;
  const devUrl = process.env.DATABASE_URL;
  if (!prodUrl) fail('DATABASE_URL_PROD is not set in server/.env');
  if (!devUrl) fail('DATABASE_URL is not set in server/.env');

  console.log('1/5 Checking that the migrations cover every schema change...');
  const devDrift = prisma(['migrate', 'diff', '--from-url', devUrl!, '--to-schema-datamodel', schemaPath, '--exit-code']);
  if (devDrift.status === 1) fail(`Could not reach the dev database. Is Docker running?\n${devDrift.stderr}`);
  if (devDrift.status === 2) fail('schema.prisma has changes with no migration. Run `npm run db:migrate -- --name <change>` first.');
  const devStatus = prisma(['migrate', 'status']);
  if (devStatus.status !== 0) fail(`Dev database is not up to date with the migrations folder. Run \`npm run db:migrate\` first.\n${devStatus.stdout}`);

  console.log('2/5 Reading production migration history (read-only)...');
  const client = new PrismaClient({ datasources: { db: { url: prodUrl } } });
  const [{ exists }] = await client.$queryRaw<{ exists: boolean }[]>`select to_regclass('public._prisma_migrations') is not null as "exists"`;
  if (!exists) {
    await client.$disconnect();
    fail('Production has no migration history yet. Baseline it once with:\n  npm run db:baseline:prod');
  }
  const applied = await client.$queryRaw<{ migration_name: string; finished_at: Date | null; rolled_back_at: Date | null }[]>`select migration_name, finished_at, rolled_back_at from "_prisma_migrations"`;
  await client.$disconnect();

  const failed = applied.filter((m) => !m.finished_at && !m.rolled_back_at);
  if (failed.length) fail(`A previous migration failed on production: ${failed.map((m) => m.migration_name).join(', ')}. Fix it before deploying again.`);

  const done = new Set(applied.filter((m) => m.finished_at).map((m) => m.migration_name));
  const local = readdirSync(migrationsDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  const pending = local.filter((name) => !done.has(name));

  if (!pending.length) {
    console.log('\n✔ Production is already in sync with the code. Nothing to do.\n');
    return;
  }

  console.log(`3/5 ${pending.length} pending migration(s) for production:\n`);
  let risky = false;
  for (const name of pending) {
    const file = path.join(migrationsDir, name, 'migration.sql');
    const sql = existsSync(file) ? readFileSync(file, 'utf8') : '';
    console.log(`──── ${name} ────\n${sql.trim()}\n`);
    if (destructive.test(sql)) risky = true;
  }

  if (risky) console.log('⚠  These migrations contain DROP, DELETE, TRUNCATE, RENAME or a column type change, which can lose data.\n');

  console.log('4/5 Backup');
  if (!(await createNeonBackup())) {
    console.log('   Create a backup branch first: Neon console → your project → Branches → New branch (from main, current point in time).');
    if ((await ask('   Backup branch created? (y/N) ')).toLowerCase() !== 'y') fail('Aborted: no backup.');
  }

  const phrase = risky ? 'deploy with data loss risk' : 'deploy';
  if ((await ask(`\nType "${phrase}" to apply these migrations to PRODUCTION: `)) !== phrase) fail('Aborted. Nothing was changed.');

  console.log('\n5/5 Applying migrations to production...');
  const env = { ...process.env, DATABASE_URL: directUrl(prodUrl!) };
  try {
    execFileSync(process.execPath, [prismaCli, 'migrate', 'deploy'], { stdio: 'inherit', env });
  } catch {
    fail('migrate deploy failed. Production may be partly migrated: check `npm run db:status:prod` and restore from the backup branch if needed.');
  }

  const check = prisma(['migrate', 'diff', '--from-url', directUrl(prodUrl!), '--to-schema-datamodel', schemaPath, '--exit-code']);
  if (check.status !== 0) fail(`Migrations applied, but production still differs from schema.prisma:\n${check.stdout}`);
  console.log('\n✔ Production is in sync with the code.\n');
};

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
