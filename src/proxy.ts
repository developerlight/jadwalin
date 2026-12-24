import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

// Cache to reduce DB queries (30-second TTL)
const statusCache = new Map<
  string,
  { status: boolean; deletedAt: Date | string | null; timestamp: number }
>();
const CACHE_DURATION = 30000; // 30 seconds

export default auth(async (req: any) => {
  const isAuthenticated = !!req.auth;
  const isAuthPage = req.nextUrl.pathname.startsWith("/login");

  if (isAuthPage) {
    // Akun nonaktif masih membawa sesi lama. Tanpa pengecualian ini terjadi pengalihan berulang.
    if (isAuthenticated && !req.nextUrl.searchParams.has("error")) {
      return NextResponse.redirect(new URL("/", req.url));
    }
    return NextResponse.next();
  }

  if (!isAuthenticated) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Check user status for authenticated users
  if (isAuthenticated && req.auth?.user?.id) {
    const userId = req.auth.user.id;
    const cached = statusCache.get(userId);
    const now = Date.now();

    let isActive = true;
    let deletedAt: Date | string | null = null;

    if (cached && now - cached.timestamp < CACHE_DURATION) {
      // Use cached value
      isActive = cached.status;
      deletedAt = cached.deletedAt;
    } else {
      // Fetch from DB
      const user = await db()
        .orm.public.User.select("status", "deletedAt")
        .first({ id: userId });

      if (!user) {
        statusCache.delete(userId);
        return NextResponse.redirect(new URL("/login?error=AccountDeactivated", req.url));
      }

      isActive = user.status;
      deletedAt = user.deletedAt;

      // Update cache
      statusCache.set(userId, {
        status: isActive,
        deletedAt: deletedAt,
        timestamp: now,
      });
    }

    // Block inactive users
    if (!isActive || deletedAt) {
      statusCache.delete(userId);
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("error", "AccountDeactivated");
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
