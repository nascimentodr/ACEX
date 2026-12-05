import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on('error', (error) => {
  console.error('Erro inesperado na conexao com PostgreSQL:', error.message);
});

export default pool;
