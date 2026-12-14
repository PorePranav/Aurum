import 'dotenv/config';
import { spawnSync } from 'node:child_process';

const prodUrl = process.env.DATABASE_URL_PROD;
if (!prodUrl) {
  console.error('DATABASE_URL_PROD is not set in server/.env');
  process.exit(1);
}

const url = new URL(prodUrl);
url.hostname = url.hostname.replace('-pooler.', '.');

const args = process.argv.slice(2);
const blocked = ['reset', 'push', 'dev', '--force-reset', '--accept-data-loss'];
if (args.some((arg) => blocked.includes(arg))) {
  console.error(`Refusing to run "prisma ${args.join(' ')}" against production. Use npm run db:deploy.`);
  process.exit(1);
}

const result = spawnSync(process.execPath, [require.resolve('prisma/build/index.js'), ...args], {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: url.toString() },
});
process.exit(result.status ?? 1);
