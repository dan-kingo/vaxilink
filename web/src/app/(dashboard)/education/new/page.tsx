"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Save } from "lucide-react";
import { toast } from "sonner";

import {
  CONTENT_CATEGORIES,
  CONTENT_LANGUAGES,
  slugify,
} from "@/components/education/content-meta";
import { RichTextEditor } from "@/components/education/rich-text-editor";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useCreateContent } from "@/hooks/use-educational-content";
import { usePageHeader } from "@/hooks/use-page-header";
import { getErrorMessage } from "@/lib/axios";

const TITLE_MAX = 150;
const DESC_MAX = 300;

export default function NewContentPage() {
  usePageHeader(
    "Create Educational Content",
    "Create new health education materials for communities and HEWs",
  );

  const router = useRouter();
  const create = useCreateContent();

  const [title, setTitle] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [category, setCategory] = useState("");
  const [language, setLanguage] = useState("English");
  const bodyRef = useRef("<p></p>");

  const submit = (publish: boolean) => {
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (!category) {
      toast.error("Category is required");
      return;
    }
    create.mutate(
      {
        title: title.trim(),
        slug: `${slugify(title)}-${Date.now().toString(36)}`,
        body: bodyRef.current,
        short_description: shortDescription.trim() || undefined,
        category,
        language,
        is_published: publish,
      },
      {
        onSuccess: (content) => {
          toast.success(publish ? "Content created & published" : "Draft created");
          router.push(`/education/${content.id}`);
        },
        onError: (e) => toast.error(getErrorMessage(e)),
      },
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Link href="/education" className="hover:text-foreground">
            Education Content
          </Link>
          <span>/</span>
          <span className="text-foreground">New Content</span>
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost">
            <Link href="/education">
              <ArrowLeft className="size-4" />
              Back
            </Link>
          </Button>
          <Button variant="outline" onClick={() => submit(false)} disabled={create.isPending}>
            <Save className="size-4" />
            Save as Draft
          </Button>
          <Button onClick={() => submit(true)} disabled={create.isPending}>
            <Check className="size-4" />
            Publish
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <label className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>
                  Title <span className="text-destructive">*</span>
                </span>
                <span>
                  {title.length}/{TITLE_MAX}
                </span>
              </label>
              <Input
                value={title}
                maxLength={TITLE_MAX}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Content title"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Category <span className="text-destructive">*</span>
              </label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {CONTENT_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Language <span className="text-destructive">*</span>
              </label>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONTENT_LANGUAGES.map((l) => (
                    <SelectItem key={l} value={l}>
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Short Description</span>
              <span>
                {shortDescription.length}/{DESC_MAX}
              </span>
            </label>
            <Textarea
              value={shortDescription}
              maxLength={DESC_MAX}
              rows={2}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="A short summary shown in the content library…"
              className="resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Content Editor</label>
            <RichTextEditor
              initialHtml="<p></p>"
              onChange={(html) => {
                bodyRef.current = html;
              }}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
