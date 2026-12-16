// Preloaded only by the two temporary Next.js test servers.
const originalFetch = globalThis.fetch;
const prefix = "https://x.com/AndresPB1981/status/190000000000000000";
globalThis.fetch = async (input, init) => {
  const target = new URL(input instanceof Request ? input.url : String(input));
  if (
    target.origin !== "https://publish.x.com" ||
    target.pathname !== "/oembed"
  )
    return originalFetch(input, init);
  const url = target.searchParams.get("url");
  if (url !== prefix + "1" && url !== prefix + "2")
    return new Response(null, { status: 503 });
  const text =
    url === prefix + "1"
      ? 'Texto para revisar <a href="https://x.com/hashtag/LaPrimeraAlD%C3%ADa">#LaPrimeraAlD&#237;a</a>'
      : "Texto sin etiqueta";
  return Response.json({
    url,
    author_url: "https://x.com/AndresPB1981",
    html: "<blockquote><p>" + text + "</p></blockquote>",
  });
};
