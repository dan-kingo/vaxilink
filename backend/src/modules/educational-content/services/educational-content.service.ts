import { getSupabaseClient } from "../../../database/index.js";
import ApiError from "../../../errors/ApiError.js";
import type {
  ContentAttachment,
  ContentStats,
  ContentVersion,
  ContentWorkflowEntry,
  ContentWorkflowStage,
  EducationalContent,
  EducationalContentCreate,
  EducationalContentDetail,
  EducationalContentUpdate,
} from "../types/educational-content.types.js";

const supabase = getSupabaseClient();

const SELECT_FIELDS =
  "id, title, slug, body, short_description, category, language, audience, is_published, workflow_status, media_type, media_url, thumbnail_url, views, engagement_rate, created_by_profile_id, published_at, created_at, updated_at";

async function recordWorkflow(
  contentId: string,
  stage: ContentWorkflowStage,
  note: string | null,
  actorId: string | null,
): Promise<void> {
  await supabase.from("content_workflow_history").insert({
    content_id: contentId,
    stage,
    note,
    actor_profile_id: actorId,
  });
}

async function snapshotVersion(
  content: EducationalContent,
  note: string | null,
  actorId: string | null,
): Promise<void> {
  const { data } = await supabase
    .from("content_versions")
    .select("version_number")
    .eq("content_id", content.id)
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  const next = ((data as { version_number: number } | null)?.version_number ?? 0) + 1;
  await supabase.from("content_versions").insert({
    content_id: content.id,
    version_number: next,
    label: `${next}.0`,
    title: content.title,
    body: content.body,
    note,
    created_by_profile_id: actorId,
  });
}

// --- CRUD --------------------------------------------------------------------

export async function createContent(
  input: EducationalContentCreate,
  profileId: string,
): Promise<EducationalContent> {
  const { data, error } = await supabase
    .from("educational_content")
    .insert({
      title: input.title,
      slug: input.slug,
      body: input.body,
      short_description: input.short_description ?? null,
      category: input.category ?? null,
      language: input.language ?? "English",
      audience: input.audience ?? "all",
      is_published: input.is_published ?? false,
      workflow_status: input.is_published ? "published" : "draft",
      thumbnail_url: input.thumbnail_url ?? null,
      created_by_profile_id: profileId,
      published_at: input.is_published ? new Date().toISOString() : null,
    })
    .select(SELECT_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") throw new ApiError("Content with this slug already exists", 409);
    throw new ApiError(error.message, 400);
  }

  const content = data as EducationalContent;
  await snapshotVersion(content, "Draft created.", profileId);
  await recordWorkflow(content.id, "draft", "Draft created.", profileId);
  if (content.is_published) {
    await recordWorkflow(content.id, "published", "Published on creation.", profileId);
  }
  return content;
}

