import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

const BCRYPT_ROUNDS = 12;
const MAX_PASSWORD_BYTES = 72;

function normalizeCpf(value) {
  return typeof value === 'string' ? value.replace(/\D/g, '') : '';
}

function isValidPassword(password) {
  return typeof password === 'string' &&
    password.length >= 10 &&
    Buffer.byteLength(password, 'utf8') <= MAX_PASSWORD_BYTES;
}

function publicUser(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    cpf: user.cpf,
    phone: user.phone,
    role: user.role,
  };
}

function regenerateSession(session) {
  return new Promise((resolve, reject) => {
    session.regenerate((error) => (error ? reject(error) : resolve()));
  });
}


//*********************
export function createAuthController(userModel) {
  return {
    csrfToken(req, res) {
      //??= atribui se ainda não existir token na sessão
      req.session.csrfToken ??= crypto.randomBytes(32).toString('hex');
      res.set('Cache-Control', 'no-store');
      res.json({ csrfToken: req.session.csrfToken });  //devolve o token ao front
    },



    async register(req, res, next) {
      const { fullName, patientCpf, phone, password } = req.body ?? {};
      const cpf = normalizeCpf(patientCpf);

      if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.trim().length > 150) {
        return res.status(400).json({ error: 'Informe um nome entre 2 e 150 caracteres.' });
      }
      if (cpf.length !== 11) {
        return res.status(400).json({ error: 'Informe um CPF com 11 digitos.' });
      }
      if (typeof phone !== 'string' || phone.trim().length < 8 || phone.trim().length > 30) {
        return res.status(400).json({ error: 'Informe um telefone valido.' });
      }
      if (!isValidPassword(password)) {
        return res.status(400).json({ error: 'A senha deve ter ao menos 10 caracteres e no maximo 72 bytes.' });
      }

      try {
        const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
        const user = await userModel.createPatient({
          fullName: fullName.trim(),
          cpf,
          phone: phone.trim(),
          passwordHash,
        });
        if (!user) {
          return res.status(409).json({ error: 'Ja existe uma conta para este CPF.' });
        }

        await regenerateSession(req.session);
        req.session.userId = user.id;
        res.status(201).json({ user: publicUser(user) });
      } catch (error) {
        if (error.code === '23505') {
          return res.status(409).json({ error: 'Ja existe uma conta para este CPF.' });
        }
        next(error);
      }
    },

    async login(req, res, next) {
      const { patientCpf, password } = req.body ?? {};
      const cpf = normalizeCpf(patientCpf);

      if (cpf.length !== 11 || typeof password !== 'string' ||
          Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
        return res.status(400).json({ error: 'CPF ou senha invalida.' });
      }

      try {
        const user = await userModel.findByCpf(cpf);
        const passwordMatches = user?.passwordHash
          ? await bcrypt.compare(password, user.passwordHash)
          : false;
        if (!passwordMatches) {
          return res.status(401).json({ error: 'CPF ou senha incorretos.' });
        }

        await regenerateSession(req.session);
        req.session.userId = user.id;
        res.set('Cache-Control', 'no-store');
        res.json({ user: publicUser(user) });
      } catch (error) {
        next(error);
      }
    },

    async logout(req, res, next) {
      req.session.destroy((error) => {
        if (error) return next(error);
        res.clearCookie('agendamento.sid', {
          httpOnly: true,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
          path: '/',
        });
        res.status(204).end();
      });
    },

    currentUser(req, res) {
      res.set('Cache-Control', 'no-store');
      res.json({ user: publicUser(req.user) });
    },
  };
}
