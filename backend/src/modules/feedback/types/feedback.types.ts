export type FeedbackStatus = "new" | "pending" | "in_progress" | "resolved";
export type FeedbackPriority = "high" | "medium" | "low";

export type Feedback = {
  id: string;
  reference: number;
  submitted_by_profile_id: string | null;
  category: string;
  subject: string;
  message: string;
  status: FeedbackStatus;
  priority: FeedbackPriority;
  resolution_notes: string | null;
  resolved_by_profile_id: string | null;
  resolved_at: string | null;
  escalated_at: string | null;
  created_at: string;
  updated_at: string;
};

export type FeedbackSubmitter = {
  id: string;
  full_name: string;
  role: string;
  avatar_url: string | null;
  email: string | null;
  location: {
    kebele: string | null;
    woreda: string | null;
    region: string | null;
  } | null;
};

export type FeedbackMessage = {
  id: string;
  feedback_id: string;
  author_profile_id: string | null;
  type: "reply" | "system";
  body: string;
  created_at: string;
  author?: { full_name: string; role: string; avatar_url: string | null } | null;
};

export type FeedbackAttachment = {
  id: string;
  feedback_id: string;
  file_name: string;
  file_url: string;
  file_size: number;
  content_type: string | null;
  created_at: string;
};

export type FeedbackStatusHistory = {
  id: string;
  feedback_id: string;
  status: FeedbackStatus;
  note: string | null;
  changed_by_profile_id: string | null;
  created_at: string;
  changed_by?: { full_name: string; role: string } | null;
};

/** Row shape returned by the list endpoint (feedback + submitter summary). */
export type FeedbackListItem = Feedback & {
  submitter: FeedbackSubmitter | null;
};

/** Full record returned by the detail endpoint. */
export type FeedbackDetail = Feedback & {
  submitter: FeedbackSubmitter | null;
  attachments: FeedbackAttachment[];
  messages: FeedbackMessage[];
  history: FeedbackStatusHistory[];
};

export type FeedbackStats = {
  total: number;
  resolved: number;
  pending: number;
  high_priority: number;
  /** Percentage change vs the preceding equal-length period; null when unknown. */
  trends: {
    total: number | null;
    resolved: number | null;
    pending: number | null;
    high_priority: number | null;
  } | null;
};

export type FeedbackCreate = {
  category: string;
  subject: string;
  message: string;
  priority?: FeedbackPriority | undefined;
};

export type FeedbackUpdate = {
  status?: FeedbackStatus | undefined;
  resolution_notes?: string | null | undefined;
  resolved_by_profile_id?: string | null | undefined;
  resolved_at?: string | null | undefined;
};
