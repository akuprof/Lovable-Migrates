import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const SITE_URL = window.location.origin;

const OPENAPI_SCHEMA = (siteUrl: string) => JSON.stringify({
  openapi: "3.1.0",
  info: {
    title: "Trichy Insight CMS API",
    description: "Create and manage news articles on Trichy Insight",
    version: "1.0.0",
  },
  servers: [{ url: siteUrl }],
  paths: {
    "/api/gpt/articles": {
      post: {
        operationId: "createArticle",
        summary: "Create a new news article",
        description: "Creates a new Tamil news article in the Trichy Insight CMS. Returns the created article ID and slug.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["title", "content", "category"],
                properties: {
                  title: { type: "string", description: "Article title (Tamil or English)" },
                  content: { type: "string", description: "Full article body in HTML or plain text" },
                  category: {
                    type: "string",
                    description: "News category",
                    enum: ["செய்திகள்", "அரசியல்", "விளையாட்டு", "வணிகம்", "பொழுதுபோக்கு", "சுகாதாரம்", "தொழில்நுட்பம்", "அவசரம்"],
                  },
                  excerpt: { type: "string", description: "Short summary (1-2 sentences)" },
                  cover_image_url: { type: "string", description: "URL of the cover image" },
                  video_url: { type: "string", description: "URL of a video (optional)" },
                  meta_title: { type: "string", description: "SEO title" },
                  meta_description: { type: "string", description: "SEO description" },
                  meta_keywords: {
                    type: "array",
                    items: { type: "string" },
                    description: "SEO keywords list",
                  },
                  is_published: {
                    type: "boolean",
                    description: "Set true to publish immediately, false to save as draft",
                    default: false,
                  },
                  slug: { type: "string", description: "URL slug (auto-generated if not provided)" },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Article created successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean" },
                    article: {
                      type: "object",
                      properties: {
                        id: { type: "string" },
                        title: { type: "string" },
                        slug: { type: "string" },
                        category: { type: "string" },
                        is_published: { type: "boolean" },
                        created_at: { type: "string" },
                      },
                    },
                    admin_url: { type: "string" },
                  },
                },
              },
            },
          },
          "400": { description: "Missing required fields" },
          "401": { description: "Invalid API key" },
          "500": { description: "Server error" },
        },
        security: [{ bearerAuth: [] }],
      },
      get: {
        operationId: "listArticles",
        summary: "List recent articles",
        description: "Returns the most recently created articles (drafts and published).",
        parameters: [
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", default: 10, maximum: 20 },
            description: "Number of articles to return",
          },
        ],
        responses: {
          "200": {
            description: "List of articles",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    articles: { type: "array", items: { type: "object" } },
                    count: { type: "integer" },
                  },
                },
              },
            },
          },
        },
        security: [{ bearerAuth: [] }],
      },
    },
    "/api/gpt/articles/{id}": {
      put: {
        operationId: "updateArticle",
        summary: "Update an existing article",
        description: "Update fields on an existing article by ID. Only provided fields are updated.",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
            description: "Article UUID",
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  content: { type: "string" },
                  category: { type: "string" },
                  excerpt: { type: "string" },
                  cover_image_url: { type: "string" },
                  is_published: { type: "boolean" },
                  meta_title: { type: "string" },
                  meta_description: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Article updated successfully" },
          "401": { description: "Invalid API key" },
          "500": { description: "Server error" },
        },
        security: [{ bearerAuth: [] }],
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        description: "API key set in GPT_API_KEY environment secret",
      },
    },
  },
}, null, 2);

export default function AdminGPTPanel() {
  const [copied, setCopied] = useState<string | null>(null);

  const copy = (text: string, label: string) => {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(label);
      setTimeout(() => setCopied(null), 2000);
    });
  };

  const schema = OPENAPI_SCHEMA(SITE_URL);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Custom GPT Integration</h2>
        <p className="text-muted-foreground text-sm mt-1">
          Connect your "Trichy Insight News Engine" GPT to create articles directly via API.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Endpoint</CardTitle>
          </CardHeader>
          <CardContent>
            <code className="text-xs break-all">{SITE_URL}/api/gpt/articles</code>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Authentication</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant="secondary">Bearer Token</Badge>
            <p className="text-xs text-muted-foreground mt-1">Set <code>GPT_API_KEY</code> secret in Replit</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Operations</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1">
            <Badge>Create article</Badge>
            <Badge>List articles</Badge>
            <Badge>Update article</Badge>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Setup Steps</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">1</div>
            <div>
              <p className="font-medium">Set your API key secret</p>
              <p className="text-muted-foreground">Go to Replit Secrets and add <code className="bg-muted px-1 rounded">GPT_API_KEY</code> with a strong random value. Also add <code className="bg-muted px-1 rounded">SUPABASE_SERVICE_ROLE_KEY</code> from your Supabase dashboard → Settings → API.</p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">2</div>
            <div>
              <p className="font-medium">Open your Custom GPT editor</p>
              <p className="text-muted-foreground">Go to chatgpt.com/gpts/editor → your GPT → "Add actions"</p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">3</div>
            <div>
              <p className="font-medium">Set Authentication → Bearer Token</p>
              <p className="text-muted-foreground">In the Actions dialog, set Authentication to "API Key" → Auth Type: "Bearer" → paste your <code className="bg-muted px-1 rounded">GPT_API_KEY</code> value.</p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">4</div>
            <div>
              <p className="font-medium">Paste the OpenAPI schema below</p>
              <p className="text-muted-foreground">Copy the schema and paste it into the Schema field in your GPT's Actions panel.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">OpenAPI Schema</CardTitle>
            <Button
              size="sm"
              variant="outline"
              onClick={() => copy(schema, "schema")}
            >
              {copied === "schema" ? "✓ Copied!" : "Copy Schema"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">Paste this into the "Schema" field in Custom GPT → Add actions</p>
        </CardHeader>
        <CardContent>
          <pre className="bg-muted rounded-lg p-4 text-xs overflow-auto max-h-80 select-all">
            {schema}
          </pre>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Test the API</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">Run this in your terminal to verify the endpoint is working:</p>
          <pre className="bg-muted rounded-lg p-3 text-xs overflow-auto">
{`curl -X POST ${SITE_URL}/api/gpt/articles \\
  -H "Authorization: Bearer YOUR_GPT_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "title": "Test Article",
    "content": "This is a test article body.",
    "category": "செய்திகள்",
    "excerpt": "Short summary.",
    "is_published": false
  }'`}
          </pre>
          <Button
            size="sm"
            variant="outline"
            onClick={() => copy(`curl -X POST ${SITE_URL}/api/gpt/articles -H "Authorization: Bearer YOUR_GPT_API_KEY" -H "Content-Type: application/json" -d '{"title":"Test","content":"Body","category":"செய்திகள்","is_published":false}'`, "curl")}
          >
            {copied === "curl" ? "✓ Copied!" : "Copy cURL"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
