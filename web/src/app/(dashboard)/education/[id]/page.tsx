"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  FileText,
  GitBranch,
  ImageIcon,
  Monitor,
  Save,
  Send,
  Smartphone,
  Tablet,
  Trash2,
  Upload,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";

import {
  CONTENT_CATEGORIES,
  CONTENT_LANGUAGES,
  WORKFLOW_ORDER,
  WORKFLOW_META,
  formatDateTime,
  formatFileSize,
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
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  useAddContentAttachment,
  useContent,
  useDeleteContentAttachment,
  useTransitionWorkflow,
  useUpdateContent,
  useUploadThumbnail,
} from "@/hooks/use-educational-content";
import { usePageHeader } from "@/hooks/use-page-header";
import { useConfirm } from "@/providers/confirm-provider";
import { getErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/utils";
import type {
  ContentAttachment,
  ContentVersion,
  ContentWorkflowEntry,
  ContentWorkflowStage,
  EducationalContentDetail,
} from "@/types/models";

const TITLE_MAX = 150;
const DESC_MAX = 300;

const PROSE = cn(
  "max-w-none text-sm text-foreground",
  "[&_h2]:mt-3 [&_h2]:mb-1.5 [&_h2]:text-lg [&_h2]:font-bold",
  "[&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:text-base [&_h3]:font-semibold",
  "[&_p]:my-1.5 [&_ul]:my-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-1.5 [&_ol]:list-decimal [&_ol]:pl-5",
  "[&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground",
  "[&_a]:text-primary [&_a]:underline",
);

export default function EditContentPage() {
  usePageHeader(
    "Edit Educational Content",
    "Update and manage health education materials for communities and HEWs",
  );

  const params = useParams<{ id: string }>();
  const { data, isLoading, isError } = useContent(params.id);

  if (isLoading) return <EditSkeleton />;
  if (isError || !data) return <NotFound />;

  return <EditContent key={data.id} content={data} />;
}

function EditContent({ content }: { content: EducationalContentDetail }) {
  const [title, setTitle] = useState(content.title);
  const [shortDescription, setShortDescription] = useState(content.short_description ?? "");
  const [category, setCategory] = useState(content.category ?? "");
  const [language, setLanguage] = useState(content.language);
  const [publishChoice, setPublishChoice] = useState<"draft" | "publish">(
    content.is_published ? "publish" : "draft",
  );
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [stats, setStats] = useState({ words: 0, chars: 0 });

  // Body HTML lives in state so the live preview updates as you type. The editor
  // itself is uncontrolled (initialHtml set once), so these re-renders never
  // touch the contentEditable DOM and the caret stays put.
  const [bodyHtml, setBodyHtml] = useState(content.body);
  const thumbInput = useRef<HTMLInputElement>(null);

  const update = useUpdateContent();
  const uploadThumb = useUploadThumbnail();

  const save = (publish: boolean) => {
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    update.mutate(
      {
        id: content.id,
        payload: {
          title: title.trim(),
          short_description: shortDescription.trim(),
          category: category || undefined,
          language,
          body: bodyHtml,
          is_published: publish,
        },
      },
      {
        onSuccess: () => toast.success(publish ? "Content saved & published" : "Saved as draft"),
        onError: (e) => toast.error(getErrorMessage(e)),
      },
    );
  };

  const onThumb = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    uploadThumb.mutate(
      { id: content.id, file },
      {
        onSuccess: () => toast.success("Thumbnail updated"),
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );
  };

  const previewWidth = { desktop: "100%", tablet: "420px", mobile: "300px" }[device];

  return (
    <div className="space-y-6">
      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Link href="/education" className="hover:text-foreground">
            Education Content
          </Link>
          <span>/</span>
          <span className="text-foreground">Edit Content</span>
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost">
            <Link href="/education">
              <ArrowLeft className="size-4" />
              Back
            </Link>
          </Button>
          <Button
            variant="outline"
            onClick={() => save(false)}
            disabled={update.isPending}
          >
            <Save className="size-4" />
            Save as Draft
          </Button>
          <Button onClick={() => save(publishChoice === "publish")} disabled={update.isPending}>
            <Check className="size-4" />
            Save Content
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          {/* Fields */}
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="space-y-1.5 md:col-span-1">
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

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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
                    rows={3}
                    onChange={(e) => setShortDescription(e.target.value)}
                    placeholder="A short summary shown in the content library…"
                    className="resize-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    Thumbnail Image
                  </label>
                  <div className="flex items-center gap-3">
                    <span className="size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                      {content.thumbnail_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={content.thumbnail_url}
                          alt="Thumbnail"
                          className="size-full object-cover"
                        />
                      ) : (
                        <span className="flex size-full items-center justify-center text-muted-foreground">
                          <ImageIcon className="size-5" />
                        </span>
                      )}
                    </span>
                    <div className="space-y-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => thumbInput.current?.click()}
                        disabled={uploadThumb.isPending}
                      >
                        <Upload className="size-4" />
                        {uploadThumb.isPending ? "Uploading…" : "Change Image"}
                      </Button>
                      <p className="text-[11px] text-muted-foreground">
                        Recommended: 1200×630px, JPG or PNG (Max 2MB)
                      </p>
                    </div>
                    <input
                      ref={thumbInput}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={onThumb}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Content editor */}
          <Card>
            <CardContent className="space-y-2 p-5">
              <label className="text-xs font-medium text-muted-foreground">Content Editor</label>
              <RichTextEditor
                initialHtml={content.body}
                onChange={setBodyHtml}
                onStats={setStats}
              />
              <p className="text-xs text-muted-foreground">
                Words: {stats.words} · Characters: {stats.chars}
              </p>
            </CardContent>
          </Card>

          {/* Media attachments */}
          <MediaAttachments content={content} />
        </div>

        {/* Sidebar */}
        <div className="space-y-6 lg:col-span-1">
          {/* Live preview */}
          <Card>
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-foreground">Live Preview</h2>
                <div className="flex items-center rounded-lg border border-border p-0.5">
                  {([
                    ["desktop", Monitor],
                    ["tablet", Tablet],
                    ["mobile", Smartphone],
                  ] as const).map(([key, Icon]) => (
                    <button
                      key={key}
                      onClick={() => setDevice(key)}
                      aria-label={`${key} preview`}
                      className={cn(
                        "flex size-7 items-center justify-center rounded-md transition-colors",
                        device === key
                          ? "bg-muted text-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Icon className="size-4" />
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-center rounded-lg bg-muted/40 p-3">
                <div
                  className="overflow-hidden rounded-lg border border-border bg-card transition-all"
                  style={{ width: previewWidth, maxWidth: "100%" }}
                >
                  {content.thumbnail_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={content.thumbnail_url}
                      alt={title}
                      className="h-32 w-full object-cover"
                    />
                  ) : null}
                  <div className="space-y-2 p-3">
                    <h3 className="text-base font-bold text-foreground">{title || "Untitled"}</h3>
                    <div
                      className={PROSE}
                      dangerouslySetInnerHTML={{ __html: bodyHtml }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Publish options */}
          <Card>
            <CardContent className="space-y-4 p-5">
              <h2 className="text-base font-semibold text-foreground">Publish Options</h2>
              <div className="space-y-2">
                <PublishRadio
                  label="Save as Draft"
                  description="Save content as draft and continue editing later."
                  checked={publishChoice === "draft"}
                  onSelect={() => setPublishChoice("draft")}
                />
                <PublishRadio
                  label="Publish Now"
                  description="Publish content immediately and make it live."
                  checked={publishChoice === "publish"}
                  onSelect={() => setPublishChoice("publish")}
                />
                <PublishRadio
                  label="Schedule for Later"
                  description="Scheduling is not available yet."
                  checked={false}
                  disabled
                  onSelect={() => {}}
                />
              </div>
              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="text-xs text-muted-foreground">Published Status</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
                    content.is_published
                      ? "bg-success/10 text-success"
                      : "bg-warning/10 text-warning",
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      content.is_published ? "bg-success" : "bg-warning",
                    )}
                  />
                  {content.is_published ? "Published" : "Draft"}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Version history */}
          <VersionHistory versions={content.versions} />

          {/* Content workflow */}
          <ContentWorkflow content={content} />
        </div>
      </div>
    </div>
  );
}

