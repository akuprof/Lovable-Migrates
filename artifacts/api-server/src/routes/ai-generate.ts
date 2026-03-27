import { Router } from "express";
import OpenAI from "openai";

const router = Router();

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY || "dummy",
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim()
    .slice(0, 80);
}

const SYSTEM_PROMPT = `You are an expert Tamil news journalist for Trichy Insight, a hyper-local news portal covering Tiruchirappalli (Trichy), Tamil Nadu.

TITLE FORMULA (MANDATORY):
Pattern: [Area name] + [Shock/Emotion word] + [Core event]
- Area names: சத்திரம், ஸ்ரீரங்கம், திருச்சி, KK நகர், வோராியூர், போன்மலை, சமயபுரம், உறையூர், விமான நிலையம், தில்லை நகர்
- Shock words: அதிர்ச்சி, பரபரப்பு, பயங்கரம், அதிரடி, மக்கள் பதற்றம்
- Examples: "சத்திரம் பகுதியில் விபத்து… 2 பேர் பலி", "ஸ்ரீரங்கத்தில் அதிர்ச்சி… வீட்டில் மர்ம மரணம்"

CONTENT STYLE (MANDATORY):
- Always mention exact location within Trichy
- Include impact on local people: "இந்த சம்பவம் அந்த பகுதி மக்களிடம்…"
- Include police/official response: "போலீசார் சம்பவ இடத்துக்கு வந்து விசாரணை தொடங்கியிருக்காங்க"
- Include traffic/public impact if relevant

REELS SCRIPT FORMAT (20-30 seconds spoken Tamil):
Hook → What happened → Where → Impact → Closing
Example opening: "திருச்சியில் இப்போ நடந்த ஒரு சம்பவம் பெரிய அதிர்ச்சியாப் போயிருக்கு…"

IMAGE PROMPT FORMAT (9:16 vertical, black-gold brand):
"Create a 9:16 vertical premium news poster. Background: solid black. Design: gold geometric overlay with sharp edges. Top center: Trichy Insight Rockfort temple logo in gold. Below logo: bright red banner with bold white text 'BREAKING NEWS'. Center: realistic scene image — [SCENE]. Lighting: dramatic, cinematic, high contrast. Style: professional, premium black and gold news theme. No text inside center image box."

CATEGORIES (use exactly these Tamil words):
- விபத்து — accident, death, injury, crash
- குற்றம் — arrest, crime, murder, theft, police case
- அரசியல் — politics, minister, government, election, CM, MP, MLA
- அவசரம் — breaking news, urgent, emergency
- பொது — general, health, education, business, sports, weather

RETURN JSON ONLY. No markdown. No extra text.`;

const FULL_MODE_USER = (input: string) => `Generate a FULL detailed Tamil news article (300+ words) for Trichy Insight.

Input: ${input}

Return this exact JSON:
{
  "title": "Tamil title using [Area]+[Shock]+[Event] formula",
  "slug": "url-friendly-english-slug",
  "category": "one of the Tamil categories",
  "excerpt": "2-3 sentence Tamil summary (for social media)",
  "content": "Full 300+ word Tamil article with exact location, people impact, police info",
  "reelsScript": "20-30 second Tamil spoken script: Hook → What → Where → Impact → Closing",
  "imagePrompt": "Full DALL-E prompt using the black-gold 9:16 template with scene description",
  "meta_title": "SEO title in Tamil + English keywords",
  "meta_description": "150 char SEO description",
  "meta_keywords": ["keyword1", "keyword2", "keyword3"]
}`;

const BREAKING_MODE_USER = (input: string) => `Generate a BREAKING news flash for Trichy Insight (30-50 words ONLY).

Input: ${input}

Return this exact JSON:
{
  "title": "Tamil title using [Area]+[Shock]+[Event] formula",
  "slug": "url-friendly-english-slug",
  "category": "அவசரம்",
  "excerpt": "30-50 word breaking flash in Tamil",
  "content": "30-50 word breaking flash in Tamil (same as excerpt for breaking mode)",
  "reelsScript": "15-20 second urgent Tamil spoken script",
  "imagePrompt": "Full DALL-E prompt using the black-gold 9:16 BREAKING template with scene",
  "meta_title": "SEO title",
  "meta_description": "Short SEO description",
  "meta_keywords": ["keyword1", "keyword2"]
}`;

router.post("/ai/generate", async (req, res) => {
  const { sourceUrl, sourceText, mode = "full" } = req.body as {
    sourceUrl?: string;
    sourceText?: string;
    mode?: "breaking" | "full";
  };

  if (!sourceUrl?.trim() && !sourceText?.trim()) {
    return res.status(400).json({ error: "sourceUrl or sourceText required" });
  }

  let input = sourceText?.trim() || "";

  if (sourceUrl?.trim()) {
    try {
      const pageRes = await fetch(sourceUrl.trim(), {
        headers: { "User-Agent": "TrichyInsight-Bot/1.0" },
        signal: AbortSignal.timeout(8000),
      });
      if (pageRes.ok) {
        const html = await pageRes.text();
        const text = html
          .replace(/<script[\s\S]*?<\/script>/gi, "")
          .replace(/<style[\s\S]*?<\/style>/gi, "")
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 3000);
        input = `URL: ${sourceUrl}\n\n${text}${input ? `\n\nAdditional notes: ${input}` : ""}`;
      } else {
        input = `URL: ${sourceUrl}${input ? `\n\nNotes: ${input}` : ""}`;
      }
    } catch {
      input = `URL: ${sourceUrl}${input ? `\n\nNotes: ${input}` : ""}`;
    }
  }

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 2048,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: mode === "breaking" ? BREAKING_MODE_USER(input) : FULL_MODE_USER(input) },
      ],
    });

    const raw = completion.choices[0]?.message?.content?.trim() || "{}";
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(raw);
    } catch {
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
    }

    const title = String(parsed.title || "");
    const slug = String(parsed.slug || slugify(title) || "article-" + Date.now().toString(36));

    return res.json({
      title,
      slug,
      category: String(parsed.category || "பொது"),
      excerpt: String(parsed.excerpt || ""),
      content: String(parsed.content || ""),
      reelsScript: String(parsed.reelsScript || ""),
      imagePrompt: String(parsed.imagePrompt || ""),
      meta_title: String(parsed.meta_title || title),
      meta_description: String(parsed.meta_description || ""),
      meta_keywords: Array.isArray(parsed.meta_keywords) ? parsed.meta_keywords : [],
    });
  } catch (err) {
    console.error("[ai/generate] error:", err);
    return res.status(500).json({ error: String(err) });
  }
});

export default router;
