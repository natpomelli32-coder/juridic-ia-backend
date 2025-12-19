import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function requireCredits(req, res, next) {
  try {
    const email = req.headers["x-user-email"];

    if (!email) {
      return res.status(401).json({ error: "Faltou x-user-email" });
    }

    const qty = Number(req.body.qty ?? 1);

    if (qty <= 0) {
      return res.status(400).json({ error: "Quantidade inválida" });
    }

    let user = await prisma.user.findUnique({
      where: { email },
    });

    // cria usuário automaticamente se não existir
    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          credits: 0,
          plan: "free",
        },
      });
    }

    if (user.credits < qty) {
      return res.status(403).json({
        error: "Créditos insuficientes",
        credits: user.credits,
      });
    }

    // desconta créditos
    await prisma.user.update({
      where: { email },
      data: {
        credits: { decrement: qty },
      },
    });

    // deixa info disponível para a rota
    req.user = {
      email: user.email,
      creditsBefore: user.credits,
      creditsUsed: qty,
    };

    next();
  } catch (err) {
    console.error("Erro middleware créditos:", err);
    return res.status(500).json({ error: "Erro interno" });
  }
}
