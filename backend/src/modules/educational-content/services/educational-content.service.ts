import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type { EducationalContent, EducationalContentCreate, EducationalContentUpdate } from "../types/educational-content.types.js";

const supabase = getSupabaseClient();

const SELECT_FIELDS = "id, title, slug, body, category, audience, is_published, media_type, media_url, created_by_profile_id, published_at, created_at, updated_at";

export async function createContent(input: EducationalContentCreate, profileId: string): Promise<EducationalContent> {
  const { data, error } = await supabase
    .from("educational_content")
    .insert({
      title: input.title,
      slug: input.slug,
      body: input.body,
      category: input.category ?? null,
      audience: input.audience ?? "all",
      is_published: input.is_published ?? false,
      created_by_profile_id: profileId,
      published_at: input.is_published ? new Date().toISOString() : null,
    })
    .select(SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") throw new ApiError("Content with this slug already exists", 409);
    throw new ApiError(error.message, 400);
  }

  return data as EducationalContent;
}

export async function getContentById(id: string): Promise<EducationalContent> {
  const { data, error } = await supabase
    .from("educational_content")
    .select(SELECT_FIELDS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("Content not found", 404);
  return data as EducationalContent;
}

export async function listContent(params: {
  page: number;
  limit: number;
  audience?: string | undefined;
  is_published?: boolean | undefined;
  category?: string | undefined;
  search?: string | undefined;
}) {
  const page = Math.max(1, params.page);
  const limit = Math.min(100, Math.max(1, params.limit));
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  let query = supabase
    .from("educational_content")
    .select(SELECT_FIELDS, { count: "exact" })
    .order("created_at", { ascending: false });

  if (params.audience) query = query.eq("audience", params.audience);
  if (params.is_published !== undefined) query = query.eq("is_published", params.is_published);
  if (params.category) query = query.eq("category", params.category);
  if (params.search) query = query.or(`title.ilike.%${params.search}%,body.ilike.%${params.search}%`);

  const { data, count, error } = await query.range(from, to);

  if (error) throw new ApiError(error.message, 500);
  return {
    data: (data as EducationalContent[]) || [],
    total: count || 0,
    page,
    limit,
  };
}

export async function updateContent(id: string, updates: EducationalContentUpdate): Promise<EducationalContent> {
  const safeFields: (keyof EducationalContentUpdate)[] = [
    "title", "slug", "body", "category", "audience", "is_published",
  ];

  const payload: Record<string, unknown> = {};
  for (const field of safeFields) {
    const val = updates[field];
    if (val !== undefined) {
      payload[field] = val;
    }
  }

  if (updates.is_published === true) {
    payload.published_at = new Date().toISOString();
  }

  if (Object.keys(payload).length === 0) {
    throw new ApiError("No valid fields to update", 400);
  }

  const { data, error } = await supabase
    .from("educational_content")
    .update(payload)
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") throw new ApiError("Content with this slug already exists", 409);
    throw new ApiError(error.message, 400);
  }

  return data as EducationalContent;
}

export async function uploadContentMedia(
  id: string,
  mediaType: "image" | "audio" | "video",
  mediaUrl: string,
): Promise<EducationalContent> {
  const { data, error } = await supabase
    .from("educational_content")
    .update({ media_type: mediaType, media_url: mediaUrl })
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as EducationalContent;
}

export async function deleteContent(id: string): Promise<void> {
  const { error } = await supabase
    .from("educational_content")
    .delete()
    .eq("id", id);

  if (error) throw new ApiError(error.message, 400);
}

export async function publishContent(id: string): Promise<EducationalContent> {
  const { data, error } = await supabase
    .from("educational_content")
    .update({ is_published: true, published_at: new Date().toISOString() })
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as EducationalContent;
}

export async function unpublishContent(id: string): Promise<EducationalContent> {
  const { data, error } = await supabase
    .from("educational_content")
    .update({ is_published: false, published_at: null })
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as EducationalContent;
}
