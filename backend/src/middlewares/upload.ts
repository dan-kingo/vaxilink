import multer from "multer";
import ApiError from "../errors/ApiError.js";

const IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];

const CSV_MIME_TYPES = [
  "text/csv",
  "text/plain",
  "application/csv",
  "application/vnd.ms-excel",
];

const EDU_MEDIA_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/ogg",
  "audio/aac",
  "video/mp4",
  "video/mpeg",
  "video/webm",
  "video/quicktime",
];

const FEEDBACK_ATTACHMENT_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "application/pdf",
];

const FIVE_MB = 5 * 1024 * 1024;
const TEN_MB = 10 * 1024 * 1024;
const FIFTY_MB = 50 * 1024 * 1024;

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: FIVE_MB },
  fileFilter: (_req, file, cb) => {
    if (IMAGE_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new ApiError(
          `Invalid file type. Allowed: ${IMAGE_MIME_TYPES.join(", ")}`,
          400,
        ),
      );
    }
  },
});

const csvUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: TEN_MB },
  fileFilter: (_req, file, cb) => {
    if (CSV_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new ApiError(
          `Invalid file type. Allowed: CSV files only`,
          400,
        ),
      );
    }
  },
});

const educationalMediaUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: FIFTY_MB },
  fileFilter: (_req, file, cb) => {
    if (EDU_MEDIA_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new ApiError(
          "Invalid file type. Allowed: JPEG, PNG, WebP, MP3, WAV, OGG, AAC, MP4, WebM, MOV",
          400,
        ),
      );
    }
  },
});

const feedbackAttachmentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: TEN_MB },
  fileFilter: (_req, file, cb) => {
    if (FEEDBACK_ATTACHMENT_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new ApiError(
          "Invalid file type. Allowed: JPEG, PNG, WebP, AVIF, PDF",
          400,
        ),
      );
    }
  },
});

const contentAttachmentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: FIFTY_MB },
  fileFilter: (_req, file, cb) => {
    if (EDU_MEDIA_MIME_TYPES.includes(file.mimetype) || file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(
        new ApiError(
          "Invalid file type. Allowed: images, audio, video, PDF",
          400,
        ),
      );
    }
  },
});

export const uploadAvatar = imageUpload.single("avatar");
export const uploadFeedbackAttachment = feedbackAttachmentUpload.single("file");
export const uploadContentAttachment = contentAttachmentUpload.single("file");
export const uploadContentThumbnail = imageUpload.single("thumbnail");
export const uploadPhoto = imageUpload.single("photo");
export const uploadCsv = csvUpload.single("file");
export const uploadEducationalMedia = educationalMediaUpload.single("media");
export default imageUpload;
