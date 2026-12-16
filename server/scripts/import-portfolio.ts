import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';

import { PrismaClient } from '../prisma/generated';
import type { HoldingType } from '../prisma/generated';

type HistoryFile = {
  holdings: { name: string; type: HoldingType; note: string | null; archived: boolean }[];
  snapshots: { month: string; values: Record<string, number> }[];
};

const args = process.argv.slice(2);
const toProd = args.includes('--prod');
const overwrite = args.includes('--overwrite');
const file = args.find((a) => !a.startsWith('--')) ?? 'portfolio-history.json';

const fail = (message: string): never => {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
};

const main = async () => {
  const url = toProd ? process.env.DATABASE_URL_PROD : process.env.DATABASE_URL;
  if (!url) fail(`${toProd ? 'DATABASE_URL_PROD' : 'DATABASE_URL'} is not set in server/.env`);
  const email = process.env.SEED_USER_EMAIL?.trim().toLowerCase();
  if (!email) fail('SEED_USER_EMAIL is not set in server/.env');

  const history: HistoryFile = JSON.parse(readFileSync(file, 'utf8'));
  const prisma = new PrismaClient({ datasourceUrl: url });
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) fail(`No user with the email in SEED_USER_EMAIL`);

  console.log(`Importing ${history.holdings.length} holdings and ${history.snapshots.length} months into the ${toProd ? 'PRODUCTION' : 'local'} database.`);
  if (toProd) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const answer = await rl.question('Type "import" to continue: ');
    rl.close();
    if (answer.trim() !== 'import') fail('Cancelled');
  }

  const ids = new Map<string, string>();
  for (const [i, h] of history.holdings.entries()) {
    const saved = await prisma.holding.upsert({
      where: { userId_name: { userId: user!.id, name: h.name } },
      update: {},
      create: { ...h, userId: user!.id, sortOrder: i + 1 },
    });
    ids.set(h.name, saved.id);
  }

  let written = 0;
  for (const { month, values } of history.snapshots) {
    const date = new Date(`${month}-01T00:00:00.000Z`);
    const existing = await prisma.holdingValue.count({ where: { month: date, holding: { userId: user!.id } } });
    if (existing && !overwrite) {
      console.log(`  ${month}: already has values, skipped (use --overwrite to replace)`);
      continue;
    }
    const rows = Object.entries(values).map(([name, amount]) => {
      const holdingId = ids.get(name);
      if (!holdingId) fail(`${month} has a value for "${name}", which is not in the holdings list`);
      return { holdingId: holdingId!, month: date, amount };
    });
    await prisma.$transaction([
      prisma.holdingValue.deleteMany({ where: { month: date, holding: { userId: user!.id } } }),
      prisma.holdingValue.createMany({ data: rows }),
    ]);
    written++;
    console.log(`  ${month}: ${rows.length} values, total ₹${rows.reduce((s, r) => s + r.amount, 0).toFixed(2)}`);
  }

  console.log(`\n✔ Done. ${written} months written.`);
  await prisma.$disconnect();
};

main().catch((e) => fail(e instanceof Error ? e.message : String(e)));
