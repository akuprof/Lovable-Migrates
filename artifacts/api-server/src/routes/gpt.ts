import { Router, type Request, type Response, type NextFunction } from "express";
import { createClient } from "@supabase/supabase-js";

const router = Router();

const getSupabase = () => {
  const url = process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_SERVICE_SECRETE;
  const key = serviceKey || anonKey;
  if (!url || !key) throw new Error("Supabase env vars not set");
  return createClient(url, key, {
    auth: { persistSession: false },
  });
};

const requireApiKey = (req: Request, res: Response, next: NextFunction): void => {
  const apiKey = process.env.GPT_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "GPT_API_KEY not configured on server" });
    return;
  }
  const authHeader = req.headers["authorization"] ?? "";
  const provided = String(authHeader).replace(/^Bearer\s+/i, "").trim();
  if (provided !== apiKey) {
    res.status(401).json({ error: "Unauthorized — invalid API key" });
    return;
  }
  next();
};

function makeSlug(title: string): string {
  const ascii = title
    .toLowerCase()
    .replace(/[^\x00-\x7F]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
  const suffix = Date.now().toString(36);
  return ascii.length >= 4 ? `${ascii}-${suffix}` : `article-${suffix}`;
}

router.post("/gpt/articles", requireApiKey, async (req: Request, res: Response) => {
  try {
    const {
      title,
      content,
      category,
      excerpt,
      cover_image_url,
      video_url,
      meta_title,
      meta_description,
      meta_keywords,
      is_published,
      slug: providedSlug,
    } = req.body as {
      title: string;
      content: string;
      category: string;
      excerpt?: string;
      cover_image_url?: string;
      video_url?: string;
      meta_title?: string;
      meta_description?: string;
      meta_keywords?: string[];
      is_published?: boolean;
      slug?: string;
    };

    if (!title || !content || !category) {
      return res.status(400).json({ error: "title, content, and category are required" });
    }

    const supabase = getSupabase();
    const slug = providedSlug?.trim() || makeSlug(title);
    const publish = is_published ?? false;

    const { data, error } = await supabase
      .from("news_posts")
      .insert({
        title,
        content,
        category,
        slug,
        excerpt: excerpt ?? null,
        cover_image_url: cover_image_url ?? null,
        video_url: video_url ?? null,
        meta_title: meta_title ?? null,
        meta_description: meta_description ?? null,
        meta_keywords: meta_keywords ?? null,
        is_published: publish,
        published_at: publish ? new Date().toISOString() : null,
      })
      .select("id, title, slug, category, is_published, created_at")
      .single();

    if (error) {
      console.error("[gpt/articles] insert error:", error);
      return res.status(500).json({ error: error.message });
    }

    return res.status(201).json({
      success: true,
      article: data,
      admin_url: `${process.env.SITE_URL ?? ""}/admin`,
    });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : "Internal error" });
  }
});

router.get("/gpt/articles", requireApiKey, async (req: Request, res: Response) => {
  try {
    const supabase = getSupabase();
    const limit = Math.min(20, parseInt(String(req.query.limit ?? "10"), 10));

    const { data, error } = await supabase
      .from("news_posts")
      .select("id, title, slug, category, excerpt, is_published, published_at, created_at")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) return res.status(500).json({ error: error.message });
    return res.json({ articles: data ?? [], count: data?.length ?? 0 });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : "Internal error" });
  }
});

router.put("/gpt/articles/:id", requireApiKey, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body as {
      title?: string;
      content?: string;
      category?: string;
      excerpt?: string;
      cover_image_url?: string;
      video_url?: string;
      meta_title?: string;
      meta_description?: string;
      is_published?: boolean;
    };

    const supabase = getSupabase();

    const payload: Record<string, unknown> = { ...updates, updated_at: new Date().toISOString() };
    if (updates.is_published === true) {
      payload["published_at"] = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from("news_posts")
      .update(payload)
      .eq("id", id)
      .select("id, title, slug, category, is_published, updated_at")
      .single();

    if (error) return res.status(500).json({ error: error.message });
    return res.json({ success: true, article: data });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : "Internal error" });
  }
});

// ── /api/gpt/full-publish ─────────────────────────────────────────────────────
// Used by Custom GPT: receives title, content, summary, category,
// image_prompt, reel_script → saves as published → returns { success, articleId }
router.post("/gpt/full-publish", requireApiKey, async (req: Request, res: Response) => {
  try {
    const {
      title,
      content,
      summary,
      category,
      image_prompt,
      reel_script,
    } = req.body as {
      title?: string;
      content?: string;
      summary?: string;
      category?: string;
      image_prompt?: string;
      reel_script?: string;
    };

    if (!title || !content || !category) {
      return res.status(400).json({ error: "title, content, and category are required" });
    }

    const supabase = getSupabase();
    const slug = makeSlug(title);

    const { data, error } = await supabase
      .from("news_posts")
      .insert({
        title,
        content,
        category,
        slug,
        excerpt: summary ?? null,
        meta_description: image_prompt ? `[image_prompt] ${image_prompt}` : null,
        is_published: true,
        published_at: new Date().toISOString(),
      })
      .select("id, title, slug, category, is_published, created_at")
      .single();

    if (error) {
      console.error("[gpt/full-publish] insert error:", error);
      return res.status(500).json({ error: error.message });
    }

    // Log reel script for future automation (does not block response)
    if (reel_script) {
      console.log(`[gpt/full-publish] reel_script for article ${data.id}:`, reel_script.slice(0, 100));
    }

    return res.status(201).json({
      success: true,
      articleId: data.id,
      slug: data.slug,
      admin_url: `${process.env.SITE_URL ?? ""}/admin`,
    });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : "Internal error" });
  }
});

export default router;
