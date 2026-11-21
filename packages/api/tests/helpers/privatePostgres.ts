import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Test-owned database handle; never points at a shared or configured database. */
export interface PrivatePostgres {
  url: string;
  stop: () => Promise<void>;
}

async function freePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  if (address === null || typeof address === 'string')
    throw new Error('Cannot allocate a private database port');
  return address.port;
}

/** Starts PostgreSQL on a random loopback port in an owned temporary directory. */
export async function startPrivatePostgres(): Promise<PrivatePostgres> {
  if (process.getuid?.() === 0) {
    throw new Error(
      'Database tests must run as a non-root user; they never create system users.',
    );
  }
  const { default: EmbeddedPostgres } = await import('embedded-postgres');
  const directory = await mkdtemp(join(tmpdir(), 'robopartdiscover-pg-'));
  const port = await freePort();
  const password = randomUUID();
  const messages: string[] = [];
  const database = new EmbeddedPostgres({
    databaseDir: join(directory, 'data'),
    user: 'robot_test',
    password,
    port,
    authMethod: 'scram-sha-256',
    persistent: true,
    createPostgresUser: false,
    postgresFlags: ['-h', '127.0.0.1', '-k', ''],
    onLog: (message: string) => {
      messages.push(message);
    },
    onError: (error: unknown) => {
      messages.push(error instanceof Error ? error.message : String(error));
    },
  });
  try {
    await database.initialise();
    await database.start();
    const management = database.getPgClient('postgres', '127.0.0.1');
    await management.connect();
    try {
      await management.query('CREATE DATABASE robopartdiscover_test');
    } finally {
      await management.end();
    }
  } catch (error: unknown) {
    try {
      await database.stop();
    } catch (cleanupError: unknown) {
      throw new AggregateError(
        [error, cleanupError],
        `Private PostgreSQL failed; retained test directory ${directory}.`,
      );
    }
    await rm(directory, { recursive: true, force: true });
    throw new Error(
      `Private PostgreSQL startup failed: ${messages.join('\n')}`,
      { cause: error },
    );
  }
  return {
    url: `postgresql://robot_test:${password}@127.0.0.1:${port}/robopartdiscover_test`,
    async stop() {
      await database.stop();
      await rm(directory, { recursive: true, force: true });
    },
  };
}
