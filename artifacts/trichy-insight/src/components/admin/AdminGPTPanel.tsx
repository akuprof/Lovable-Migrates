import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const SITE_URL = window.location.origin;

const FULL_PUBLISH_SCHEMA = (siteUrl: string) => JSON.stringify({
  openapi: "3.1.0",
  info: {
    title: "Trichy Insight CMS API",
    description: "Publish Tamil news articles directly from Custom GPT to Trichy Insight",
    version: "2.0.0",
  },
  servers: [{ url: siteUrl }],
  paths: {
    "/api/gpt/full-publish": {
      post: {
        operationId: "fullPublish",
        summary: "Publish a complete news article",
        description: "Save and immediately publish a Tamil news article. Accepts title, content, summary, category, image_prompt, and reel_script.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["title", "content", "category"],
                properties: {
                  title: { type: "string", description: "Tamil article headline" },
                  content: { type: "string", description: "Full Tamil article body (300+ words)" },
                  summary: { type: "string", description: "2-3 sentence Tamil summary for social media" },
                  category: {
                    type: "string",
                    description: "Tamil category",
                    enum: ["விபத்து", "குற்றம்", "அரசியல்", "அவசரம்", "பொது"],
                  },
                  image_prompt: { type: "string", description: "DALL-E image prompt for news poster (9:16 black-gold)" },
                  reel_script: { type: "string", description: "20-30 second spoken Tamil script for Reels" },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Article published successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean" },
                    articleId: { type: "string" },
                    slug: { type: "string" },
                    admin_url: { type: "string" },
                  },
                },
              },
            },
          },
          "400": { description: "Missing required fields (title, content, or category)" },
          "401": { description: "Invalid or missing API key" },
          "500": { description: "Server error" },
        },
        security: [{ bearerAuth: [] }],
      },
    },
    "/api/gpt/articles": {
      post: {
        operationId: "createArticle",
        summary: "Create article (advanced, with draft option)",
        description: "Create an article with full control. Use full-publish for simpler one-step publishing.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["title", "content", "category"],
                properties: {
                  title: { type: "string" },
                  content: { type: "string" },
                  category: { type: "string" },
                  excerpt: { type: "string" },
                  cover_image_url: { type: "string" },
                  meta_title: { type: "string" },
                  meta_description: { type: "string" },
                  meta_keywords: { type: "array", items: { type: "string" } },
                  is_published: { type: "boolean", default: false },
                  slug: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Article created" },
          "401": { description: "Invalid API key" },
        },
        security: [{ bearerAuth: [] }],
      },
      get: {
        operationId: "listArticles",
        summary: "List recent articles",
        parameters: [{ name: "limit", in: "query", schema: { type: "integer", default: 10, maximum: 20 } }],
        responses: { "200": { description: "List of articles" } },
        security: [{ bearerAuth: [] }],
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        description: "Use the GPT_API_KEY secret value as your Bearer token",
      },
    },
  },
}, null, 2);

const CURL_FULL_PUBLISH = (siteUrl: string) =>
  `curl -X POST ${siteUrl}/api/gpt/full-publish \\
  -H "Authorization: Bearer YOUR_GPT_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "title": "Test News",
    "content": "Test content body here.",
    "summary": "Test summary",
    "category": "பொது",
    "image_prompt": "Black-gold 9:16 poster with test scene",
    "reel_script": "திருச்சியில் இப்போ நடந்த சம்பவம்..."
  }'`;

