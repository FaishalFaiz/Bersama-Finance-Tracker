import { NextResponse, type NextRequest } from "next/server";
import { redirectWithCookies, updateSession } from "@/lib/supabase/proxy";

/** Routes that require a signed-in user. */
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/riwayat",
  "/dompet",
  "/anggaran",
  "/laporan",
  "/pengaturan",
];

/** Public auth pages: signed-in users get redirected away from these. */
const AUTH_ROUTES = ["/login", "/register"];

function isProtected(pathname: string) {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function withSecurityHeaders(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  );
  return response;
}

export async function proxy(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  // Check if user's email is verified for protected routes
  if (user && user.email_confirmed_at === null && isProtected(pathname)) {
    const verifyUrl = new URL("/auth/verify-email", request.url);
    verifyUrl.searchParams.set("next", `${pathname}${search}`);
    return withSecurityHeaders(redirectWithCookies(response, verifyUrl));
  }

  if (!user && isProtected(pathname)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return withSecurityHeaders(redirectWithCookies(response, loginUrl));
  }

  if (user && AUTH_ROUTES.includes(pathname)) {
    return withSecurityHeaders(
      redirectWithCookies(response, new URL("/dashboard", request.url)),
    );
  }

  return withSecurityHeaders(response);
}

export const config = {
  matcher: [
    /*
     * Run on everything except:
     * - API routes (Telegram webhook verifies its own secret)
     * - Next internals and static assets
     * - files with an extension (images, fonts, etc.)
     */
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|txt|xml)$).*)",
  ],
};
