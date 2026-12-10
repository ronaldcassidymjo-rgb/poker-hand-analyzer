import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const password = process.env.APP_PASSWORD;
  if (!password) return NextResponse.next();
  const auth = request.headers.get("authorization");
  if (auth) {
    const [scheme, encoded] = auth.split(" ");
    if (scheme === "Basic" && encoded) {
      try {
        const decoded = atob(encoded);
        const supplied = decoded.slice(decoded.indexOf(":") + 1);
        if (supplied === password) return NextResponse.next();
      } catch {}
    }
  }
  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Poker Hand Analyzer"' }
  });
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