export async function getContentById(id: string): Promise<EducationalContentDetail> {
  const { data, error } = await supabase
    .from("educational_content")
    .select(SELECT_FIELDS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("Content not found", 404);

  const [attachmentsRes, versionsRes, workflowRes] = await Promise.all([
    supabase
      .from("content_media_attachments")
      .select("id, content_id, file_name, file_url, file_size, content_type, created_at")
      .eq("content_id", id)
      .order("created_at", { ascending: true }),
    supabase
      .from("content_versions")
      .select(
        "id, content_id, version_number, label, title, body, note, created_by_profile_id, created_at, created_by:created_by_profile_id (full_name, role)",
      )
      .eq("content_id", id)
      .order("version_number", { ascending: false }),
    supabase
      .from("content_workflow_history")
      .select(
        "id, content_id, stage, note, actor_profile_id, created_at, actor:actor_profile_id (full_name, role)",
      )
      .eq("content_id", id)
      .order("created_at", { ascending: true }),
  ]);

  if (attachmentsRes.error) throw new ApiError(attachmentsRes.error.message, 500);
  if (versionsRes.error) throw new ApiError(versionsRes.error.message, 500);
  if (workflowRes.error) throw new ApiError(workflowRes.error.message, 500);

  return {
    ...(data as EducationalContent),
    attachments: (attachmentsRes.data as ContentAttachment[]) ?? [],
    versions: (versionsRes.data as unknown as ContentVersion[]) ?? [],
    workflow: (workflowRes.data as unknown as ContentWorkflowEntry[]) ?? [],
  };
}

export async function listContent(params: {
  page: number;
  limit: number;
  audience?: string[] | undefined;
  is_published?: boolean | undefined;
  category?: string | undefined;
  language?: string | undefined;
  search?: string | undefined;
  start_date?: string | undefined;
  end_date?: string | undefined;
}) {
  const page = Math.max(1, params.page);
  const limit = Math.min(100, Math.max(1, params.limit));
  const from = (page - 1) * limit;
  const to = page * limit - 1;

  let query = supabase
    .from("educational_content")
    .select(SELECT_FIELDS, { count: "exact" })
    .order("created_at", { ascending: false });

  if (params.audience && params.audience.length) query = query.in("audience", params.audience);
  if (params.is_published !== undefined) query = query.eq("is_published", params.is_published);
  if (params.category) query = query.eq("category", params.category);
  if (params.language) query = query.eq("language", params.language);
  if (params.start_date) query = query.gte("created_at", params.start_date);
  if (params.end_date) query = query.lte("created_at", params.end_date);
  if (params.search) {
    const term = params.search.replace(/[%,]/g, "");
    query = query.or(`title.ilike.%${term}%,body.ilike.%${term}%`);
  }

  const { data, count, error } = await query.range(from, to);
  if (error) throw new ApiError(error.message, 500);

  return {
    data: (data as EducationalContent[]) || [],
    total: count || 0,
    page,
    limit,
  };
}

// --- Stats -------------------------------------------------------------------

export async function getContentStats(range: {
  start_date?: string | undefined;
  end_date?: string | undefined;
}): Promise<ContentStats> {
  const { start_date, end_date } = range;

  const countWith = async (
    start: string | undefined,
    end: string | undefined,
    apply: (q: ReturnType<typeof base>) => ReturnType<typeof base> = (q) => q,
  ): Promise<number> => {
    let q = base();
    if (start) q = q.gte("created_at", start);
    if (end) q = q.lte("created_at", end);
    q = apply(q);
    const { count, error } = await q;
    if (error) throw new ApiError(error.message, 500);
    return count ?? 0;
  };

  function base() {
    return supabase.from("educational_content").select("*", { count: "exact", head: true });
  }

  const sumViews = async (start: string | undefined, end: string | undefined): Promise<number> => {
    let q = supabase.from("educational_content").select("views");
    if (start) q = q.gte("created_at", start);
    if (end) q = q.lte("created_at", end);
    const { data, error } = await q;
    if (error) throw new ApiError(error.message, 500);
    return (data as { views: number }[]).reduce((sum, r) => sum + (r.views ?? 0), 0);
  };

  const [total, published, drafts, totalViews] = await Promise.all([
    countWith(start_date, end_date),
    countWith(start_date, end_date, (q) => q.eq("is_published", true)),
    countWith(start_date, end_date, (q) => q.eq("is_published", false)),
    sumViews(start_date, end_date),
  ]);

  // Category breakdown (within range).
  let catQuery = supabase.from("educational_content").select("category");
  if (start_date) catQuery = catQuery.gte("created_at", start_date);
  if (end_date) catQuery = catQuery.lte("created_at", end_date);
  const { data: catRows, error: catErr } = await catQuery;
  if (catErr) throw new ApiError(catErr.message, 500);
  const catCounts = new Map<string, number>();
  for (const row of (catRows as { category: string | null }[]) ?? []) {
    const key = row.category ?? "Uncategorized";
    catCounts.set(key, (catCounts.get(key) ?? 0) + 1);
  }
  const byCategory = [...catCounts.entries()]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  // Top performing (published, by views).
  let topQuery = supabase
    .from("educational_content")
    .select("id, title, thumbnail_url, views, engagement_rate")
    .eq("is_published", true)
    .order("views", { ascending: false })
    .limit(5);
  if (start_date) topQuery = topQuery.gte("created_at", start_date);
  if (end_date) topQuery = topQuery.lte("created_at", end_date);
  const { data: topRows, error: topErr } = await topQuery;
  if (topErr) throw new ApiError(topErr.message, 500);

  let trends: ContentStats["trends"] = null;
  if (start_date && end_date) {
    const startMs = new Date(start_date).getTime();
    const endMs = new Date(end_date).getTime();
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs > startMs) {
      const prevEnd = new Date(startMs - 1).toISOString();
      const prevStart = new Date(startMs - (endMs - startMs)).toISOString();
      const [pTotal, pPublished, pDrafts, pViews] = await Promise.all([
        countWith(prevStart, prevEnd),
        countWith(prevStart, prevEnd, (q) => q.eq("is_published", true)),
        countWith(prevStart, prevEnd, (q) => q.eq("is_published", false)),
        sumViews(prevStart, prevEnd),
      ]);
      const pct = (cur: number, prev: number) =>
        prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null;
      trends = {
        total: pct(total, pTotal),
        published: pct(published, pPublished),
        drafts: pct(drafts, pDrafts),
        total_views: pct(totalViews, pViews),
      };
    }
  }

  return {
    total,
    published,
    drafts,
    total_views: totalViews,
    trends,
    by_category: byCategory,
    top_performing: (topRows as ContentStats["top_performing"]) ?? [],
  };
}

