import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { runGuardedTestMigration } from '../dist/config/test-migration-runner.js';

const typeOrmCliPath = fileURLToPath(import.meta.resolve('typeorm/cli.js'));
const command = process.argv[2] ?? '';

function runTypeOrm(migrationCommand) {
  const result = spawnSync(
    process.execPath,
    [
      typeOrmCliPath,
      migrationCommand,
      '-d',
      './dist/config/typeorm.datasource.js',
    ],
    {
      stdio: 'inherit',
      env: process.env,
    },
  );

  if (result.error) {
    throw result.error;
  }

  return result.status ?? 1;
}

process.exitCode = runGuardedTestMigration(process.env, command, {
  runTypeOrm,
  reportError: (error) => {
    console.error(error instanceof Error ? error.message : String(error));
  },
});
