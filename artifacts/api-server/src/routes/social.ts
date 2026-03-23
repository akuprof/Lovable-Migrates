import { Router } from "express";

const router = Router();

interface FBConfig {
  pageId: string;
  accessToken: string;
  enabled: boolean;
}

interface IGConfig {
  igUserId: string;
  accessToken: string;
  enabled: boolean;
}

interface WAConfig {
  provider: "greenapi" | "wati" | "meta";
  instanceId?: string;
  apiToken?: string;
  groupId?: string;
  phoneId?: string;
  wabaToken?: string;
  apiUrl?: string;
  enabled: boolean;
}

interface PublishPayload {
  article: {
    id: string;
    title: string;
    slug: string;
    category: string;
    excerpt: string | null;
    cover_image_url: string | null;
    published_at: string | null;
  };
  siteUrl: string;
  facebook?: FBConfig;
  instagram?: IGConfig;
  whatsapp?: WAConfig;
}

interface ChannelResult {
  success: boolean;
  error?: string;
  postId?: string;
}

async function postToFacebook(cfg: FBConfig, articleUrl: string, title: string, excerpt: string | null, imageUrl?: string | null): Promise<ChannelResult> {
  const caption = [
    `📰 ${title}`,
    excerpt ? `\n${excerpt}` : "",
    `\n🔗 ${articleUrl}`,
    `\n\n— Trichy Insight`,
  ].filter(Boolean).join("");

  if (imageUrl) {
    // Post with image via /photos endpoint
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${cfg.pageId}/photos`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: imageUrl,
          caption,
          access_token: cfg.accessToken,
        }),
      }
    );
    const json = await res.json() as { id?: string; post_id?: string; error?: { message: string } };
    if (!res.ok || json.error) {
      return { success: false, error: json.error?.message || `HTTP ${res.status}` };
    }
    return { success: true, postId: json.post_id ?? json.id };
  }

  // Text + link fallback when no image
  const res = await fetch(
    `https://graph.facebook.com/v21.0/${cfg.pageId}/feed`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: caption,
        link: articleUrl,
        access_token: cfg.accessToken,
      }),
    }
  );
  const json = await res.json() as { id?: string; error?: { message: string } };
  if (!res.ok || json.error) {
    return { success: false, error: json.error?.message || `HTTP ${res.status}` };
  }
  return { success: true, postId: json.id };
}

async function postToInstagram(cfg: IGConfig, imageUrl: string, title: string, excerpt: string | null, articleUrl: string): Promise<ChannelResult> {
  const caption = [
    `📰 ${title}`,
    excerpt ? `\n${excerpt}` : "",
    `\n\n🔗 ${articleUrl}`,
    `\n\n#TrichyInsight #Trichy #TamilNews #திருச்சி`,
  ].filter(Boolean).join("");

  // IGAA... tokens (Instagram Business Login) use graph.instagram.com
  // EAA...  tokens (Facebook Login)          use graph.facebook.com
  const base = cfg.accessToken.startsWith("IGAA")
    ? "https://graph.instagram.com/v22.0"
    : "https://graph.facebook.com/v21.0";

  const containerRes = await fetch(
    `${base}/${cfg.igUserId}/media`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        image_url: imageUrl,
        caption,
        access_token: cfg.accessToken,
      }),
    }
  );

  const container = await containerRes.json() as { id?: string; error?: { message: string; code?: number } };
  if (!containerRes.ok || container.error || !container.id) {
    const msg = container.error?.message || `HTTP ${containerRes.status}`;
    console.error("Instagram container error:", container);
    return { success: false, error: `Container creation failed: ${msg}` };
  }

  // Poll for container to reach FINISHED status (required by Meta)
  const maxAttempts = 10;
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const statusRes = await fetch(
      `${base}/${container.id}?fields=status_code&access_token=${cfg.accessToken}`
    );
    const statusData = await statusRes.json() as { status_code?: string; error?: { message: string } };
    if (statusData.status_code === "FINISHED") break;
    if (statusData.status_code === "ERROR") {
      return { success: false, error: "Instagram media processing error — try a different image URL" };
    }
    if (i === maxAttempts - 1) {
      return { success: false, error: "Instagram media container timed out — try again" };
    }
  }

  const publishRes = await fetch(
    `${base}/${cfg.igUserId}/media_publish`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        creation_id: container.id,
        access_token: cfg.accessToken,
      }),
    }
  );

  const published = await publishRes.json() as { id?: string; error?: { message: string } };
  if (!publishRes.ok || published.error) {
    return { success: false, error: published.error?.message || `HTTP ${publishRes.status}` };
  }
  return { success: true, postId: published.id };
}

