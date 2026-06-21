import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/auth-cookie";

/**
 * Server-side route protection for the admin dashboard.
 *
 * The matcher below covers every protected (dashboard) route. Unauthenticated
 * visitors are redirected to /login before the page renders; authenticated
 * non-admins are bounced too (the portal is admin-only). Authenticated admins
 * who hit /login are sent on to /dashboard.
 *
 * This gates ROUTING only. The presence cookie carries the role, not a token —
 * all data access is still authorized by the backend against the Bearer token,
 * so a forged cookie yields no data.
 */

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/coverage-analytics",
  "/zero-dose",
  "/education",
  "/feedback",
  "/users",
  "/notifications",
  "/settings",
];

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const role = req.cookies.get(AUTH_COOKIE_NAME)?.value;
  const isAdmin = role === "admin";

  // Signed-in admin landing on /login → send to the dashboard.
  if (pathname === "/login" && isAdmin) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  if (isProtected(pathname) && !isAdmin) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/dashboard/:path*",
    "/coverage-analytics/:path*",
    "/zero-dose/:path*",
    "/education/:path*",
    "/feedback/:path*",
    "/users/:path*",
    "/notifications/:path*",
    "/settings/:path*",
  ],
};
