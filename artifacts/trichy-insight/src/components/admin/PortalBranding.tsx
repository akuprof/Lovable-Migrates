import { useState, type FormEvent } from "react";
import { usePortalBranding } from "@/lib/portal-branding";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export function PortalBranding() {
  const { branding, save } = usePortalBranding();
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    const tagline = String(form.get("tagline")).trim();
    const logo_url = String(form.get("logo_url")).trim();
    const theme = String(form.get("theme"));
    if (!name || (logo_url && !logo_url.startsWith("https://"))) {
      toast({ title: "Enter a portal name and an HTTPS logo URL", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await save({ name, tagline, logo_url, theme });
      toast({ title: "Branding saved" });
    } catch {
      toast({ title: "Could not save branding", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} key={JSON.stringify(branding)} className="max-w-xl space-y-4 rounded border p-5">
      <h2 className="font-heading text-lg font-semibold">Portal branding</h2>
      <label className="block space-y-1">
        <span>Portal name</span>
        <Input name="name" defaultValue={branding.name} maxLength={100} required />
      </label>
      <label className="block space-y-1">
        <span>Tagline</span>
        <Input name="tagline" defaultValue={branding.tagline} maxLength={180} />
      </label>
      <label className="block space-y-1">
        <span>Logo URL</span>
        <Input name="logo_url" type="url" defaultValue={branding.logo_url} placeholder="https://" maxLength={2048} />
      </label>
      <label className="block space-y-1">
        <span>Theme colour</span>
        <select name="theme" defaultValue={branding.theme} className="block rounded border bg-background p-2">
          <option value="red">Red</option>
          <option value="blue">Blue</option>
          <option value="green">Green</option>
          <option value="purple">Purple</option>
        </select>
      </label>
      <Button disabled={saving}>{saving ? "Saving…" : "Save branding"}</Button>
    </form>
  );
}
