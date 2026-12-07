import type { DatabaseLike } from './db/types.js';
import { createApp } from './app.js';
import { loadEnv } from './config/env.js';

const config = loadEnv();
const app = createApp(config);

const server = app.listen(config.PORT, () => {
  console.log(`[CrisisSense API] listening on http://localhost:${config.PORT}`);
});

function shutdown() {
  const db = app.locals.db as DatabaseLike | undefined;
  server.close(() => {
    db?.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
