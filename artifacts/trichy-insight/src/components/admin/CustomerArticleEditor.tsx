import type { FormEvent } from "react";
import AdminMediaFields from "@/components/admin/AdminMediaFields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ArticleFields = {
  title: string;
  category: string;
  content: string;
  excerpt: string;
  slug: string;
  cover_image_url: string;
  video_url: string;
  is_published: boolean;
};

interface CustomerArticleEditorProps {
  form: ArticleFields;
  editing: boolean;
  saving: boolean;
  mediaBusy: boolean;
  userId: string;
  onChange: (fields: Partial<ArticleFields>) => void;
  onMediaBusy: (busy: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>, publish: boolean) => void;
  onCancel: () => void;
}

export function CustomerArticleEditor({
  form, editing, saving, mediaBusy, userId, onChange, onMediaBusy, onSubmit, onCancel,
}: CustomerArticleEditorProps) {
  function submit(event: FormEvent<HTMLFormElement>) {
    const { submitter } = event.nativeEvent as SubmitEvent;
    const publish = form.is_published ||
      (submitter instanceof HTMLButtonElement && submitter.value === "publish");
    onSubmit(event, publish);
  }

  return (
    <Card className="mx-auto max-w-3xl">
      <CardHeader>
        <CardTitle className="font-heading">{editing ? "செய்தியைத் திருத்து" : "புதிய செய்தி"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="space-y-5" onSubmit={submit}>
          <div className="space-y-2">
            <Label htmlFor="title">தலைப்பு</Label>
            <Input id="title" required value={form.title} onChange={(event) => onChange({ title: event.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="category">பிரிவு</Label>
            <Input id="category" required value={form.category} placeholder="உள்ளூர், அரசியல், வணிகம்" onChange={(event) => onChange({ category: event.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="content">செய்தி</Label>
            <Textarea id="content" required rows={10} value={form.content} onChange={(event) => onChange({ content: event.target.value })} />
          </div>
          <details className="rounded-md border p-3">
            <summary className="cursor-pointer text-sm font-medium">படம் அல்லது வீடியோ</summary>
            <div className="pt-4">
              <AdminMediaFields
                userId={userId}
                imageUrl={form.cover_image_url}
                videoUrl={form.video_url}
                onUploadBusyChange={onMediaBusy}
                onImageUrlChange={(url) => onChange({ cover_image_url: url })}
                onVideoUrlChange={(url) => onChange({ video_url: url })}
              />
            </div>
          </details>
          <details className="rounded-md border p-3">
            <summary className="cursor-pointer text-sm font-medium">சுருக்கம், செய்தி இணைப்பு</summary>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="excerpt">சுருக்கம்</Label>
                <Textarea id="excerpt" rows={2} value={form.excerpt} onChange={(event) => onChange({ excerpt: event.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="slug">செய்தி இணைப்பின் பெயர்</Label>
                <Input id="slug" value={form.slug} onChange={(event) => onChange({ slug: event.target.value })} />
              </div>
            </div>
          </details>
          <div className="flex flex-wrap gap-2">
            {form.is_published ? (
              <Button type="submit" disabled={saving || mediaBusy}>மாற்றங்களைச் சேமி</Button>
            ) : (
              <>
                <Button type="submit" disabled={saving || mediaBusy} variant="secondary">வரைவாகச் சேமி</Button>
                <Button type="submit" value="publish" disabled={saving || mediaBusy}>வெளியிடு</Button>
              </>
            )}
            <Button type="button" variant="ghost" disabled={saving || mediaBusy} onClick={onCancel}>ரத்து</Button>
          </div>
          {saving && <p role="status" className="text-sm text-muted-foreground">சேமிக்கப்படுகிறது…</p>}
        </form>
      </CardContent>
    </Card>
  );
}
