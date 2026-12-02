// Password gate for the `mobius-nav` Cloudflare deployment.
//
// `wrangler.jsonc` routes `/prototypes/*` through this script first
// (`run_worker_first`); every other path is served straight from the static
// assets. The old pre-move URLs in `_redirects` 301 into `/prototypes/`, so
// they end up here too.
//
// HTTP Basic auth: the browser shows its own sign-in prompt and then sends the
// credentials with every request, so CSS, JS and data files inside a prototype
// are protected as well as its pages. Any username is accepted; only the
// password is checked.
//
// The password is the `PROTOTYPE_PASSWORD` secret, never a value in this
// repository, which is public. Without it the gate fails closed.

const REALM = "Buckholt prototypes";

export default {
  async fetch(request, env) {
    // A path with no matching asset also reaches the script; outside the
    // prototypes, let the assets answer it with their normal 404.
    const { pathname } = new URL(request.url);
    if (pathname !== "/prototypes" && !pathname.startsWith("/prototypes/")) {
      return env.ASSETS.fetch(request);
    }

    const expected = env.PROTOTYPE_PASSWORD;
    if (!expected) {
      return new Response("Prototypes are unavailable: no password is configured.", {
        status: 503,
        headers: privateHeaders({ "Content-Type": "text/plain; charset=utf-8" }),
      });
    }

    if (!(await isAuthorised(request, expected))) {
      return new Response("Password required.", {
        status: 401,
        headers: privateHeaders({
          "Content-Type": "text/plain; charset=utf-8",
          "WWW-Authenticate": `Basic realm="${REALM}", charset="UTF-8"`,
        }),
      });
    }

    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    for (const [name, value] of Object.entries(privateHeaders())) headers.set(name, value);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};

async function isAuthorised(request, expected) {
  const header = request.headers.get("Authorization") || "";
  const match = header.match(/^Basic\s+(.+)$/i);
  if (!match) return false;

  let decoded;
  try {
    decoded = new TextDecoder().decode(Uint8Array.from(atob(match[1]), (c) => c.charCodeAt(0)));
  } catch {
    return false;
  }
  const separator = decoded.indexOf(":");
  if (separator === -1) return false;

  return timingSafeEqual(decoded.slice(separator + 1), expected);
}

// Hash both sides first so the comparison takes the same time whatever the
// lengths, then compare the digests in constant time.
async function timingSafeEqual(a, b) {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ]);
  return crypto.subtle.timingSafeEqual(hashA, hashB);
}

// Authorised responses must never be stored by a shared cache, or the next
// visitor would get them without a password.
function privateHeaders(extra = {}) {
  return {
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow",
    ...extra,
  };
}
