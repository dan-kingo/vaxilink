import { getSupabaseClient } from "../database/index.js";
import config from "../config/index.js";
import ApiError from "../errors/ApiError.js";
import axios from "axios";

const AVATAR_BUCKET = "avatars";
const CHILD_PHOTOS_BUCKET = "child-photos";
const EDUCATIONAL_MEDIA_BUCKET = "educational-media";
const FEEDBACK_ATTACHMENTS_BUCKET = "feedback-attachments";
const CONTENT_ATTACHMENTS_BUCKET = "content-attachments";
const BUCKETS = [
  AVATAR_BUCKET,
  CHILD_PHOTOS_BUCKET,
  EDUCATIONAL_MEDIA_BUCKET,
  FEEDBACK_ATTACHMENTS_BUCKET,
  CONTENT_ATTACHMENTS_BUCKET,
] as const;

function getPublicUrl(bucket: string, filePath: string): string {
  const base = config.supabaseUrl;
  return `${base}/storage/v1/object/public/${bucket}/${filePath}`;
}

export async function initStorageBucket(): Promise<void> {
  const supabase = getSupabaseClient();

  const { data: buckets } = await supabase.storage.listBuckets();
  const existingNames = buckets?.map((b) => b.name) ?? [];

  for (const bucket of BUCKETS) {
    if (!existingNames.includes(bucket)) {
      const { error: createError } = await supabase.storage.createBucket(
        bucket,
        { public: true },
      );
      if (createError) {
        // eslint-disable-next-line no-console
        console.error(`Failed to create ${bucket} bucket:`, createError.message);
      }
    }
  }
}

export async function ensureBucketExists(): Promise<void> {
  const supabase = getSupabaseClient();

  const { data: buckets, error: listError } =
    await supabase.storage.listBuckets();

  if (listError) {
    throw new ApiError(`Failed to list storage buckets: ${listError.message}`, 500);
  }

  const existingNames = buckets?.map((b) => b.name) ?? [];

  for (const bucket of BUCKETS) {
    if (existingNames.includes(bucket)) continue;

    const { error: createError } = await supabase.storage.createBucket(
      bucket,
      { public: true },
    );

    if (createError) {
      throw new ApiError(
        `Failed to create ${bucket} bucket: ${createError.message}`,
        500,
      );
    }
  }
}

