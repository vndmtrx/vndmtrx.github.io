export async function onRequest(context) {
  const assetUrl = new URL("/coffee.html", context.request.url);
  const assetResponse = await context.env.ASSETS.fetch(assetUrl);

  const headers = new Headers(assetResponse.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "public, max-age=3600");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("X-Clacks-Overhead", "GNU Terry Pratchett");

  const body = context.request.method === "HEAD" ? null : assetResponse.body;

  return new Response(body, {
    status: 418,
    statusText: "I'm a teapot",
    headers,
  });
}
