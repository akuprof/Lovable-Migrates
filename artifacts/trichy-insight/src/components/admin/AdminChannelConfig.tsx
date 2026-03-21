import { useEffect, useState } from "react";
import { ExternalLink, Globe, MessageCircle, Save, Send, Twitter, Facebook } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

type ChannelConfig = {
  enabled: boolean;
  webhookUrl: string;
  note: string;
};

type ChannelMap = {
  whatsapp: ChannelConfig;
  telegram: ChannelConfig;
  twitter: ChannelConfig;
  facebook: ChannelConfig;
  googlenews: ChannelConfig;
};

const defaultChannels: ChannelMap = {
  whatsapp: { enabled: false, webhookUrl: "", note: "" },
  telegram: { enabled: false, webhookUrl: "", note: "" },
  twitter: { enabled: false, webhookUrl: "", note: "" },
  facebook: { enabled: false, webhookUrl: "", note: "" },
  googlenews: { enabled: true, webhookUrl: "", note: "" },
};

const STORAGE_KEY = "trichy_channel_config";

const channelMeta: Record<keyof ChannelMap, { label: string; icon: React.ReactNode; color: string; hint: string }> = {
  whatsapp: {
    label: "WhatsApp",
    icon: <MessageCircle className="h-5 w-5" />,
    color: "bg-green-500",
    hint: "Zapier/Make webhook to broadcast via WhatsApp Business API",
  },
  telegram: {
    label: "Telegram",
    icon: <Send className="h-5 w-5" />,
    color: "bg-sky-500",
    hint: "Telegram Bot webhook URL (via Zapier, n8n, or direct bot API)",
  },
  twitter: {
    label: "Twitter / X",
    icon: <Twitter className="h-5 w-5" />,
    color: "bg-black",
    hint: "Zapier/Make webhook to post to your X/Twitter account",
  },
  facebook: {
    label: "Facebook",
    icon: <Facebook className="h-5 w-5" />,
    color: "bg-blue-600",
    hint: "Zapier/Make webhook to post to your Facebook Page",
  },
  googlenews: {
    label: "Google News",
    icon: <Globe className="h-5 w-5" />,
    color: "bg-red-600",
    hint: "Sitemap ping sent automatically via Supabase Edge Function on publish",
  },
};

const AdminChannelConfig = () => {
  const { toast } = useToast();
  const [channels, setChannels] = useState<ChannelMap>(defaultChannels);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ChannelMap>;
        setChannels((prev) => ({
          ...prev,
          ...parsed,
          googlenews: prev.googlenews,
        }));
      }
    } catch {
    }
  }, []);

  const updateChannel = (key: keyof ChannelMap, field: keyof ChannelConfig, value: string | boolean) => {
    setChannels((prev) => ({
      ...prev,
      [key]: { ...prev[key], [field]: value },
    }));
    setSaved(false);
  };

  const handleSave = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(channels));
      setSaved(true);
      toast({ title: "Channel settings சேமிக்கப்பட்டது" });
    } catch {
      toast({ title: "சேமிக்க முடியவில்லை", variant: "destructive" });
    }
  };

  const enabledCount = (Object.keys(channels) as (keyof ChannelMap)[]).filter(
    (k) => channels[k].enabled
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-xl uppercase">Multi-Channel Publishing</h2>
          <p className="text-muted-foreground text-sm mt-1">
            {enabledCount} channel{enabledCount !== 1 ? "s" : ""} enabled — articles auto-post on publish.
          </p>
        </div>
        <Button onClick={handleSave}>
          <Save className="h-4 w-4" /> {saved ? "Saved" : "Save Settings"}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(Object.keys(channelMeta) as (keyof ChannelMap)[]).map((key) => {
          const meta = channelMeta[key];
          const config = channels[key];
          const isGoogleNews = key === "googlenews";

          return (
            <Card key={key} className={config.enabled ? "border-primary/30" : ""}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`${meta.color} text-white rounded-lg p-2`}>{meta.icon}</div>
                    <div>
                      <CardTitle className="text-base">{meta.label}</CardTitle>
                      {config.enabled && !isGoogleNews && (
                        <Badge variant="secondary" className="text-xs mt-1">Active</Badge>
                      )}
                      {isGoogleNews && (
                        <Badge className="text-xs mt-1 bg-green-100 text-green-700">Auto-enabled</Badge>
                      )}
                    </div>
                  </div>
                  {!isGoogleNews && (
                    <Switch
                      checked={config.enabled}
                      onCheckedChange={(checked) => updateChannel(key, "enabled", checked)}
                    />
                  )}
                </div>
                <CardDescription className="text-xs">{meta.hint}</CardDescription>
              </CardHeader>

              {!isGoogleNews && config.enabled && (
                <CardContent className="space-y-3 pt-0">
                  <div className="space-y-1.5">
                    <Label htmlFor={`${key}-webhook`} className="text-xs">Webhook URL</Label>
                    <Input
                      id={`${key}-webhook`}
                      placeholder="https://hooks.zapier.com/..."
                      value={config.webhookUrl}
                      onChange={(e) => updateChannel(key, "webhookUrl", e.target.value)}
                      className="text-xs h-8"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`${key}-note`} className="text-xs">Note / Channel Name (Optional)</Label>
                    <Input
                      id={`${key}-note`}
                      placeholder="e.g. Trichy Insight WhatsApp Group"
                      value={config.note}
                      onChange={(e) => updateChannel(key, "note", e.target.value)}
                      className="text-xs h-8"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <ExternalLink className="h-3 w-3" />
                    Connect via{" "}
                    <a href="https://zapier.com" target="_blank" rel="noopener noreferrer" className="underline">
                      Zapier
                    </a>{" "}
                    or{" "}
                    <a href="https://make.com" target="_blank" rel="noopener noreferrer" className="underline">
                      Make.com
                    </a>
                  </p>
                </CardContent>
              )}

              {isGoogleNews && (
                <CardContent className="pt-0">
                  <p className="text-xs text-muted-foreground">
                    Google News sitemap is automatically pinged when you publish an article. No configuration needed.
                  </p>
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Publishing Workflow</CardTitle>
          <CardDescription>How content flows when you publish an article</CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="space-y-2 text-sm">
            <li className="flex items-start gap-3">
              <span className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-xs shrink-0 mt-0.5">1</span>
              <span>Article saved to Supabase database with <code className="bg-muted px-1 rounded text-xs">is_published = true</code></span>
            </li>
            <li className="flex items-start gap-3">
              <span className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-xs shrink-0 mt-0.5">2</span>
              <span>Google News sitemap ping sent automatically via Supabase Edge Function</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-xs shrink-0 mt-0.5">3</span>
              <span>Social webhook triggered — Zapier/Make distributes to enabled social channels</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-xs shrink-0 mt-0.5">4</span>
              <span>Article live at <code className="bg-muted px-1 rounded text-xs">trichyinsight.online/news/[slug]</code></span>
            </li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminChannelConfig;
