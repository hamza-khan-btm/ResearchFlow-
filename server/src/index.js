import { createApp } from './app.js';
import { config } from './config.js';
import { openDb } from './db.js';

const db = openDb(config.dbFile);
const server = createApp({ db, uploadDir: config.uploadDir }).listen(config.port, (error) => {
  if (error) throw error;
  console.log(`ResearchFlow API on http://localhost:${config.port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
    server.closeIdleConnections();
  });
}
