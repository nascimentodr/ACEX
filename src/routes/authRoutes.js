import express from 'express';
import { rateLimit } from 'express-rate-limit';

export function createAuthRouter(authController, requireAuthentication) {
  const router = express.Router();
  const authRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Muitas tentativas. Aguarde 15 minutos e tente novamente.' },
  });

  router.get('/csrf', authController.csrfToken);
  router.post('/register', authRateLimit, authController.register);
  router.post('/login', authRateLimit, authController.login);
  router.get('/me', requireAuthentication, authController.currentUser);
  router.post('/logout', requireAuthentication, authController.logout);

  return router;
}
