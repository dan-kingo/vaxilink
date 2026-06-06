export type EducationalContent = {
  id: string;
  title: string;
  slug: string;
  body: string;
  audience: "caregiver" | "hew" | "admin" | "all";
  is_published: boolean;
  created_by_profile_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type EducationalContentCreate = {
  title: string;
  slug: string;
  body: string;
  audience?: "caregiver" | "hew" | "admin" | "all" | undefined;
  is_published?: boolean | undefined;
};

export type EducationalContentUpdate = {
  title?: string | undefined;
  slug?: string | undefined;
  body?: string | undefined;
  audience?: "caregiver" | "hew" | "admin" | "all" | undefined;
  is_published?: boolean | undefined;
};
