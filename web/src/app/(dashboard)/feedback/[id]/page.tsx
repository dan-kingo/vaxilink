"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  MapPin,
  Paperclip,
  Send,
  Upload,
  User,
} from "lucide-react";
import { toast } from "sonner";

import {
  PRIORITY_META,
  STATUS_META,
  categoryBadgeClass,
  formatDateTime,
  formatFileSize,
  formatLocation,
  formatReference,
} from "@/components/feedback/feedback-meta";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
  useAddFeedbackMessage,
  useChangeFeedbackStatus,
  useEscalateFeedback,
  useFeedback,
  useUpdateFeedbackNotes,
  useUploadFeedbackAttachment,
} from "@/hooks/use-feedback";
import { usePageHeader } from "@/hooks/use-page-header";
import { getErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/utils";
import type {
  FeedbackAttachment,
  FeedbackDetail,
  FeedbackMessage,
  FeedbackStatus,
  FeedbackStatusHistory,
} from "@/types/models";

const NOTES_MAX = 1000;

function initials(name?: string | null) {
  if (!name) return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

function RoleTag({ role }: { role: string }) {
  return (
    <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-primary uppercase">
      {role}
    </span>
  );
}

export default function FeedbackDetailsPage() {
  usePageHeader(
    "Feedback Details",
    "View and manage feedback submitted by community members",
  );

  const params = useParams<{ id: string }>();
  const id = params.id;
  const { data, isLoading, isError } = useFeedback(id);

  if (isLoading) return <DetailSkeleton />;
  if (isError || !data) return <NotFound />;

  return <FeedbackDetails feedback={data} />;
}

function FeedbackDetails({ feedback }: { feedback: FeedbackDetail }) {
  const replyRef = useRef<HTMLTextAreaElement>(null);

  return (
    <div className="space-y-6">
      {/* Breadcrumb + back */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Link href="/feedback" className="hover:text-foreground">
            Feedback
          </Link>
          <span>/</span>
          <span className="text-foreground">Feedback Details</span>
        </nav>
        <Button asChild variant="outline">
          <Link href="/feedback">
            <ArrowLeft className="size-4" />
            Back to Feedback
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <InformationCard feedback={feedback} />
          <ContentCard feedback={feedback} />
          <AttachmentsCard feedback={feedback} />
          <ConversationCard feedback={feedback} replyRef={replyRef} />
        </div>

        {/* Sidebar */}
        <div className="space-y-6 lg:col-span-1">
          <ResolutionPanel feedback={feedback} />
          <ActionsCard
            feedback={feedback}
            onRespond={() => replyRef.current?.focus()}
          />
          <MetaCard feedback={feedback} />
        </div>
      </div>
    </div>
  );
}

// --- Information -------------------------------------------------------------

function InfoField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="text-sm font-medium text-foreground">{children}</div>
    </div>
  );
}

function InformationCard({ feedback }: { feedback: FeedbackDetail }) {
  const priority = PRIORITY_META[feedback.priority];
  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <h2 className="text-base font-semibold text-foreground">Feedback Information</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <InfoField label="Subject">{feedback.subject}</InfoField>
          <InfoField label="Category">
            <span
              className={cn(
                "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
                categoryBadgeClass(feedback.category),
              )}
            >
              {feedback.category}
            </span>
          </InfoField>
          <InfoField label="Date Submitted">{formatDateTime(feedback.created_at)}</InfoField>
          <InfoField label="Priority">
            <span
              className={cn(
                "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
                priority.badgeClass,
              )}
            >
              {priority.label}
            </span>
          </InfoField>
        </div>
      </CardContent>
    </Card>
  );
}

// --- Content + submitter/location -------------------------------------------

