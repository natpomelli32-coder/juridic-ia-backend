const express = require("express");
const { PrismaClient } = require("@prisma/client");

const router = express.Router();
const prisma = new PrismaClient();

function resolvePlan(payload) {
  const productId =
    payload?.product_id ||
    payload?.productId ||
    payload?.product?.id ||
    payload?.offer_id ||
    payload?.offerId ||
    null;

  if (!productId) return { plan: "unknown", credits: 0, unlimited: false };

  if (String(productId) === String(process.env.PLAN_50_PRODUCT_ID)) {
    return { plan: "plan_50", credits: 50, unlimited: false };
  }
  if (String(productId) === String(process.env.PLAN_250_PRODUCT_ID)) {
    return { plan: "plan_250", credits: 250, unlimited: false };
  }
  if (String(productId) === String(process.env.PLAN_UNLIMITED_PRODUCT_ID)) {
    return { plan: "plan_unlimited", credits: 0, unlimited: true };
  }

  return { plan: "unknown", credits: 0, unlimited: false };
}

router.post("/kiwify", async (req, res) => {
  try {
    const tokenHeader =
      req.headers["x-kiwify-token"] ||
      req.headers["x-webhook-token"] ||
      req.headers["authorization"];

    const tokenBody = req.body?.token;
    const tokenRecebido = tokenHeader || tokenBody;

    if (!process.env.KIWIFY_TOKEN) {
      return res.status(500).json({ error: "KIWIFY_TOKEN não configurado no .env" });
    }
    if (tokenRecebido !== process.env.KIWIFY_TOKEN) {
      return res.status(401).json({ error: "Token inválido" });
    }

    const payload = req.body;

    const eventType = payload?.event || payload?.type || null;
    const orderId =
      payload?.order_id ||
      payload?.orderId ||
      payload?.order?.id ||
      null;

    await prisma.kiwifyEvent.create({
      data: {
        eventType,
        externalId: orderId ? String(orderId) : null,
        payload
      }
    });

    const isPaid =
      eventType === "order.paid" ||
      payload?.status === "paid" ||
      payload?.paid === true;

    if (!isPaid) {
      return res.status(200).json({ ok: true, ignored: true });
    }

    const buyerEmail =
      payload?.customer?.email ||
      payload?.buyer?.email ||
      payload?.email ||
      null;

    if (!buyerEmail) {
      return res.status(400).json({ error: "Não encontrei email do comprador no payload" });
    }

    const { plan, credits, unlimited } = resolvePlan(payload);

    const user = await prisma.user.upsert({
      where: { email: buyerEmail },
      update: {},
      create: {
        email: buyerEmail,
        credits: {
          create: {}
        }
      },
      include: { credits: true }
    });

    if (!user.credits) {
      await prisma.credits.create({ data: { userId: user.id } });
    }

    if (unlimited) {
      await prisma.credits.update({
        where: { userId: user.id },
        data: {
          unlimited: true,
          unlimitedUntil: null
        }
      });
    } else if (credits > 0) {
      await prisma.credits.update({
        where: { userId: user.id },
        data: {
          remaining: { increment: credits }
        }
      });
    }

    await prisma.purchase.create({
      data: {
        userId: user.id,
        kiwifyOrderId: orderId ? String(orderId) : null,
        plan,
        creditsAdded: credits,
        unlimited,
        status: "paid",
        rawPayload: payload
      }
    });

    return res.status(200).json({ ok: true, credited: true, plan });
  } catch (error) {
    console.error("Erro no webhook Kiwify:", error);
    return res.status(500).json({ error: "Erro interno" });
  }
});

module.exports = router;
