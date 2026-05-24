import { NextResponse } from "next/server";
import { auth } from "@/auth";

export default auth((req) => {
  const isMembers = req.nextUrl.pathname.startsWith("/members");
  if (isMembers && !req.auth) {
    const url = new URL("/login", req.url);
    url.searchParams.set("from", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
});

export const config = {
  matcher: ["/members/:path*"],
};
