export type Feedback = {
  id: string;
  submitted_by_profile_id: string | null;
  category: string;
  subject: string;
  message: string;
  status: "open" | "in_review" | "resolved" | "dismissed";
  resolution_notes: string | null;
  resolved_by_profile_id: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
};

export type FeedbackCreate = {
  category: string;
  subject: string;
  message: string;
};

export type FeedbackUpdate = {
  status?: "open" | "in_review" | "resolved" | "dismissed" | undefined;
  resolution_notes?: string | null | undefined;
  resolved_by_profile_id?: string | null | undefined;
  resolved_at?: string | null | undefined;
};
