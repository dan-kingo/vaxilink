import multer from "multer";
import ApiError from "../errors/ApiError.js";

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];

const FIVE_MB = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: FIVE_MB },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new ApiError(
          `Invalid file type. Allowed: ${ALLOWED_MIME_TYPES.join(", ")}`,
          400,
        ),
      );
    }
  },
});

export const uploadAvatar = upload.single("avatar");
export default upload;
