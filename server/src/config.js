import path from 'node:path';

const dataDir = path.resolve(process.env.DATA_DIR || './data');

export const config = {
  port: Number(process.env.PORT) || 4000,
  production: process.env.NODE_ENV === 'production',
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
  dbFile: path.join(dataDir, 'researchflow.db'),
  uploadDir: path.join(dataDir, 'uploads'),
};
