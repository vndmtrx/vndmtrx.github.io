export async function onRequest() {
  const response = await fetch("https://gc.zgo.at/count.js");

  return new Response(response.body, {
    status: response.status,
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
