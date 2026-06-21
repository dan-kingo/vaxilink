/**
 * Lightweight auth-presence cookie used only for server-side route protection
 * (see middleware.ts). It carries the role, NOT the access token — the access
 * token stays in the Zustand store / localStorage and is sent as a Bearer header
 * by the axios layer. The cookie lets Next.js middleware redirect unauthenticated
 * or non-admin visitors before the protected page renders, closing the gap where
 * a dashboard route briefly painted before the client-side guard ran.
 *
 * It is intentionally low-trust: it gates routing only. Every API call is still
 * authorized by the backend against the real Bearer token, so a forged cookie
 * grants no data access.
 */

const COOKIE_NAME = "vx_auth";

export type AuthCookiePayload = { role: string };

function isSecure(): boolean {
  return typeof window !== "undefined" && window.location.protocol === "https:";
}

/** Write/refresh the presence cookie from the current profile role. */
export function setAuthCookie(role: string): void {
  if (typeof document === "undefined") return;
  const maxAge = 60 * 60 * 24 * 7; // 7 days; refreshed on each login/refresh
  const secure = isSecure() ? "; Secure" : "";
  document.cookie = `${COOKIE_NAME}=${encodeURIComponent(role)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

/** Clear the presence cookie on logout / auth failure. */
export function clearAuthCookie(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export const AUTH_COOKIE_NAME = COOKIE_NAME;