export default function AdminGPTPanel() {
  const [copied, setCopied] = useState<string | null>(null);

  const copy = (text: string, label: string) => {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(label);
      setTimeout(() => setCopied(null), 2000);
    });
  };

  const schema = FULL_PUBLISH_SCHEMA(SITE_URL);
  const curlCmd = CURL_FULL_PUBLISH(SITE_URL);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Custom GPT Integration</h2>
        <p className="text-muted-foreground text-sm mt-1">
          Connect your Custom GPT to publish Tamil news articles directly to the CMS.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Primary Endpoint</CardTitle>
          </CardHeader>
          <CardContent>
            <code className="text-xs break-all font-semibold">{SITE_URL}/api/gpt/full-publish</code>
            <Badge className="mt-2 block w-fit" variant="default">POST</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Authentication</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant="secondary">Bearer Token</Badge>
            <p className="text-xs text-muted-foreground mt-1">Set <code className="bg-muted px-1 rounded">GPT_API_KEY</code> in Replit Secrets</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Input Fields</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1">
            {["title", "content", "summary", "category", "image_prompt", "reel_script"].map(f => (
              <Badge key={f} variant="outline" className="text-xs">{f}</Badge>
            ))}
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="setup">
        <TabsList>
          <TabsTrigger value="setup">Setup Guide</TabsTrigger>
          <TabsTrigger value="schema">OpenAPI Schema</TabsTrigger>
          <TabsTrigger value="test">Test cURL</TabsTrigger>
          <TabsTrigger value="flow">Full Flow</TabsTrigger>
        </TabsList>

        <TabsContent value="setup">
          <Card>
            <CardContent className="space-y-4 pt-4 text-sm">
              {[
                {
                  step: 1,
                  title: "Set Replit Secrets",
                  desc: <>Add <code className="bg-muted px-1 rounded">GPT_API_KEY</code> (any strong random string you choose) and <code className="bg-muted px-1 rounded">SUPABASE_SERVICE_ROLE_KEY</code> (from Supabase → Settings → API) in Replit Secrets, then restart the API server.</>,
                },
                {
                  step: 2,
                  title: "Open your Custom GPT editor",
                  desc: "Go to chatgpt.com → My GPTs → your GPT → Edit → Configure → Add actions.",
                },
                {
                  step: 3,
                  title: "Authentication → Bearer Token",
                  desc: <>Set Authentication to <strong>API Key</strong>, Auth type: <strong>Bearer</strong>, and paste your <code className="bg-muted px-1 rounded">GPT_API_KEY</code> value.</>,
                },
                {
                  step: 4,
                  title: "Paste the OpenAPI Schema",
                  desc: "Click the Schema tab above, copy the schema, and paste it into the Schema field in the Actions panel.",
                },
                {
                  step: 5,
                  title: "Test with cURL",
                  desc: "Use the Test tab above to run a quick curl command and verify 201 response with success: true.",
                },
              ].map(({ step, title, desc }) => (
                <div key={step} className="flex gap-3">
                  <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">{step}</div>
                  <div>
                    <p className="font-medium">{title}</p>
                    <p className="text-muted-foreground">{desc}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="schema">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">OpenAPI Schema</CardTitle>
                <Button size="sm" variant="outline" onClick={() => copy(schema, "schema")}>
                  {copied === "schema" ? "✓ Copied!" : "Copy Schema"}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Paste this into Custom GPT → Add actions → Schema field</p>
            </CardHeader>
            <CardContent>
              <pre className="bg-muted rounded-lg p-4 text-xs overflow-auto max-h-96 select-all whitespace-pre-wrap">
                {schema}
              </pre>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="test">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Test with cURL</CardTitle>
                <Button size="sm" variant="outline" onClick={() => copy(curlCmd, "curl")}>
                  {copied === "curl" ? "✓ Copied!" : "Copy cURL"}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Run this in your terminal — expect HTTP 201 with <code>{"{ success: true, articleId: \"...\" }"}</code></p>
            </CardHeader>
            <CardContent>
              <pre className="bg-muted rounded-lg p-4 text-xs overflow-auto select-all whitespace-pre-wrap">
                {curlCmd}
              </pre>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="flow">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Full Automation Flow</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-3">
              <p className="text-muted-foreground">Your Custom GPT should follow this flow:</p>
              <div className="space-y-2">
                {[
                  { icon: "1️⃣", label: "Cron / trigger", desc: "GPT fetches or receives a news tip / URL" },
                  { icon: "2️⃣", label: "GPT generates JSON", desc: "Outputs strict JSON with title, content, summary, category, image_prompt, reel_script" },
                  { icon: "3️⃣", label: "POST /api/gpt/full-publish", desc: "Sends JSON to this CMS with Bearer token — article saved as PUBLISHED" },
                  { icon: "4️⃣", label: "CMS returns articleId", desc: "Response: { success: true, articleId, slug, admin_url }" },
                  { icon: "5️⃣", label: "Poster & Reel (future)", desc: "image_prompt and reel_script are stored for automated poster/reel generation" },
                ].map(({ icon, label, desc }) => (
                  <div key={label} className="flex gap-3 p-3 rounded-lg bg-muted/50">
                    <span className="text-lg">{icon}</span>
                    <div>
                      <p className="font-medium">{label}</p>
                      <p className="text-muted-foreground text-xs">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 p-3 rounded-lg border border-yellow-500/30 bg-yellow-500/5 text-xs">
                <strong>⚠ Common mistakes:</strong>
                <ul className="mt-1 space-y-1 text-muted-foreground list-disc list-inside">
                  <li>GPT sending extra text outside JSON (causes parse errors)</li>
                  <li>API key mismatch between Replit secret and GPT Bearer token → 401</li>
                  <li>Missing required fields (title, content, category) → 400</li>
                  <li>Wrong endpoint URL — must use <code>/api/gpt/full-publish</code></li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