async function postToWhatsAppGreenAPI(cfg: WAConfig, title: string, excerpt: string | null, articleUrl: string): Promise<ChannelResult> {
  if (!cfg.instanceId || !cfg.apiToken || !cfg.groupId) {
    return { success: false, error: "Green API: instanceId, apiToken, and groupId required" };
  }

  const message = [
    `📰 *${title}*`,
    excerpt ? `\n_${excerpt}_` : "",
    `\n🔗 ${articleUrl}`,
    `\n\n— *Trichy Insight*`,
  ].filter(Boolean).join("");

  const endpoint = `https://api.green-api.com/waInstance${cfg.instanceId}/sendMessage/${cfg.apiToken}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chatId: cfg.groupId,
      message,
    }),
  });

  const json = await res.json() as { idMessage?: string; error?: string };
  if (!res.ok || json.error) {
    return { success: false, error: json.error || `HTTP ${res.status}` };
  }
  return { success: true, postId: json.idMessage };
}

async function postToWhatsAppWATI(cfg: WAConfig, title: string, excerpt: string | null, articleUrl: string): Promise<ChannelResult> {
  if (!cfg.apiUrl || !cfg.apiToken || !cfg.groupId) {
    return { success: false, error: "WATI: apiUrl, apiToken, and groupId required" };
  }

  const message = [
    `📰 *${title}*`,
    excerpt ? `_${excerpt}_` : "",
    `🔗 ${articleUrl}`,
    `— *Trichy Insight*`,
  ].filter(Boolean).join("\n");

  const endpoint = `${cfg.apiUrl.replace(/\/$/, "")}/api/v1/sendSessionMessage/${cfg.groupId}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiToken}`,
    },
    body: JSON.stringify({ messageText: message }),
  });

  const json = await res.json() as { id?: string; error?: string };
  if (!res.ok) {
    return { success: false, error: json.error || `HTTP ${res.status}` };
  }
  return { success: true, postId: json.id };
}

async function postToWhatsAppMeta(cfg: WAConfig, title: string, excerpt: string | null, articleUrl: string): Promise<ChannelResult> {
  if (!cfg.phoneId || !cfg.wabaToken || !cfg.groupId) {
    return { success: false, error: "Meta WA: phoneId, wabaToken, and recipient phone required" };
  }

  const text = [
    `📰 *${title}*`,
    excerpt ? `_${excerpt}_` : "",
    `🔗 ${articleUrl}`,
    `— Trichy Insight`,
  ].filter(Boolean).join("\n");

  const res = await fetch(
    `https://graph.facebook.com/v19.0/${cfg.phoneId}/messages`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.wabaToken}`,
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: cfg.groupId,
        type: "text",
        text: { body: text, preview_url: true },
      }),
    }
  );

  const json = await res.json() as { messages?: { id: string }[]; error?: { message: string } };
  if (!res.ok || json.error) {
    return { success: false, error: json.error?.message || `HTTP ${res.status}` };
  }
  return { success: true, postId: json.messages?.[0]?.id };
}

const ENV_IG_TOKEN = process.env.INSTAGRAM_ACCESS_TOKEN ?? "";
const ENV_IG_USER_ID = "17841447727738548";

