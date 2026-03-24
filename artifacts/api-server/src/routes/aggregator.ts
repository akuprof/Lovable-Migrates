import { Router } from "express";
import { createClient } from "@supabase/supabase-js";

const router = Router();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || "",
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || ""
);

const TAMIL_RSS_SOURCES = [
  { name: "Dinamalar",         url: "https://www.dinamalar.com/rss/news.xml",                 category: "செய்திகள்" },
  { name: "Dinamani",          url: "https://www.dinamani.com/latest-news?rss=1",               category: "செய்திகள்" },
  { name: "OneIndia Tamil",    url: "https://tamil.oneindia.com/rss/tamil-news.xml",            category: "தேசியம்"   },
  { name: "Vikatan",           url: "https://www.vikatan.com/feed",                              category: "பொது"      },
  { name: "Puthiya Thalaimurai", url: "https://puthiyathalaimurai.com/feed/",                   category: "செய்திகள்" },
  { name: "Maalaimalar",       url: "https://www.maalaimalar.com/rss/news.xml",                 category: "செய்திகள்" },
  { name: "Tamil Murasu",      url: "https://www.tamilmurasu.com.sg/feed",                      category: "சர்வதேசம்" },
];

interface RssItem {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  source: string;
  category: string;
}

function extractTag(xml: string, tag: string): string {
  const cdataMatch = new RegExp(`<${tag}[^>]*>\\s*<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>\\s*<\\/${tag}>`, "i").exec(xml);
  if (cdataMatch) return cdataMatch[1].trim();
  const plain = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i").exec(xml);
  return plain ? plain[1].replace(/<[^>]+>/g, "").trim() : "";
}

function parseItems(xml: string, source: string, category: string): RssItem[] {
  const items: RssItem[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;
  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    items.push({
      title:       extractTag(block, "title"),
      link:        extractTag(block, "link"),
      description: extractTag(block, "description").slice(0, 500),
      pubDate:     extractTag(block, "pubDate"),
      source,
      category,
    });
  }
  return items.filter((i) => i.title && i.link);
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim()
    .slice(0, 80) + "-" + Date.now().toString(36);
}

async function requireAuth(req: import("express").Request, res: import("express").Response): Promise<boolean> {
  const authHeader = req.headers["authorization"];
  const configuredSecret = process.env.AGGREGATOR_SECRET;

  if (configuredSecret) {
    const incomingSecret = req.headers["x-aggregator-secret"];
    if (incomingSecret !== configuredSecret) {
      res.status(401).json({ error: "Unauthorized — invalid aggregator secret" });
      return false;
    }
    return true;
  }

  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) {
      res.status(401).json({ error: "Unauthorized — invalid session token" });
      return false;
    }
    return true;
  }

  console.warn("[aggregator] Request received without auth — set AGGREGATOR_SECRET env var");
  return true;
}

router.get("/aggregator/sources", (_req, res) => {
  return res.json({ sources: TAMIL_RSS_SOURCES });
});

router.post("/aggregator/fetch", async (req, res) => {
  const authorized = await requireAuth(req, res);
  if (!authorized) return;

  const { sourceUrls } = req.body as { sourceUrls?: string[] };

  const sourcesToFetch = sourceUrls
    ? TAMIL_RSS_SOURCES.filter((s) => sourceUrls.includes(s.url))
    : TAMIL_RSS_SOURCES;

  const results: { source: string; fetched: number; saved: number; errors: string[] }[] = [];

  for (const source of sourcesToFetch) {
    const result = { source: source.name, fetched: 0, saved: 0, errors: [] as string[] };
    try {
      const response = await fetch(source.url, {
        headers: { "User-Agent": "TrichyInsight-Aggregator/1.0" },
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        result.errors.push(`HTTP ${response.status}`);
        results.push(result);
        continue;
      }

      const xml = await response.text();
      const items = parseItems(xml, source.name, source.category);
      result.fetched = items.length;

      for (const item of items.slice(0, 10)) {
        const slug = slugify(item.title);

        // Skip if similar title already exists
        const { data: existing } = await supabase
          .from("news_posts")
          .select("id")
          .ilike("title", `%${item.title.slice(0, 40)}%`)
          .limit(1);

        if (existing && existing.length > 0) continue;

        const content = [
          `**மூலம்:** [${item.source}](${item.link})`,
          "",
          item.description || item.title,
          "",
          `*இந்த செய்தி ${item.source} இலிருந்து தொகுக்கப்பட்டது. [முழு செய்தி படிக்க இங்கே கிளிக் செய்யவும்](${item.link})*`,
        ].join("\n");

        const { error } = await supabase.from("news_posts").insert({
          title: item.title,
          slug,
          category: item.category,
          excerpt: item.description.slice(0, 200) || item.title,
          content,
          is_published: false,
          cover_image_url: null,
          meta_title: item.title,
          meta_description: item.description.slice(0, 160) || item.title,
        });

        if (error) {
          result.errors.push(error.message);
        } else {
          result.saved++;
        }
      }
    } catch (err) {
      result.errors.push(String(err));
    }
    results.push(result);
  }

  const totalSaved = results.reduce((s, r) => s + r.saved, 0);
  return res.json({ ok: true, totalSaved, results });
});

export default router;
