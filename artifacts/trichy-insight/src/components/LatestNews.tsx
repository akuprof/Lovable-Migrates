import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Clock } from "lucide-react";
import NewsCard from "./NewsCard";
import strayDogs from "@/assets/stray-dogs-uraiyur.png";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type NewsPost = Tables<"news_posts"> & { video_url?: string | null };

const PAGE_SIZE = 20;

const formatTimeAgoTa = (dateString: string) => {
  const publishedDate = new Date(dateString);
  const diffMs = Date.now() - publishedDate.getTime();
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diffMs < hour) {
    const mins = Math.max(1, Math.floor(diffMs / minute));
    return `${mins} நிமிடம் முன்பு`;
  }
  if (diffMs < day) {
    const hours = Math.floor(diffMs / hour);
    return `${hours} மணி முன்பு`;
  }
  const days = Math.floor(diffMs / day);
  return `${days} நாள் முன்பு`;
};

const LatestNews = () => {
  const { toast } = useToast();
  const [posts, setPosts] = useState<NewsPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const fetchPublishedPosts = async ({ offset, append }: { offset: number; append: boolean }) => {
    const { data, error } = await supabase
      .from("news_posts")
      .select("*")
      .eq("is_published", true)
      .order("published_at", { ascending: false, nullsFirst: false })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) {
      toast({ title: "செய்திகள் ஏற்ற முடியவில்லை", description: error.message, variant: "destructive" });
      return;
    }

    const nextPosts = (data as NewsPost[]) || [];
    setPosts((prev) => (append ? [...prev, ...nextPosts] : nextPosts));
    setHasMore(nextPosts.length === PAGE_SIZE);
  };

  useEffect(() => {
    const loadInitialPosts = async () => {
      await fetchPublishedPosts({ offset: 0, append: false });
      setLoading(false);
    };
    void loadInitialPosts();
  }, [toast]);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    await fetchPublishedPosts({ offset: posts.length, append: true });
    setLoadingMore(false);
  };

  const mappedItems = useMemo(
    () =>
      posts.map((post, index) => ({
        id: post.id,
        category: post.category,
        title: post.title,
        excerpt: post.excerpt || "",
        time: formatTimeAgoTa(post.published_at || post.created_at),
        views: "—",
        imageUrl: post.cover_image_url || (!post.video_url && index === 0 ? strayDogs : undefined),
        videoUrl: post.video_url || undefined,
        link: `/news/${post.slug}`,
      })),
    [posts],
  );

  const featured = mappedItems.slice(0, 2);
  const secondary = mappedItems.slice(2, 8);
  const ticker = mappedItems.slice(8);

  return (
    <section id="latest" className="container py-10">
      <div className="mb-6 flex items-center gap-3">
        <div className="h-8 w-1 bg-primary" />
        <h2 className="font-heading text-3xl uppercase">சமீபத்திய செய்திகள்</h2>
      </div>

      {loading ? (
        <div className="border border-border bg-card p-6 text-sm text-muted-foreground">
          செய்திகள் ஏற்றப்படுகிறது...
        </div>
      ) : mappedItems.length === 0 ? (
        <div className="border border-border bg-card p-6 text-sm text-muted-foreground">
          வெளியிடப்பட்ட செய்திகள் இன்னும் இல்லை.
        </div>
      ) : (
        <>
          {/* ── Top: 2 featured + sidebar ── */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-2">
              {featured.map((item, i) => (
                <NewsCard key={i} {...item} featured />
              ))}
            </div>

            {/* Compact right sidebar */}
            <div className="border border-border bg-card">
              <h3 className="px-4 py-2.5 border-b border-border font-heading text-xs uppercase tracking-wider text-primary bg-muted/40">
                மேலும் செய்திகள்
              </h3>
              <div className="divide-y divide-border">
                {mappedItems.slice(2, 10).map((item) => (
                  <Link
                    key={item.id}
                    to={item.link}
                    className="flex gap-3 p-3 hover:bg-muted/30 transition-colors group"
                  >
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-16 h-12 object-cover shrink-0"
                        loading="lazy"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs text-primary font-heading uppercase leading-none mb-1 truncate">
                        {item.category}
                      </p>
                      <p className="text-sm font-medium leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                        {item.title}
                      </p>
                      <span className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                        <Clock className="h-3 w-3" /> {item.time}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* ── Second row: 6-column compact grid ── */}
          {secondary.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-5 w-0.5 bg-primary" />
                <h3 className="font-heading text-sm uppercase tracking-wider text-muted-foreground">
                  மேலும் செய்திகள்
                </h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {secondary.map((item) => (
                  <Link
                    key={item.id}
                    to={item.link}
                    className="group flex flex-col border border-border bg-card hover:border-primary transition-all"
                  >
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-24 object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-24 bg-muted flex items-center justify-center">
                        <span className="text-xs text-muted-foreground">No image</span>
                      </div>
                    )}
                    <div className="p-2 flex-1 flex flex-col">
                      <Badge variant="outline" className="text-[10px] px-1 py-0 self-start mb-1 font-heading uppercase truncate max-w-full">
                        {item.category.slice(0, 18)}
                      </Badge>
                      <p className="text-xs font-medium leading-snug line-clamp-3 group-hover:text-primary transition-colors">
                        {item.title}
                      </p>
                      <span className="text-[10px] text-muted-foreground mt-auto pt-1">{item.time}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* ── Ticker list: remaining articles ── */}
          {ticker.length > 0 && (
            <div className="mt-6 border border-border bg-card">
              <h3 className="px-4 py-2 border-b border-border font-heading text-xs uppercase tracking-wider text-primary bg-muted/40">
                அனைத்து செய்திகள்
              </h3>
              <div className="divide-y divide-border">
                {ticker.map((item) => (
                  <Link
                    key={item.id}
                    to={item.link}
                    className="flex items-center gap-4 px-4 py-2.5 hover:bg-muted/30 transition-colors group"
                  >
                    <span className="text-xs text-primary font-heading uppercase shrink-0 w-24 truncate">
                      {item.category.split("/")[0].trim()}
                    </span>
                    <span className="text-sm font-medium flex-1 line-clamp-1 group-hover:text-primary transition-colors">
                      {item.title}
                    </span>
                    <span className="text-xs text-muted-foreground shrink-0 flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {item.time}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {hasMore && (
            <div className="mt-6 flex justify-center">
              <Button variant="outline" onClick={handleLoadMore} disabled={loadingMore}>
                {loadingMore ? "ஏற்றுகிறது..." : "மேலும் செய்திகள் →"}
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default LatestNews;
