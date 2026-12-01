import 'dotenv/config';

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import pool from './db.js';
import appointmentsRouter from './routes/appointments.js';

const app = express();
const port = Number(process.env.PORT) || 3335;
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const publicDirectory = path.join(currentDirectory, '..', 'public');

app.use(express.json());
app.use(express.static(publicDirectory));

app.get('/api/health', async (req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    next(error);
  }
});

app.get('/api/specialties', async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, name FROM specialties ORDER BY name'
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

app.get('/api/doctors', async (req, res, next) => {
  const specialtyId = Number(req.query.specialtyId);
  if (!Number.isInteger(specialtyId) || specialtyId < 1) {
    return res.status(400).json({ error: 'Selecione uma especialidade valida.' });
  }

  try {
    const result = await pool.query(
      `SELECT id, name
       FROM doctors
       WHERE specialty_id = $1
       ORDER BY name`,
      [specialtyId]
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

app.use('/api/appointments', appointmentsRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Rota nao encontrada.' });
});

app.use((error, req, res, next) => {
  console.error('Erro na requisicao:', error);
  res.status(500).json({ error: 'Erro interno. Tente novamente.' });
});

async function startServer() {
  await pool.query('SELECT 1');
  app.listen(port, () => {
    console.log(`Sistema disponivel em http://localhost:${port}`);
  });
}

startServer().catch((error) => {
  console.error('Nao foi possivel iniciar. Verifique o PostgreSQL e DATABASE_URL:', error.message);
  process.exitCode = 1;
});
