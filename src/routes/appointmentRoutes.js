import express from 'express';

export function createAppointmentRouter(
  appointmentController,
  requireAuthentication,
  requireRole
) {
  const router = express.Router();
  router.get('/mine', requireAuthentication, appointmentController.mine);
  router.get(
    '/admin',
    requireAuthentication,
    requireRole('admin'),
    appointmentController.all
  );
  router.post('/', requireAuthentication, appointmentController.create);
  router.patch('/:id/cancel', requireAuthentication, appointmentController.cancel);
  return router;
}
