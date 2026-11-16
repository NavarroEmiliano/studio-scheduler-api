import { execFileSync, spawnSync } from 'node:child_process';
import { createConnection } from 'node:net';
import dotenv from 'dotenv';

import { assertExactTestDatabaseTarget } from '../src/config/test-database-target.ts';

const docker = process.platform === 'win32' ? 'docker.exe' : 'docker';
const requestedNodeEnvironment = process.env.NODE_ENV;

dotenv.config({ path: '.env.test', override: true, quiet: true });

assertExactTestDatabaseTarget(requestedNodeEnvironment, {
  host: process.env.DB_HOST ?? '',
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME ?? '',
  schema: process.env.DB_SCHEMA ?? 'public',
});

function runDocker(args) {
  execFileSync(docker, ['compose', '--profile', 'test', ...args], {
    stdio: 'inherit',
  });
}

async function waitForDatabase() {
  const host = process.env.DB_HOST;
  const port = Number(process.env.DB_PORT);
  const deadline = Date.now() + 15_000;

  while (Date.now() < deadline) {
    const connected = await new Promise((resolve) => {
      const socket = createConnection({ host, port });

      socket.once('connect', () => {
        socket.destroy();
        resolve(true);
      });
      socket.once('error', () => resolve(false));
    });

    if (connected) {
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  throw new Error(`Test database is not reachable at ${host}:${port}`);
}

try {
  runDocker(['up', '-d', '--wait', 'db_test']);
  await waitForDatabase();

  const nodeArgs = [
    ...(process.env.JEST_DEBUG === 'true' ? ['--inspect-brk'] : []),
    '--experimental-vm-modules',
    './node_modules/jest/bin/jest.js',
    ...process.argv.slice(2),
  ];
  const result = spawnSync(process.execPath, nodeArgs, {
    stdio: 'inherit',
    env: process.env,
  });

  if (result.error) {
    throw result.error;
  }

  process.exitCode = result.status ?? 1;
} finally {
  runDocker(['rm', '--stop', '--force', 'db_test']);
}
