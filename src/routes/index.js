import express from 'express';

export function createApiRouter({ authRouter, catalogRouter, appointmentRouter }) {
  const router = express.Router();
  router.use('/auth', authRouter);
  router.use('/', catalogRouter);
  router.use('/appointments', appointmentRouter);
  return router;
}
