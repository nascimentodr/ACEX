import 'dotenv/config';
import pool from './config/database.js';
import { createApp } from './app.js';

const port = Number(process.env.PORT) || 3335; 

async function startServer() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL nao foi definida. Configure o arquivo .env.');
  }

  const app = createApp();
  await pool.query('SELECT 1');
  app.listen(port, () => {
    console.log(`Sistema disponivel em http://localhost:${port}`);
  });
}

startServer().catch((error) => {
  console.error('Nao foi possivel iniciar o servidor:', error.message);
  process.exitCode = 1;
});
