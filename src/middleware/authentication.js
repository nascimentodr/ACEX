export function createAuthentication(userModel) {
  async function requireAuthentication(req, res, next) {
    const userId = Number(req.session?.userId);
    if (!Number.isInteger(userId) || userId < 1) {
      return res.status(401).json({ error: 'Entre na sua conta para continuar.' });
    }

    try {
      const user = await userModel.findById(userId);
      if (!user) {
        return req.session.destroy((error) => {
          if (error) return next(error);
          res.status(401).json({ error: 'Sua sessao expirou. Entre novamente.' });
        });
      }
      req.user = user;
      res.set('Cache-Control', 'no-store');
      next();
    } catch (error) {
      next(error);
    }
  }

  function requireRole(role) {
    return (req, res, next) => {
      if (req.user?.role !== role) {
        return res.status(403).json({ error: 'Voce nao tem permissao para esta acao.' });
      }
      next();
    };
  }

  return { requireAuthentication, requireRole };
}
