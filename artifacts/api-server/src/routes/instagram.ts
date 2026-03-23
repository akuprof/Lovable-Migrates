import { Router } from "express";

const router = Router();

const VERIFY_TOKEN = process.env.INSTAGRAM_WEBHOOK_VERIFY_TOKEN || "trichy_insight_ig_webhook_2026";

router.get("/instagram/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    console.log("Instagram webhook verified successfully");
    return res.status(200).send(challenge);
  }

  console.warn("Instagram webhook verification failed", { mode, token });
  return res.status(403).json({ error: "Verification failed — check verify_token" });
});

router.post("/instagram/webhook", (req, res) => {
  const body = req.body as {
    object?: string;
    entry?: Array<{
      id?: string;
      changes?: Array<{ field?: string; value?: unknown }>;
    }>;
  };

  if (body.object === "instagram") {
    const entries = body.entry || [];
    entries.forEach((entry) => {
      const changes = entry.changes || [];
      changes.forEach((change) => {
        console.log("Instagram webhook event:", JSON.stringify({ field: change.field, value: change.value }));
      });
    });
  }

  return res.status(200).json({ received: true });
});

router.get("/instagram/config", (_req, res) => {
  const baseUrl = process.env.PUBLIC_API_URL || `https://trichyinsight.online`;
  return res.json({
    webhook_callback_url: `${baseUrl}/api/instagram/webhook`,
    verify_token: VERIFY_TOKEN,
    ig_user_id: "17841447727738548",
    permissions_needed: ["instagram_basic", "instagram_content_publish", "instagram_manage_insights"],
    note: "Set INSTAGRAM_WEBHOOK_VERIFY_TOKEN env var to change the verify token",
  });
});

export default router;
