import { timingSafeEqual } from 'node:crypto';

export function csrfProtection(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const expectedToken = req.session?.csrfToken;
  const providedToken = req.get('X-CSRF-Token');
  if (typeof expectedToken !== 'string' || typeof providedToken !== 'string') {
    return res.status(403).json({ error: 'Token de seguranca ausente ou invalido. Atualize a pagina.' });
  }

  const expected = Buffer.from(expectedToken);
  const provided = Buffer.from(providedToken);
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) {
    return res.status(403).json({ error: 'Token de seguranca invalido. Atualize a pagina.' });
  }
  next();
}
