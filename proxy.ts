import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

function getJwtSecret(): Uint8Array | null {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (secret && secret.trim().length >= 16) {
    return new TextEncoder().encode(secret.trim());
  }
  if (process.env.NODE_ENV !== "production") {
    return new TextEncoder().encode("dev_only_ignou_admin_jwt_secret_change_in_prod");
  }
  return null;
}

const COOKIE_NAME = "ignou_admin_session";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Only protect /admin routes
  if (pathname.startsWith("/admin")) {
    const secret = getJwtSecret();

    // Allow public access to login page
    if (pathname === "/admin/login" || pathname === "/admin/login/") {
      const token = request.cookies.get(COOKIE_NAME)?.value;
      if (token && secret) {
        try {
          await jwtVerify(token, secret);
          return NextResponse.redirect(new URL("/admin/dashboard", request.url));
        } catch {
          // Token invalid, proceed to login
        }
      }
      return NextResponse.next();
    }

    // Protect all other /admin routes
    const token = request.cookies.get(COOKIE_NAME)?.value;
    if (!token || !secret) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("from", pathname);
      return NextResponse.redirect(loginUrl);
    }

    try {
      await jwtVerify(token, secret);
      return NextResponse.next();
    } catch {
      // Invalid/expired token
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("from", pathname);
      loginUrl.searchParams.set("error", "session_expired");
      const response = NextResponse.redirect(loginUrl);
      response.cookies.delete(COOKIE_NAME);
      return response;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
