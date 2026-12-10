import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const command = process.argv[2];
const name = process.argv[3];

if (!['create', 'generate'].includes(command) || !name) {
  console.error('Uso: pnpm migration:create <nombre>');
  console.error('  o: pnpm migration:generate <nombre>');
  process.exit(1);
}

const typeOrmCliPath = fileURLToPath(import.meta.resolve('typeorm/cli.js'));
const args = [
  typeOrmCliPath,
  `migration:${command}`,
  `./src/db/migrations/${name}`,
];

if (command === 'generate') {
  args.push('-d', './dist/config/typeorm.datasource.js');
}

const result = spawnSync(process.execPath, args, {
  stdio: 'inherit',
  env: process.env,
});

if (result.error) {
  throw result.error;
}

process.exitCode = result.status ?? 1;
