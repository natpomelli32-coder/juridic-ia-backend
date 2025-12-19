const express = require("express");
const cors = require("cors");

const webhookRoutes = require("./routes/webhook.routes");
const { requireCredits } = require("./middleware/credits.middleware");

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/health", (req, res) => res.json({ ok: true }));

// Webhook Kiwify
app.use("/webhook", webhookRoutes);

// Exemplo de rota protegida por créditos
app.post("/api/processar", requireCredits, (req, res) => {
  return res.json({
    ok: true,
    msg: "Processado com desconto de crédito",
    email: req.user?.email,
  });
});

module.exports = app;
