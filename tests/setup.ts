import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { applyMigrations } from '../src/server/migrate';

// Cada corrida usa una base SQLite nueva y descartable: nunca toca prisma/dev.db.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ttl-test-'));
const url = `file:${path.join(dir, 'test.db')}`;
await applyMigrations(url);

Object.assign(process.env, {
  DATABASE_URL: url,
  NODE_ENV: 'test',
  MAIL_TRANSPORT: 'memory',
  APP_URL: 'http://localhost:3000',
});