// --- Media attachments ------------------------------------------------------

function MediaAttachments({ content }: { content: EducationalContentDetail }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const add = useAddContentAttachment();
  const remove = useDeleteContentAttachment();
  const confirm = useConfirm();
  const [dragOver, setDragOver] = useState(false);

  const upload = (file: File) =>
    add.mutate(
      { id: content.id, file },
      {
        onSuccess: () => toast.success("Attachment added"),
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) upload(file);
  };

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <h2 className="text-base font-semibold text-foreground">
          Media Attachments ({content.attachments.length})
        </h2>
        <p className="text-sm text-muted-foreground">
          Add images, videos, documents or infographics to enrich your content.
        </p>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={cn(
            "flex w-full flex-col items-center gap-2 rounded-lg border border-dashed py-8 text-center transition-colors",
            dragOver ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40",
          )}
        >
          <UploadCloud className="size-6 text-muted-foreground" />
          <span className="text-sm font-medium text-foreground">
            {add.isPending ? "Uploading…" : "Drag & drop files here or click to upload"}
          </span>
          <span className="text-xs text-muted-foreground">
            Supports: JPG, PNG, MP4, PDF (Max 50MB each)
          </span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,video/*,audio/*,application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) upload(file);
          }}
        />

        {content.attachments.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {content.attachments.map((a) => (
              <AttachmentTile
                key={a.id}
                attachment={a}
                onRemove={async () => {
                  const ok = await confirm({
                    title: "Remove attachment",
                    description: `"${a.file_name}" will be removed from this content.`,
                    confirmText: "Remove",
                    variant: "destructive",
                  });
                  if (!ok) return;
                  remove.mutate(
                    { id: content.id, attachmentId: a.id },
                    {
                      onSuccess: () => toast.success("Attachment removed"),
                      onError: (err) => toast.error(getErrorMessage(err)),
                    },
                  );
                }}
              />
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function AttachmentTile({
  attachment,
  onRemove,
}: {
  attachment: ContentAttachment;
  onRemove: () => void;
}) {
  const isImage = (attachment.content_type ?? "").startsWith("image/");
  return (
    <div className="group relative overflow-hidden rounded-lg border border-border">
      <div className="flex aspect-[4/3] items-center justify-center bg-muted">
        {isImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={attachment.file_url} alt={attachment.file_name} className="size-full object-cover" />
        ) : (
          <FileText className="size-7 text-muted-foreground" />
        )}
      </div>
      <div className="p-2">
        <p className="truncate text-xs font-medium text-foreground">{attachment.file_name}</p>
        <p className="text-[11px] text-muted-foreground">{formatFileSize(attachment.file_size)}</p>
      </div>
      <button
        onClick={onRemove}
        aria-label="Remove attachment"
        className="absolute top-1.5 right-1.5 hidden size-6 items-center justify-center rounded-md bg-card/90 text-destructive shadow-sm group-hover:flex"
      >
        <Trash2 className="size-3.5" />
      </button>
    </div>
  );
}

// --- Version history --------------------------------------------------------

function VersionHistory({ versions }: { versions: ContentVersion[] }) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? versions : versions.slice(0, 4);
  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">Version History</h2>
          {versions[0] ? (
            <span className="rounded bg-success/10 px-1.5 py-0.5 text-[10px] font-semibold text-success">
              Current Version
            </span>
          ) : null}
        </div>
        {versions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No versions yet.</p>
        ) : (
          <ol className="space-y-4">
            {shown.map((v, i) => (
              <li key={v.id} className="flex gap-3">
                <span
                  className={cn(
                    "mt-1 size-2.5 shrink-0 rounded-full",
                    i === 0 ? "bg-primary" : "bg-muted-foreground/40",
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground">
                    Version {v.label}
                    {i === 0 ? " (Current)" : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(v.created_at)}</p>
                  {v.created_by?.full_name ? (
                    <p className="text-xs text-muted-foreground">by {v.created_by.full_name}</p>
                  ) : null}
                  {v.note ? <p className="text-xs text-foreground/80">{v.note}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        )}
        {versions.length > 4 ? (
          <button
            onClick={() => setShowAll((s) => !s)}
            className="text-sm font-medium text-primary hover:underline"
          >
            {showAll ? "Show less" : "View All Versions ›"}
          </button>
        ) : null}
      </CardContent>
    </Card>
  );
}

// --- Content workflow -------------------------------------------------------

function ContentWorkflow({ content }: { content: EducationalContentDetail }) {
  const transition = useTransitionWorkflow();

  // Latest entry per stage, for timestamps/actors.
  const byStage = new Map<ContentWorkflowStage, ContentWorkflowEntry>();
  for (const entry of content.workflow) byStage.set(entry.stage, entry);

  const currentIndex = WORKFLOW_ORDER.indexOf(content.workflow_status);

  const nextAction = (() => {
    if (content.workflow_status === "draft")
      return { stage: "under_review" as const, label: "Request Review" };
    if (content.workflow_status === "under_review")
      return { stage: "approved" as const, label: "Approve" };
    if (content.workflow_status === "approved")
      return { stage: "published" as const, label: "Publish" };
    return null;
  })();

  const runTransition = () => {
    if (!nextAction) return;
    transition.mutate(
      { id: content.id, stage: nextAction.stage },
      {
        onSuccess: () => toast.success(`Moved to ${WORKFLOW_META[nextAction.stage].label}`),
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );
  };

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <h2 className="text-base font-semibold text-foreground">Content Workflow</h2>
        <ol className="space-y-4">
          {WORKFLOW_ORDER.map((stage, i) => {
            const entry = byStage.get(stage);
            const done = i <= currentIndex;
            const isLast = i === WORKFLOW_ORDER.length - 1;
            return (
              <li key={stage} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center rounded-full",
                      done ? "bg-success text-white" : "border border-border text-muted-foreground",
                    )}
                  >
                    {done ? <Check className="size-3.5" /> : <span className="size-1.5 rounded-full bg-current" />}
                  </span>
                  {!isLast ? (
                    <span
                      className={cn("mt-1 w-px flex-1", done ? "bg-success/40" : "bg-border")}
                    />
                  ) : null}
                </div>
                <div className="-mt-0.5 min-w-0 flex-1 pb-1">
                  <p className="text-sm font-medium text-foreground">{WORKFLOW_META[stage].label}</p>
                  {entry ? (
                    <>
                      <p className="text-xs text-muted-foreground">{formatDateTime(entry.created_at)}</p>
                      {entry.actor?.full_name ? (
                        <p className="text-xs text-muted-foreground">by {entry.actor.full_name}</p>
                      ) : null}
                    </>
                  ) : (
                    <p className="text-xs text-muted-foreground">Pending</p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        {nextAction ? (
          <Button
            variant="outline"
            className="w-full"
            onClick={runTransition}
            disabled={transition.isPending}
          >
            {nextAction.stage === "under_review" ? (
              <GitBranch className="size-4" />
            ) : nextAction.stage === "published" ? (
              <Send className="size-4" />
            ) : (
              <CheckCircle2 className="size-4" />
            )}
            {nextAction.label}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

// --- Publish radio ----------------------------------------------------------

function PublishRadio({
  label,
  description,
  checked,
  disabled,
  onSelect,
}: {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      className={cn(
        "flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors",
        checked ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border",
          checked ? "border-primary" : "border-muted-foreground/40",
        )}
      >
        {checked ? <span className="size-2 rounded-full bg-primary" /> : null}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-foreground">{label}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
    </button>
  );
}

// --- States -----------------------------------------------------------------

function EditSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-9 w-48" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <FileText className="size-6" />
      </span>
      <div>
        <p className="font-medium text-foreground">Content not found</p>
        <p className="text-sm text-muted-foreground">It may have been deleted or moved.</p>
      </div>
      <Button asChild variant="outline">
        <Link href="/education">
          <ArrowLeft className="size-4" />
          Back to Content
        </Link>
      </Button>
    </div>
  );
}
