export type ContentAudience = "caregiver" | "hew" | "admin" | "all";
export type ContentWorkflowStage = "draft" | "under_review" | "approved" | "published";

export type EducationalContent = {
  id: string;
  title: string;
  slug: string;
  body: string;
  short_description: string | null;
  category: string | null;
  language: string;
  audience: ContentAudience;
  is_published: boolean;
  workflow_status: ContentWorkflowStage;
  media_type: "image" | "audio" | "video" | null;
  media_url: string | null;
  thumbnail_url: string | null;
  views: number;
  engagement_rate: number;
  created_by_profile_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ContentVersion = {
  id: string;
  content_id: string;
  version_number: number;
  label: string;
  title: string;
  body: string;
  note: string | null;
  created_by_profile_id: string | null;
  created_at: string;
  created_by?: { full_name: string; role: string } | null;
};

export type ContentAttachment = {
  id: string;
  content_id: string;
  file_name: string;
  file_url: string;
  file_size: number;
  content_type: string | null;
  created_at: string;
};

export type ContentWorkflowEntry = {
  id: string;
  content_id: string;
  stage: ContentWorkflowStage;
  note: string | null;
  actor_profile_id: string | null;
  created_at: string;
  actor?: { full_name: string; role: string } | null;
};

export type EducationalContentDetail = EducationalContent & {
  attachments: ContentAttachment[];
  versions: ContentVersion[];
  workflow: ContentWorkflowEntry[];
};

export type ContentStats = {
  total: number;
  published: number;
  drafts: number;
  total_views: number;
  trends: {
    total: number | null;
    published: number | null;
    drafts: number | null;
    total_views: number | null;
  } | null;
  by_category: { category: string; count: number }[];
  top_performing: {
    id: string;
    title: string;
    thumbnail_url: string | null;
    views: number;
    engagement_rate: number;
  }[];
};

export type EducationalContentCreate = {
  title: string;
  slug: string;
  body: string;
  short_description?: string | undefined;
  category?: string | undefined;
  language?: string | undefined;
  audience?: ContentAudience | undefined;
  is_published?: boolean | undefined;
  thumbnail_url?: string | undefined;
};

export type EducationalContentUpdate = {
  title?: string | undefined;
  slug?: string | undefined;
  body?: string | undefined;
  short_description?: string | undefined;
  category?: string | undefined;
  language?: string | undefined;
  audience?: ContentAudience | undefined;
  is_published?: boolean | undefined;
  thumbnail_url?: string | null | undefined;
  /** Optional note attached to the version snapshot created on update. */
  version_note?: string | undefined;
};