// --- Update / workflow -------------------------------------------------------

export async function updateContent(
  id: string,
  updates: EducationalContentUpdate,
  actorId: string,
): Promise<EducationalContentDetail> {
  const safeFields: (keyof EducationalContentUpdate)[] = [
    "title",
    "slug",
    "body",
    "short_description",
    "category",
    "language",
    "audience",
    "is_published",
    "thumbnail_url",
  ];

  const payload: Record<string, unknown> = {};
  for (const field of safeFields) {
    const val = updates[field];
    if (val !== undefined) payload[field] = val;
  }

  if (updates.is_published === true) {
    payload.published_at = new Date().toISOString();
    payload.workflow_status = "published";
  } else if (updates.is_published === false) {
    payload.published_at = null;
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

  const content = data as EducationalContent;
  await snapshotVersion(content, updates.version_note ?? "Content updated.", actorId);
  if (updates.is_published === true) {
    await recordWorkflow(id, "published", "Published.", actorId);
  }

  return getContentById(id);
}

export async function transitionWorkflow(
  id: string,
  stage: ContentWorkflowStage,
  note: string | undefined,
  actorId: string,
): Promise<EducationalContentDetail> {
  const updates: Record<string, unknown> = { workflow_status: stage };
  if (stage === "published") {
    updates.is_published = true;
    updates.published_at = new Date().toISOString();
  }

  const { error } = await supabase.from("educational_content").update(updates).eq("id", id);
  if (error) throw new ApiError(error.message, 400);

  await recordWorkflow(id, stage, note ?? null, actorId);
  return getContentById(id);
}

export async function incrementContentViews(id: string): Promise<{ views: number }> {
  const { data, error } = await supabase
    .from("educational_content")
    .select("views")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new ApiError(error.message, 500);
  if (!data) throw new ApiError("Content not found", 404);

  const views = ((data as { views: number }).views ?? 0) + 1;
  const { error: updateErr } = await supabase
    .from("educational_content")
    .update({ views })
    .eq("id", id);
  if (updateErr) throw new ApiError(updateErr.message, 400);
  return { views };
}

// --- Media (single legacy media_url) ----------------------------------------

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

export async function setContentThumbnail(
  id: string,
  thumbnailUrl: string,
): Promise<EducationalContent> {
  const { data, error } = await supabase
    .from("educational_content")
    .update({ thumbnail_url: thumbnailUrl })
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();
  if (error) throw new ApiError(error.message, 400);
  return data as EducationalContent;
}

// --- Media attachments (multiple) -------------------------------------------

export async function addContentAttachment(
  id: string,
  attachment: {
    file_name: string;
    file_url: string;
    file_size: number;
    content_type: string | null;
  },
  uploaderId: string,
): Promise<ContentAttachment> {
  const { data, error } = await supabase
    .from("content_media_attachments")
    .insert({
      content_id: id,
      file_name: attachment.file_name,
      file_url: attachment.file_url,
      file_size: attachment.file_size,
      content_type: attachment.content_type,
      uploaded_by_profile_id: uploaderId,
    })
    .select("id, content_id, file_name, file_url, file_size, content_type, created_at")
    .single();
  if (error) throw new ApiError(error.message, 400);
  return data as ContentAttachment;
}

export async function deleteContentAttachment(attachmentId: string): Promise<void> {
  const { error } = await supabase
    .from("content_media_attachments")
    .delete()
    .eq("id", attachmentId);
  if (error) throw new ApiError(error.message, 400);
}

// --- Delete / publish toggles ------------------------------------------------

export async function deleteContent(id: string): Promise<void> {
  const { error } = await supabase.from("educational_content").delete().eq("id", id);
  if (error) throw new ApiError(error.message, 400);
}

export async function publishContent(id: string, actorId: string): Promise<EducationalContentDetail> {
  return transitionWorkflow(id, "published", "Published.", actorId);
}

export async function unpublishContent(id: string): Promise<EducationalContent> {
  const { data, error } = await supabase
    .from("educational_content")
    .update({ is_published: false, published_at: null, workflow_status: "draft" })
    .eq("id", id)
    .select(SELECT_FIELDS)
    .single();

  if (error) throw new ApiError(error.message, 400);
  return data as EducationalContent;
}
