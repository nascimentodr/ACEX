import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import pool from './config/database.js';
import { createAppointmentController } from './controllers/appointmentController.js';
import { createAuthController } from './controllers/authController.js';
import { createCatalogController } from './controllers/catalogController.js';
import { createAuthentication } from './middleware/authentication.js';
import { csrfProtection } from './middleware/csrfProtection.js';
import { createAppointmentModel } from './models/appointmentModel.js';
import { createCatalogModel } from './models/catalogModel.js';
import { createUserModel } from './models/userModel.js';
import { createApiRouter } from './routes/index.js';
import { createAppointmentRouter } from './routes/appointmentRoutes.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createCatalogRouter } from './routes/catalogRoutes.js';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const publicDirectory = path.join(currentDirectory, '..', 'public');
const PgSessionStore = connectPgSimple(session);

export function createApp({
  database = pool,
  sessionStore,
  sessionSecret = process.env.SESSION_SECRET,
  nodeEnvironment = process.env.NODE_ENV,
} = {}) {
  if (typeof sessionSecret !== 'string' || sessionSecret.length < 32) {
    throw new Error('SESSION_SECRET deve conter pelo menos 32 caracteres.');
  }

  const userModel = createUserModel(database);
  const appointmentModel = createAppointmentModel(database);
  const catalogModel = createCatalogModel(database);
  const { requireAuthentication, requireRole } = createAuthentication(userModel);

  const authRouter = createAuthRouter(
    createAuthController(userModel),
    requireAuthentication
  );
  const catalogRouter = createCatalogRouter(
    createCatalogController(catalogModel)
  );
  const appointmentRouter = createAppointmentRouter(
    createAppointmentController(appointmentModel),
    requireAuthentication,
    requireRole
  );

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '20kb' }));
  app.use(session({
    name: 'agendamento.sid',
    secret: sessionSecret,
    store: sessionStore ?? new PgSessionStore({
      pool: database,
      tableName: 'user_sessions',
      createTableIfMissing: true,
    }),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: nodeEnvironment === 'production',
      sameSite: 'lax',
      maxAge: 4 * 60 * 60 * 1000,
      path: '/',
    },
  }));
  app.use('/api', csrfProtection);
  app.get('/api/health', async (req, res, next) => {
    try {
      await database.query('SELECT 1');
      res.json({ status: 'ok', database: 'connected' });
    } catch (error) {
      next(error);
    }
  });
  app.use('/api', createApiRouter({
    authRouter,
    catalogRouter,
    appointmentRouter,
  }));
  app.use(express.static(publicDirectory));
  app.use((req, res) => {
    res.status(404).json({ error: 'Rota nao encontrada.' });
  });
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    console.error('Erro na requisicao:', error.message);
    const status = error.type === 'entity.parse.failed' ? 400 : 500;
    res.status(status).json({
      error: status === 400
        ? 'Corpo JSON invalido.'
        : 'Erro interno. Tente novamente.',
    });
  });

  return app;
}

export default createApp;
