export async function onRequest(context) {
  const { request } = context;
  const incomingUrl = new URL(request.url);
  const targetUrl = `https://vndmtrx.goatcounter.com/count${incomingUrl.search}`;

  const headers = new Headers();
  const clientIp = request.headers.get("CF-Connecting-IP");
  if (clientIp) {
    headers.set("X-Forwarded-For", clientIp);
  }
  for (const name of ["User-Agent", "Referer", "Accept-Language"]) {
    const value = request.headers.get(name);
    if (value) {
      headers.set(name, value);
    }
  }

  const response = await fetch(targetUrl, {
    method: request.method,
    headers,
  });

  return new Response(response.body, {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("Content-Type") || "image/gif",
      "Cache-Control": "no-store",
    },
  });
}
