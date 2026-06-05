import { getSupabaseClient } from "../database/index.js";
import config from "../config/index.js";
import ApiError from "../errors/ApiError.js";

const AVATAR_BUCKET = "avatars";

function getPublicUrl(filePath: string): string {
  const base = config.supabaseUrl;
  return `${base}/storage/v1/object/public/${AVATAR_BUCKET}/${filePath}`;
}

export async function initStorageBucket(): Promise<void> {
  const supabase = getSupabaseClient();

  const { data: buckets } = await supabase.storage.listBuckets();
  const exists = buckets?.some((b) => b.name === AVATAR_BUCKET);

  if (!exists) {
    const { error: createError } = await supabase.storage.createBucket(
      AVATAR_BUCKET,
      { public: true },
    );
    if (createError) {
      // eslint-disable-next-line no-console
      console.error(`Failed to create ${AVATAR_BUCKET} bucket:`, createError.message);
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

  const exists = buckets?.some((b) => b.name === AVATAR_BUCKET);
  if (exists) return;

  const { error: createError } = await supabase.storage.createBucket(
    AVATAR_BUCKET,
    { public: true },
  );

  if (createError) {
    throw new ApiError(
      `Failed to create ${AVATAR_BUCKET} bucket: ${createError.message}`,
      500,
    );
  }
}

export async function uploadAvatar(
  profileId: string,
  buffer: globalThis.Buffer,
  mimeType: string,
): Promise<string> {
  const ext = mimeType.split("/")[1] ?? "jpg";
  const filePath = `${profileId}/${Date.now()}.${ext}`;

  const supabase = getSupabaseClient();

  const { error } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(filePath, buffer, {
      contentType: mimeType,
      upsert: false,
    });

  if (error) {
    throw new ApiError(`Avatar upload failed: ${error.message}`, 500);
  }

  return getPublicUrl(filePath);
}

export async function deleteAvatar(publicUrl: string): Promise<void> {
  const supabase = getSupabaseClient();
  const base = config.supabaseUrl;
  const prefix = `${base}/storage/v1/object/public/${AVATAR_BUCKET}/`;
  if (!publicUrl.startsWith(prefix)) return;

  const filePath = publicUrl.slice(prefix.length);
  const { error } = await supabase.storage
    .from(AVATAR_BUCKET)
    .remove([filePath]);

  if (error) {
    throw new ApiError(`Avatar deletion failed: ${error.message}`, 500);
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