router.post("/social/publish", async (req, res) => {
  const body = req.body as PublishPayload;
  if (!body?.article) {
    return res.status(400).json({ error: "article payload required" });
  }

  const { article, siteUrl, facebook, instagram, whatsapp } = body;
  const articleUrl = `${siteUrl.replace(/\/$/, "")}/news/${article.slug}`;

  const results: Record<string, ChannelResult | null> = {
    facebook: null,
    instagram: null,
    whatsapp: null,
  };

  const tasks: Promise<void>[] = [];

  if (facebook?.enabled && facebook.pageId && facebook.accessToken) {
    tasks.push(
      postToFacebook(facebook, articleUrl, article.title, article.excerpt, article.cover_image_url)
        .then((r) => { results.facebook = r; })
        .catch((e) => { results.facebook = { success: false, error: String(e) }; })
    );
  }

  // Use server-side env token as fallback if front-end didn't supply one
  const igToken = instagram?.accessToken || ENV_IG_TOKEN;
  const igUserId = instagram?.igUserId || ENV_IG_USER_ID;
  const igEnabled = instagram?.enabled ?? (!!ENV_IG_TOKEN);

  if (igEnabled && igUserId && igToken) {
    const igCfg: IGConfig = { enabled: true, igUserId, accessToken: igToken };
    if (article.cover_image_url) {
      tasks.push(
        postToInstagram(igCfg, article.cover_image_url, article.title, article.excerpt, articleUrl)
          .then((r) => { results.instagram = r; })
          .catch((e) => { results.instagram = { success: false, error: String(e) }; })
      );
    } else {
      results.instagram = { success: false, error: "Instagram requires a cover image" };
    }
  }

  if (whatsapp?.enabled) {
    const wa = whatsapp;
    let task: Promise<ChannelResult>;

    if (wa.provider === "greenapi") {
      task = postToWhatsAppGreenAPI(wa, article.title, article.excerpt, articleUrl);
    } else if (wa.provider === "wati") {
      task = postToWhatsAppWATI(wa, article.title, article.excerpt, articleUrl);
    } else {
      task = postToWhatsAppMeta(wa, article.title, article.excerpt, articleUrl);
    }

    tasks.push(
      task
        .then((r) => { results.whatsapp = r; })
        .catch((e) => { results.whatsapp = { success: false, error: String(e) }; })
    );
  }

  await Promise.allSettled(tasks);

  const anySuccess = Object.values(results).some((r) => r?.success);
  return res.json({ ok: true, anySuccess, results });
});

router.post("/social/test/:channel", async (req, res) => {
  const { channel } = req.params;
  const body = req.body as Partial<PublishPayload>;

  const testArticle = {
    id: "test-001",
    title: "TEST: Trichy Insight Auto-Post",
    slug: "test-auto-post",
    category: "Test",
    excerpt: "This is a test post from Trichy Insight CMS.",
    cover_image_url: null,
    published_at: new Date().toISOString(),
  };

  const siteUrl = body.siteUrl || "https://trichyinsight.online";
  const articleUrl = `${siteUrl}/news/test-auto-post`;
  let result: ChannelResult;

  try {
    if (channel === "facebook" && body.facebook) {
      const testImageUrl = "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=1080&q=80";
      result = await postToFacebook(body.facebook, articleUrl, testArticle.title, testArticle.excerpt, testImageUrl);
    } else if (channel === "instagram" && body.instagram) {
      const igCfg = {
        ...body.instagram,
        accessToken: body.instagram.accessToken || process.env.INSTAGRAM_ACCESS_TOKEN || "",
        igUserId: body.instagram.igUserId || "17841447727738548",
      };
      const testImageUrl = "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=1080&q=80";
      result = await postToInstagram(igCfg, testImageUrl, testArticle.title, testArticle.excerpt, articleUrl);
    } else if (channel === "whatsapp" && body.whatsapp) {
      const wa = body.whatsapp;
      if (wa.provider === "greenapi") result = await postToWhatsAppGreenAPI(wa, testArticle.title, testArticle.excerpt, articleUrl);
      else if (wa.provider === "wati") result = await postToWhatsAppWATI(wa, testArticle.title, testArticle.excerpt, articleUrl);
      else result = await postToWhatsAppMeta(wa, testArticle.title, testArticle.excerpt, articleUrl);
    } else {
      result = { success: false, error: `Unknown channel: ${channel}` };
    }
  } catch (e) {
    result = { success: false, error: String(e) };
  }

  return res.json(result);
});

export default router;
