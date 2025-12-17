// frontend/proxy.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Add routes that require authentication
const protectedRoutes = ["/account", "/orders", "/admin", "/checkout"];
// Add routes that should redirect if already authenticated
const authRoutes = ["/login", "/signup"];

export function proxy(request: NextRequest) {
  const authToken = request.cookies.get("auth-token")?.value;
  const pathname = request.nextUrl.pathname;

  // Check if the route is protected and user is not authenticated
  if (
    protectedRoutes.some((route) => pathname.startsWith(route)) &&
    !authToken
  ) {
    const url = new URL("/login", request.url);
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  // Redirect authenticated users away from auth pages unless they have a redirect param
  if (authRoutes.some((route) => pathname.startsWith(route)) && authToken) {
    const redirectParam = request.nextUrl.searchParams.get("redirect");

    // If there's a redirect param, allow access to login page
    // This handles cases where the user might be logged in but the token is invalid
    if (!redirectParam) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\..*|_next).*)",
  ],
};