function ContentCard({ feedback }: { feedback: FeedbackDetail }) {
  const { primary, secondary } = formatLocation(feedback.submitter?.location ?? null);
  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <h2 className="text-base font-semibold text-foreground">Full Feedback Content</h2>
        <p className="text-sm leading-relaxed whitespace-pre-line text-foreground/90">
          {feedback.message}
        </p>
        <div className="grid grid-cols-1 gap-4 rounded-lg bg-muted/50 p-4 sm:grid-cols-2">
          <div className="flex items-center gap-3">
            <Avatar className="size-9">
              {feedback.submitter?.avatar_url ? (
                <AvatarImage
                  src={feedback.submitter.avatar_url}
                  alt={feedback.submitter.full_name}
                />
              ) : null}
              <AvatarFallback className="bg-primary/10 text-xs text-primary">
                {initials(feedback.submitter?.full_name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Submitted By</p>
              <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                {feedback.submitter?.full_name ?? "Unknown"}
                {feedback.submitter?.role ? <RoleTag role={feedback.submitter.role} /> : null}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
              <MapPin className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Location</p>
              <p className="text-sm font-medium text-foreground">{primary ?? "—"}</p>
              {secondary ? (
                <p className="text-xs text-muted-foreground">{secondary}</p>
              ) : null}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// --- Attachments ------------------------------------------------------------

function AttachmentsCard({ feedback }: { feedback: FeedbackDetail }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const upload = useUploadFeedbackAttachment();

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    upload.mutate(
      { id: feedback.id, file },
      {
        onSuccess: () => toast.success("Attachment uploaded"),
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );
  };

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">
            Attachments ({feedback.attachments.length})
          </h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileRef.current?.click()}
            disabled={upload.isPending}
          >
            <Upload className="size-4" />
            {upload.isPending ? "Uploading…" : "Upload"}
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,application/pdf"
            className="hidden"
            onChange={onPick}
          />
        </div>
        {feedback.attachments.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border py-8 text-center">
            <Paperclip className="size-5 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No attachments</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {feedback.attachments.map((a) => (
              <AttachmentTile key={a.id} attachment={a} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AttachmentTile({ attachment }: { attachment: FeedbackAttachment }) {
  const isImage = (attachment.content_type ?? "").startsWith("image/");
  return (
    <a
      href={attachment.file_url}
      target="_blank"
      rel="noreferrer"
      className="group block overflow-hidden rounded-lg border border-border transition-colors hover:border-primary"
    >
      <div className="flex aspect-[4/3] items-center justify-center bg-muted">
        {isImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={attachment.file_url}
            alt={attachment.file_name}
            className="size-full object-cover"
          />
        ) : (
          <FileText className="size-8 text-muted-foreground" />
        )}
      </div>
      <div className="p-2">
        <p className="truncate text-xs font-medium text-foreground">{attachment.file_name}</p>
        <p className="text-[11px] text-muted-foreground">{formatFileSize(attachment.file_size)}</p>
      </div>
    </a>
  );
}

// --- Conversation -----------------------------------------------------------

function ConversationCard({
  feedback,
  replyRef,
}: {
  feedback: FeedbackDetail;
  replyRef: React.RefObject<HTMLTextAreaElement | null>;
}) {
  const [body, setBody] = useState("");
  const addMessage = useAddFeedbackMessage();

  const send = () => {
    const trimmed = body.trim();
    if (!trimmed) return;
    addMessage.mutate(
      { id: feedback.id, body: trimmed },
      {
        onSuccess: () => {
          setBody("");
          toast.success("Response sent");
        },
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );
  };

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <h2 className="text-base font-semibold text-foreground">Conversation</h2>

        {feedback.messages.length === 0 ? (
          <p className="text-sm text-muted-foreground">No messages yet.</p>
        ) : (
          <div className="space-y-4">
            {feedback.messages.map((m) => (
              <MessageRow key={m.id} message={m} />
            ))}
          </div>
        )}

        <div className="flex items-end gap-2 border-t border-border pt-4">
          <Textarea
            ref={replyRef}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Type your response..."
            rows={2}
            className="min-h-11 flex-1 resize-none"
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") send();
            }}
          />
          <Button onClick={send} disabled={addMessage.isPending || !body.trim()}>
            <Send className="size-4" />
            Send Response
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function MessageRow({ message }: { message: FeedbackMessage }) {
  if (message.type === "system") {
    return (
      <div className="flex items-start gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
          <Check className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-sm font-medium text-foreground">
            System Note
            <span className="text-xs font-normal text-muted-foreground">
              {formatDateTime(message.created_at)}
            </span>
          </p>
          <p className="text-sm text-muted-foreground">{message.body}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3">
      <Avatar className="size-8 shrink-0">
        {message.author?.avatar_url ? (
          <AvatarImage src={message.author.avatar_url} alt={message.author.full_name} />
        ) : null}
        <AvatarFallback className="bg-primary/10 text-xs text-primary">
          {initials(message.author?.full_name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
          {message.author?.full_name ?? "User"}
          {message.author?.role ? <RoleTag role={message.author.role} /> : null}
          <span className="text-xs font-normal text-muted-foreground">
            {formatDateTime(message.created_at)}
          </span>
        </p>
        <div className="mt-1 rounded-lg rounded-tl-none bg-muted/60 px-3 py-2 text-sm text-foreground/90">
          {message.body}
        </div>
      </div>
    </div>
  );
}

// --- Resolution panel -------------------------------------------------------

function ResolutionPanel({ feedback }: { feedback: FeedbackDetail }) {
  const updateNotes = useUpdateFeedbackNotes();
  const changeStatus = useChangeFeedbackStatus();

  // Keep the textarea in sync when the saved value changes (e.g. after refetch),
  // using React's render-time state-adjustment pattern instead of an effect.
  const saved = feedback.resolution_notes ?? "";
  const [notes, setNotes] = useState(saved);
  const [prevSaved, setPrevSaved] = useState(saved);
  if (saved !== prevSaved) {
    setPrevSaved(saved);
    setNotes(saved);
  }

  const dirty = notes !== saved;

  const saveNotes = () =>
    updateNotes.mutate(
      { id: feedback.id, notes: notes.trim() || null },
      {
        onSuccess: () => toast.success("Notes saved"),
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );

  const onStatusChange = (status: FeedbackStatus) =>
    changeStatus.mutate(
      { id: feedback.id, status },
      {
        onSuccess: () => toast.success("Status updated"),
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );

  return (
    <Card>
      <CardContent className="space-y-5 p-5">
        <h2 className="text-base font-semibold text-foreground">Resolution Panel</h2>

        {/* Admin notes */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Admin Notes</label>
          <Textarea
            value={notes}
            maxLength={NOTES_MAX}
            rows={5}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add internal notes about this feedback…"
            className="resize-none"
          />
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-muted-foreground">
              {notes.length}/{NOTES_MAX}
            </span>
            {dirty ? (
              <Button
                size="sm"
                variant="outline"
                onClick={saveNotes}
                disabled={updateNotes.isPending}
              >
                Save Notes
              </Button>
            ) : null}
          </div>
        </div>

        {/* Status update */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Status Update</label>
          <Select
            value={feedback.status}
            onValueChange={(v) => onStatusChange(v as FeedbackStatus)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* History */}
        <div className="space-y-3">
          <label className="text-xs font-medium text-muted-foreground">Resolution History</label>
          <HistoryTimeline history={feedback.history} />
        </div>
      </CardContent>
    </Card>
  );
}

function HistoryTimeline({ history }: { history: FeedbackStatusHistory[] }) {
  if (history.length === 0) {
    return <p className="text-sm text-muted-foreground">No history yet.</p>;
  }
  // Newest first, with the latest flagged as the current state.
  const ordered = [...history].reverse();
  return (
    <ol className="space-y-4">
      {ordered.map((h, i) => {
        const meta = STATUS_META[h.status];
        const isCurrent = i === 0;
        return (
          <li key={h.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className={cn("mt-1 size-2.5 rounded-full", meta.dotClass)} />
              {i < ordered.length - 1 ? (
                <span className="mt-1 w-px flex-1 bg-border" />
              ) : null}
            </div>
            <div className="-mt-0.5 min-w-0 flex-1 pb-1">
              <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                {meta.label}
                {isCurrent ? (
                  <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                    Current
                  </span>
                ) : null}
              </p>
              <p className="text-xs text-muted-foreground">{formatDateTime(h.created_at)}</p>
              {h.changed_by?.full_name ? (
                <p className="text-xs text-muted-foreground">{h.changed_by.full_name}</p>
              ) : null}
              {h.note ? <p className="text-xs text-foreground/80">{h.note}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// --- Actions ----------------------------------------------------------------

function ActionsCard({
  feedback,
  onRespond,
}: {
  feedback: FeedbackDetail;
  onRespond: () => void;
}) {
  const changeStatus = useChangeFeedbackStatus();
  const escalate = useEscalateFeedback();

  const markResolved = () =>
    changeStatus.mutate(
      { id: feedback.id, status: "resolved" },
      {
        onSuccess: () => toast.success("Marked as resolved"),
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );

  const doEscalate = () =>
    escalate.mutate(
      { id: feedback.id },
      {
        onSuccess: () => toast.success("Escalated to Woreda"),
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );

  const isResolved = feedback.status === "resolved";

  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <h2 className="text-base font-semibold text-foreground">Actions</h2>
        <Button
          className="w-full bg-success text-white hover:bg-success/90"
          onClick={markResolved}
          disabled={changeStatus.isPending || isResolved}
        >
          <CheckCircle2 className="size-4" />
          {isResolved ? "Resolved" : "Mark as Resolved"}
        </Button>
        <Button
          variant="outline"
          className="w-full border-warning/40 text-warning hover:bg-warning/10"
          onClick={doEscalate}
          disabled={escalate.isPending}
        >
          <ArrowUpRight className="size-4" />
          Escalate to Woreda
        </Button>
        <Button variant="outline" className="w-full" onClick={onRespond}>
          <User className="size-4" />
          Respond to Submitter
        </Button>
      </CardContent>
    </Card>
  );
}

// --- Meta footer ------------------------------------------------------------

function MetaCard({ feedback }: { feedback: FeedbackDetail }) {
  const reference = formatReference(feedback.reference, feedback.created_at);

  const copy = () => {
    void navigator.clipboard?.writeText(reference);
    toast.success("Reference copied");
  };

  return (
    <Card>
      <CardContent className="space-y-3 p-5 text-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Feedback ID</span>
          <button
            onClick={copy}
            className="inline-flex items-center gap-1.5 font-medium text-foreground hover:text-primary"
          >
            {reference}
            <Copy className="size-3.5" />
          </button>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Created At</span>
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <CalendarDays className="size-3.5 text-muted-foreground" />
            {formatDateTime(feedback.created_at)}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

// --- States -----------------------------------------------------------------

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-9 w-40" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-72 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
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
        <p className="font-medium text-foreground">Feedback not found</p>
        <p className="text-sm text-muted-foreground">
          It may have been deleted or the link is incorrect.
        </p>
      </div>
      <Button asChild variant="outline">
        <Link href="/feedback">
          <ArrowLeft className="size-4" />
          Back to Feedback
        </Link>
      </Button>
    </div>
  );
}