export async function uploadAvatar(
  profileId: string,
  buffer: globalThis.Buffer,
  mimeType: string,
): Promise<string> {
  const ext = mimeType.split("/")[1] ?? "jpg";
  const filePath = `${profileId}/${Date.now()}.${ext}`;
  const url = `${config.supabaseUrl}/storage/v1/object/${AVATAR_BUCKET}/${filePath}`;

  let response;
  try {
    response = await axios.put(url, buffer, {
      headers: {
        Authorization: `Bearer ${config.supabaseServiceRoleKey}`,
        "Content-Type": mimeType,
        "x-upsert": "false",
      },
      validateStatus: () => true,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Unknown error";
    throw new ApiError(`Avatar upload failed: ${message}`, 500);
  }

  if (response.status >= 400) {
    throw new ApiError(
      `Avatar upload failed: ${(response.data as Record<string, unknown>)?.message ?? `HTTP ${response.status}`}`,
      response.status,
    );
  }

  return getPublicUrl(AVATAR_BUCKET, filePath);
}

export async function deleteAvatar(publicUrl: string): Promise<void> {
  const base = config.supabaseUrl;
  const prefix = `${base}/storage/v1/object/public/${AVATAR_BUCKET}/`;
  if (!publicUrl.startsWith(prefix)) return;

  const filePath = publicUrl.slice(prefix.length);
  const url = `${config.supabaseUrl}/storage/v1/object/${AVATAR_BUCKET}/${filePath}`;

  let response;
  try {
    response = await axios.delete(url, {
      headers: { Authorization: `Bearer ${config.supabaseServiceRoleKey}` },
      validateStatus: () => true,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Unknown error";
    throw new ApiError(`Avatar deletion failed: ${message}`, 500);
  }

  if (response.status >= 400) {
    throw new ApiError(
      `Avatar deletion failed: ${(response.data as Record<string, unknown>)?.message ?? `HTTP ${response.status}`}`,
      response.status,
    );
  }
}

export async function updateAvatar(
  profileId: string,
  buffer: globalThis.Buffer,
  mimeType: string,
  oldUrl: string | null,
): Promise<string> {
  if (oldUrl) {
    await deleteAvatar(oldUrl).catch(() => {});
  }
  return uploadAvatar(profileId, buffer, mimeType);
}

export async function deleteChildPhotoByUrl(publicUrl: string): Promise<void> {
  const base = config.supabaseUrl;
  const prefix = `${base}/storage/v1/object/public/${CHILD_PHOTOS_BUCKET}/`;
  if (!publicUrl.startsWith(prefix)) return;

  const filePath = publicUrl.slice(prefix.length);
  const url = `${config.supabaseUrl}/storage/v1/object/${CHILD_PHOTOS_BUCKET}/${filePath}`;

  let response;
  try {
    response = await axios.delete(url, {
      headers: { Authorization: `Bearer ${config.supabaseServiceRoleKey}` },
      validateStatus: () => true,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Unknown error";
    throw new ApiError(`Child photo deletion failed: ${message}`, 500);
  }

  if (response.status >= 400) {
    throw new ApiError(
      `Child photo deletion failed: ${(response.data as Record<string, unknown>)?.message ?? `HTTP ${response.status}`}`,
      response.status,
    );
  }
}

export async function uploadEducationalMedia(
  contentId: string,
  buffer: globalThis.Buffer,
  mimeType: string,
): Promise<string> {
  const ext = mimeType.split("/")[1] ?? "bin";
  const filePath = `${contentId}/${Date.now()}.${ext}`;
  const url = `${config.supabaseUrl}/storage/v1/object/${EDUCATIONAL_MEDIA_BUCKET}/${filePath}`;

  let response;
  try {
    response = await axios.put(url, buffer, {
      headers: {
        Authorization: `Bearer ${config.supabaseServiceRoleKey}`,
        "Content-Type": mimeType,
        "x-upsert": "false",
      },
      validateStatus: () => true,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Unknown error";
    throw new ApiError(`Educational media upload failed: ${message}`, 500);
  }

  if (response.status >= 400) {
    throw new ApiError(
      `Educational media upload failed: ${(response.data as Record<string, unknown>)?.message ?? `HTTP ${response.status}`}`,
      response.status,
    );
  }

  return getPublicUrl(EDUCATIONAL_MEDIA_BUCKET, filePath);
}

export async function uploadFeedbackAttachment(
  feedbackId: string,
  fileName: string,
  buffer: globalThis.Buffer,
  mimeType: string,
): Promise<string> {
  const ext = fileName.includes(".")
    ? fileName.slice(fileName.lastIndexOf(".") + 1)
    : (mimeType.split("/")[1] ?? "bin");
  const filePath = `${feedbackId}/${Date.now()}.${ext}`;
  const url = `${config.supabaseUrl}/storage/v1/object/${FEEDBACK_ATTACHMENTS_BUCKET}/${filePath}`;

  let response;
  try {
    response = await axios.put(url, buffer, {
      headers: {
        Authorization: `Bearer ${config.supabaseServiceRoleKey}`,
        "Content-Type": mimeType,
        "x-upsert": "false",
      },
      validateStatus: () => true,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Unknown error";
    throw new ApiError(`Feedback attachment upload failed: ${message}`, 500);
  }

  if (response.status >= 400) {
    throw new ApiError(
      `Feedback attachment upload failed: ${(response.data as Record<string, unknown>)?.message ?? `HTTP ${response.status}`}`,
      response.status,
    );
  }

  return getPublicUrl(FEEDBACK_ATTACHMENTS_BUCKET, filePath);
}

export async function uploadContentAttachment(
  contentId: string,
  fileName: string,
  buffer: globalThis.Buffer,
  mimeType: string,
): Promise<string> {
  const ext = fileName.includes(".")
    ? fileName.slice(fileName.lastIndexOf(".") + 1)
    : (mimeType.split("/")[1] ?? "bin");
  const filePath = `${contentId}/${Date.now()}.${ext}`;
  const url = `${config.supabaseUrl}/storage/v1/object/${CONTENT_ATTACHMENTS_BUCKET}/${filePath}`;

  let response;
  try {
    response = await axios.put(url, buffer, {
      headers: {
        Authorization: `Bearer ${config.supabaseServiceRoleKey}`,
        "Content-Type": mimeType,
        "x-upsert": "false",
      },
      validateStatus: () => true,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Unknown error";
    throw new ApiError(`Content attachment upload failed: ${message}`, 500);
  }

  if (response.status >= 400) {
    throw new ApiError(
      `Content attachment upload failed: ${(response.data as Record<string, unknown>)?.message ?? `HTTP ${response.status}`}`,
      response.status,
    );
  }

  return getPublicUrl(CONTENT_ATTACHMENTS_BUCKET, filePath);
}

export async function uploadChildPhoto(
  childId: string,
  buffer: globalThis.Buffer,
  mimeType: string,
  oldUrl: string | null,
): Promise<string> {
  if (oldUrl) {
    await deleteChildPhotoByUrl(oldUrl).catch(() => {});
  }

  const ext = mimeType.split("/")[1] ?? "jpg";
  const filePath = `${childId}/${Date.now()}.${ext}`;
  const url = `${config.supabaseUrl}/storage/v1/object/${CHILD_PHOTOS_BUCKET}/${filePath}`;

  let response;
  try {
    response = await axios.put(url, buffer, {
      headers: {
        Authorization: `Bearer ${config.supabaseServiceRoleKey}`,
        "Content-Type": mimeType,
        "x-upsert": "false",
      },
      validateStatus: () => true,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Unknown error";
    throw new ApiError(`Child photo upload failed: ${message}`, 500);
  }

  if (response.status >= 400) {
    throw new ApiError(
      `Child photo upload failed: ${(response.data as Record<string, unknown>)?.message ?? `HTTP ${response.status}`}`,
      response.status,
    );
  }

  return getPublicUrl(CHILD_PHOTOS_BUCKET, filePath);
}
