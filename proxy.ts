import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions, supabaseEnv } from "@/lib/supabase/config";

const guestPaths = ["/login", "/signup", "/forgot-password"];

/** Refreshes the session cookie and keeps visitors on the right side of the login page. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabaseEnv();

  const supabase = createServerClient(url, key, {
    cookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
      },
    },
  });

  // Asks the auth server, so sessions that were revoked elsewhere are rejected too.
  const { data } = await supabase.auth.getUser();

  // Server Actions verify the user themselves and must answer in their own response format.
  if (request.headers.has("next-action")) return response;

  const { pathname } = request.nextUrl;
  const isGuestPath = guestPaths.includes(pathname);

  if (data.user && isGuestPath) return redirectTo("/");
  if (!data.user && !isGuestPath && pathname !== "/auth/confirm") return redirectTo("/login");
  return response;

  function redirectTo(path: string) {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.png|apple-icon.png|favicon.ico|robots.txt).*)"],
};
