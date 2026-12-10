
import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const password = process.env.APP_PASSWORD;

  // Public analyzer; protect only Knowledge Library APIs.
  if (!request.nextUrl.pathname.startsWith("/api/knowledge/")) {
    return NextResponse.next();
  }

  if (!password) {
    return NextResponse.json(
      { error: "Admin password is not configured." },
      { status: 503 }
    );
  }

  const auth = request.headers.get("authorization");

  if (auth?.startsWith("Basic ")) {
    try {
      const decoded = atob(auth.slice(6));
      const supplied = decoded.slice(decoded.indexOf(":") + 1);

      if (supplied === password) {
        return NextResponse.next();
      }
    } catch {}
  }

  return new NextResponse("Admin authentication required", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="SHYU-SOLVER Admin"'
    }
  });
}

export const config = {
  matcher: ["/api/knowledge/:path*"]
};
