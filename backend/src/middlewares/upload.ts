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

const FIVE_MB = 5 * 1024 * 1024;
const TEN_MB = 10 * 1024 * 1024;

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

export const uploadAvatar = imageUpload.single("avatar");
export const uploadPhoto = imageUpload.single("photo");
export const uploadCsv = csvUpload.single("file");
export default imageUpload;
