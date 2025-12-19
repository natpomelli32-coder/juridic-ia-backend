const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// Banco em memória (temporário)
// Próximo passo: trocar por banco real (Postgres / Mongo / SQLite)
const usersByEmail = new Map();

function makeId() {
  return 'u_' + Math.random().toString(36).slice(2, 10);
}

async function register(req, res) {
  try {
    const { name = '', email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ error: 'Informe email e senha.' });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res
        .status(400)
        .json({ error: 'A senha deve ter no mínimo 6 caracteres.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    if (usersByEmail.has(normalizedEmail)) {
      return res.status(409).json({ error: 'E-mail já cadastrado.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = {
      id: makeId(),
      name,
      email: normalizedEmail,
      passwordHash,
      credits: 50,       // plano inicial
      unlimited: false
    };

    usersByEmail.set(normalizedEmail, user);

    return res.status(201).json({
      message: 'Usuário cadastrado com sucesso.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        credits: user.credits,
        unlimited: user.unlimited
      }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ error: 'Informe email e senha.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = usersByEmail.get(normalizedEmail);

    if (!user) {
      return res.status(401).json({ error: 'Credenciais inválidas.' });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);

    if (!ok) {
      return res.status(401).json({ error: 'Credenciais inválidas.' });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        credits: user.credits,
        unlimited: user.unlimited
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        credits: user.credits,
        unlimited: user.unlimited
      }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}

function me(req, res) {
  return res.json({
    user: req.user
  });
}

module.exports = {
  register,
  login,
  me
};
