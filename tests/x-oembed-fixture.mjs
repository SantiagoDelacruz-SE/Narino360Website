// Preloaded only by the two temporary Next.js test servers.
import sharp from "sharp";
const originalFetch = globalThis.fetch;
const prefix = "https://x.com/AndresPB1981/status/190000000000000000";
globalThis.fetch = async (input, init) => {
  const target = new URL(input instanceof Request ? input.url : String(input));
  if (target.hostname === "www.facebook.com") {
    if (target.pathname === "/share/p/redirect/")
      return Response.redirect("https://other.invalid/");
    if (target.pathname === "/share/p/test/")
      return Response.redirect(
        "https://www.facebook.com/SubseSeguridadCiudadana/posts/123",
      );
    if (target.pathname !== "/SubseSeguridadCiudadana/posts/123")
      return new Response(null, { status: 403 });
    return new Response(
      `<head><meta property="og:title" content="Seguridad en Nari&#xf1;o">
    <meta content="Acciones &amp; resultados" property="og:description">
    <meta property="og:image" content="https://scontent.test.fbcdn.net/test.jpg?a=1&amp;b=2"></head>`,
      { headers: { "Content-Type": "text/html" } },
    );
  }
  if (target.href === "https://scontent.test.fbcdn.net/test.jpg?a=1&b=2") {
    const jpg = await sharp({
      create: { width: 320, height: 240, channels: 3, background: "#0071ac" },
    })
      .jpeg()
      .toBuffer();
    return new Response(jpg, { headers: { "Content-Type": "image/jpeg" } });
  }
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
