import { useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Film, Copy, ExternalLink, Send, ImagePlay, Clapperboard } from "lucide-react";
import { loadDirectChannels } from "@/lib/channel-publish";

export interface ReelArticle {
  id: string;
  title: string;
  excerpt: string | null;
  cover_image_url: string | null;
  category: string;
  slug: string;
}

interface Props {
  article: ReelArticle | null;
  onClose: () => void;
}

const REEL_APP = "https://trichyinsightnews.replit.app";

function buildReelUrl(article: ReelArticle) {
  const params = new URLSearchParams({
    title: article.title,
    image: article.cover_image_url ?? "",
    excerpt: article.excerpt ?? "",
    category: article.category,
    slug: article.slug,
    source: "trichyinsight",
  });
  return `${REEL_APP}/?${params.toString()}`;
}

function buildCaption(article: ReelArticle) {
  const excerpt = article.excerpt?.trim() ? `\n\n${article.excerpt.trim()}` : "";
  return `${article.title}${excerpt}\n\n#திருச்சி #TrichyInsight #TamilNews #Trichy #தமிழ்செய்திகள்`;
}

export default function AdminReelCreator({ article, onClose }: Props) {
  const { toast } = useToast();
  const [caption, setCaption] = useState(article ? buildCaption(article) : "");
  const [posting, setPosting] = useState(false);

  if (!article) return null;

  const reelUrl = buildReelUrl(article);
  const imageUrl = article.cover_image_url ?? "";

  const handleCopyCaption = () => {
    void navigator.clipboard.writeText(caption).then(() => {
      toast({ title: "Caption copied!" });
    });
  };

  const handleOpenExternal = () => {
    window.open(reelUrl, "_blank");
  };

  const handlePostInstagram = async () => {
    if (!imageUrl) {
      toast({
        title: "No cover image",
        description: "Add a cover image to this article before posting.",
        variant: "destructive",
      });
      return;
    }
    setPosting(true);
    try {
      const channels = loadDirectChannels();
      if (!channels.instagram.enabled) {
        toast({
          title: "Instagram not configured",
          description: "Enable Instagram in the Channels tab first.",
          variant: "destructive",
        });
        return;
      }

      const body = {
        article: {
          id: article.id,
          title: article.title,
          slug: article.slug,
          category: article.category,
          excerpt: caption,
          cover_image_url: imageUrl,
        },
        siteUrl: window.location.origin + import.meta.env.BASE_URL,
        instagram: channels.instagram,
      };

      const res = await fetch("/api/social/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = (await res.json()) as {
        results?: { instagram?: { success: boolean; error?: string } | null };
      };

      if (data.results?.instagram?.success) {
        toast({ title: "Posted to Instagram!" });
      } else {
        throw new Error(data.results?.instagram?.error ?? `Server error ${res.status}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast({ title: "Instagram post failed", description: msg, variant: "destructive" });
    } finally {
      setPosting(false);
    }
  };

  return (
    <Dialog open={!!article} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-5xl w-full h-[90vh] flex flex-col gap-0 p-0 overflow-hidden">

        {/* Header */}
        <DialogHeader className="px-6 pt-5 pb-3 border-b shrink-0">
          <DialogTitle className="flex items-center gap-2 font-heading uppercase text-base">
            <Clapperboard className="h-4 w-4 text-primary" />
            Create Reel
            <span className="font-normal text-muted-foreground text-sm truncate max-w-sm ml-1">
              — {article.title}
            </span>
          </DialogTitle>
        </DialogHeader>

        {/* Body */}
        <div className="flex flex-1 overflow-hidden min-h-0">

          {/* ── Left: Card preview + caption ── */}
          <div className="w-60 shrink-0 flex flex-col border-r bg-muted/20">

            {/* 9:16 portrait reel card */}
            <div className="p-3 shrink-0">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-2">
                Card Preview
              </p>
              <div
                className="relative rounded-xl overflow-hidden bg-black shadow-lg"
                style={{ aspectRatio: "9/16" }}
              >
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={article.title}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/60 to-black flex items-center justify-center">
                    <ImagePlay className="h-10 w-10 text-white/30" />
                  </div>
                )}

                {/* Gradient */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-black/10" />

                {/* Category badge */}
                <div className="absolute top-2.5 left-2.5">
                  <Badge className="bg-primary text-primary-foreground text-[8px] px-1.5 py-0.5 h-auto leading-tight">
                    {article.category}
                  </Badge>
                </div>

                {/* Bottom text */}
                <div className="absolute bottom-0 left-0 right-0 p-3 space-y-1">
                  <p
                    className="text-white font-bold text-[11px] leading-snug line-clamp-4"
                    style={{ fontFamily: "Noto Sans Tamil, sans-serif" }}
                  >
                    {article.title}
                  </p>
                  <div className="flex items-center gap-1 pt-0.5">
                    <div className="h-3 w-3 rounded-full bg-primary flex items-center justify-center">
                      <Film className="h-1.5 w-1.5 text-white" />
                    </div>
                    <span className="text-white/60 text-[8px] font-bold tracking-widest">
                      TRICHY INSIGHT
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Caption editor */}
            <div className="flex flex-col flex-1 px-3 pb-3 min-h-0 gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Caption
              </p>
              <Textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="flex-1 text-xs resize-none min-h-0"
                placeholder="Write caption..."
              />
              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 text-xs h-8 gap-1"
                  onClick={handleCopyCaption}
                >
                  <Copy className="h-3 w-3" /> Copy
                </Button>
                <Button
                  size="sm"
                  className="flex-1 text-xs h-8 gap-1 bg-gradient-to-r from-purple-600 to-pink-500 hover:from-purple-700 hover:to-pink-600 text-white border-0"
                  onClick={() => void handlePostInstagram()}
                  disabled={posting}
                >
                  <Send className="h-3 w-3" />
                  {posting ? "Posting…" : "Instagram"}
                </Button>
              </div>
            </div>
          </div>

          {/* ── Right: Embedded reel creator ── */}
          <div className="flex-1 flex flex-col min-w-0">
            <Tabs defaultValue="creator" className="flex-1 flex flex-col min-h-0">
              <div className="px-4 pt-3 pb-0 border-b shrink-0">
                <TabsList className="h-8">
                  <TabsTrigger value="creator" className="text-xs h-7 gap-1.5">
                    <Clapperboard className="h-3 w-3" /> Reel Creator
                  </TabsTrigger>
                  <TabsTrigger value="tips" className="text-xs h-7 gap-1.5">
                    <Film className="h-3 w-3" /> Tips
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Embedded reel creator app */}
              <TabsContent value="creator" className="flex-1 flex flex-col m-0 p-0 min-h-0">
                <div className="flex items-center justify-between px-4 py-2 bg-muted/40 border-b shrink-0">
                  <span className="text-[10px] text-muted-foreground truncate">
                    {REEL_APP} · article data auto-filled via URL
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs gap-1 shrink-0 ml-2"
                    onClick={handleOpenExternal}
                  >
                    <ExternalLink className="h-3 w-3" /> Open
                  </Button>
                </div>
                <iframe
                  src={reelUrl}
                  title="Reel Creator"
                  className="flex-1 w-full border-0"
                  allow="clipboard-write; camera; microphone"
                  sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-modals allow-downloads"
                />
              </TabsContent>

              {/* Tips */}
              <TabsContent value="tips" className="m-0 p-6 overflow-y-auto">
                <div className="space-y-5 text-sm max-w-lg">
                  <div>
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <Film className="h-4 w-4 text-primary" /> Reel Best Practices
                    </h3>
                    <ul className="text-muted-foreground space-y-1.5 list-disc list-inside text-xs leading-relaxed">
                      <li>9:16 portrait orientation — 1080 × 1920 px ideal</li>
                      <li>Hook viewers in the first 3 seconds with strong visuals</li>
                      <li>Use Tamil text overlay for local audience reach</li>
                      <li>Keep duration 15–60 seconds for best algorithm boost</li>
                      <li>Add trending audio for extra reach</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Caption Tips</h3>
                    <ul className="text-muted-foreground space-y-1.5 list-disc list-inside text-xs leading-relaxed">
                      <li>Lead with the headline — many viewers only read the first line</li>
                      <li>Add 5–10 hashtags (Tamil + English mix)</li>
                      <li>End with a CTA: "Full story — link in bio"</li>
                      <li>Tag relevant local accounts for wider reach</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Instagram Button</h3>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      The <strong>Instagram</strong> button posts the article's cover image as an
                      Instagram feed post using the caption on the left. For video reels, export
                      from the Reel Creator above and upload directly via the Instagram app.
                    </p>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>

        </div>
      </DialogContent>
    </Dialog>
  );
}
