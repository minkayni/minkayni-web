/* Worker delante de los archivos estáticos de la web (Cloudflare Workers con
   static assets). Reemplaza lo que hacía nginx.conf en el servidor:
   - minkayni.org redirige a www.minkayni.org (el canonical del sitio).
   - /media/<archivo> se sirve desde Strapi (/media/uploads/<archivo>) y queda
     en la caché de Cloudflare 30 días. Los documentos (PDF) salen con
     `X-Robots-Tag: noindex`.
   - Las páginas en inglés sin traducción devuelven el 404 en inglés.
   - Las rutas viejas de src/data/redirects.ts responden 301. Astro solo sabe
     dejar en su lugar una página con `meta refresh`, que los buscadores tratan
     peor que una redirección permanente: con el 301 el valor de los enlaces
     antiguos pasa entero a la página de destino.
   Todo lo demás lo sirve env.ASSETS tal cual sale de `astro build`. */

import { rutasRedirigidas } from "../src/data/redirects.ts";

const CMS = "https://strapi.minkayni.org";
const REDIRECCIONES = rutasRedirigidas();
const MEDIA_TTL = 60 * 60 * 24 * 30;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.hostname === "minkayni.org") {
      url.hostname = "www.minkayni.org";
      return Response.redirect(url.toString(), 301);
    }

    if (url.pathname.startsWith("/media/")) {
      return media(request, url, ctx);
    }

    const destino = REDIRECCIONES[url.pathname.replace(/\/+$/, "") || "/"];
    if (destino) {
      return Response.redirect(new URL(destino, url).toString(), 301);
    }

    const res = await env.ASSETS.fetch(request);
    /* Cloudflare lleva `/about` a `/about/` con un 307, que dice «temporal».
       No lo es: la dirección con barra es la canónica y la del sitemap. Con
       301 los buscadores pasan el valor del enlace a la dirección buena en
       vez de dudar entre las dos. */
    if (res.status === 307) {
      const destino = res.headers.get("Location");
      if (destino) return Response.redirect(new URL(destino, url).toString(), 301);
    }
    if (res.status === 404 && url.pathname.startsWith("/en/")) {
      const en404 = await env.ASSETS.fetch(new URL("/en/404/", url));
      if (en404.ok) {
        return new Response(en404.body, { status: 404, headers: en404.headers });
      }
    }
    return res;
  },
};

async function media(request, url, ctx) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405 });
  }
  const cache = caches.default;
  const key = new Request(url.toString(), { method: "GET" });
  const hit = await cache.match(key);
  if (hit) return sinIndexar(hit);

  const file = url.pathname.slice("/media/".length);
  const upstream = await fetch(`${CMS}/media/uploads/${file}${url.search}`, {
    headers: { "X-Forwarded-Host": url.host },
  });

  const headers = new Headers(upstream.headers);
  headers.delete("set-cookie");
  if (upstream.ok) {
    headers.set("Cache-Control", `public, max-age=${MEDIA_TTL}, immutable`);
  } else {
    headers.set("Cache-Control", "public, max-age=60");
  }
  const res = new Response(upstream.body, { status: upstream.status, headers });
  if (upstream.ok || upstream.status === 404) {
    ctx.waitUntil(cache.put(key, res.clone()));
  }
  return sinIndexar(res);
}

const MEDIO_VISIBLE = /^(image|video|audio)\//i;

/* Lo que no es imagen, vídeo ni audio es un documento. El modelo pedagógico
   se entrega por mensaje a quien lo pide (ver retribucion.ts): si un buscador
   listara el PDF, se llegaría a él sin pasar por ahí. La cabecera se pone al
   responder y no al guardar, para que también la lleven las copias que ya
   estaban en la caché. */
function sinIndexar(res) {
  if (MEDIO_VISIBLE.test(res.headers.get("Content-Type") || "")) return res;
  const headers = new Headers(res.headers);
  headers.set("X-Robots-Tag", "noindex");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}
