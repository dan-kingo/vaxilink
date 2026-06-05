import type { AuthSessionPayload } from "../types/auth.types.js";

export function mapSession(session: any): AuthSessionPayload {
  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresIn: session.expires_in,
    tokenType: session.token_type,
  };
}
