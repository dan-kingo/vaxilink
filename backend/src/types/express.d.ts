import type { AuthProfile } from "../modules/auth/types/auth.types.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthProfile;
    }
  }
}

export {};
