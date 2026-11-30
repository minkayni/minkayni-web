/* El worker que va delante de los archivos estáticos (worker/index.js).
 *
 * Se prueba con un `ASSETS` de mentira: lo que importa aquí es qué hace el
 * worker con cada respuesta de Cloudflare, no Cloudflare.
 */
import assert from "node:assert/strict";
import test from "node:test";

import worker from "../worker/index.js";

type Assets = { fetch: (request: Request | URL) => Promise<Response> };

const pedir = (url: string, assets: Assets) => worker.fetch(new Request(url), { ASSETS: assets }, { waitUntil() {} });

/** Lo que hace Cloudflare con `html_handling: "auto-trailing-slash"`. */
const estaticos: Assets = {
    async fetch(request) {
        const { pathname } = new URL(request instanceof Request ? request.url : request);
        if (pathname === "/donate") return new Response(null, { status: 307, headers: { Location: "/donate/" } });
        if (pathname === "/donate/") return new Response("<h1>Aporta hoy</h1>", { status: 200 });
        return new Response("no existe", { status: 404 });
    },
};

test("la redirección a la barra final es permanente y absoluta", async () => {
    const res = await pedir("https://www.minkayni.org/donate", estaticos);
    assert.equal(res.status, 301);
    assert.equal(res.headers.get("Location"), "https://www.minkayni.org/donate/");
});

test("una página con barra se sirve tal cual", async () => {
    const res = await pedir("https://www.minkayni.org/donate/", estaticos);
    assert.equal(res.status, 200);
    assert.equal(await res.text(), "<h1>Aporta hoy</h1>");
});

/* /media/ no pasa por ASSETS: el worker mira su caché y, si no está, pide el
   archivo al CMS. Aquí las dos cosas son de mentira. */
async function pedirMedio(archivo: string, tipo: string, enCache: boolean) {
    const respuesta = () => new Response("contenido", { status: 200, headers: { "Content-Type": tipo } });
    const global = globalThis as unknown as { caches?: unknown; fetch: unknown };
    const antes = { caches: global.caches, fetch: global.fetch };
    global.caches = { default: { match: async () => (enCache ? respuesta() : undefined), put: async () => {} } };
    global.fetch = async () => respuesta();
    try {
        return await pedir(`https://www.minkayni.org/media/${archivo}`, estaticos);
    } finally {
        global.caches = antes.caches;
        global.fetch = antes.fetch;
    }
}

test("un PDF de /media/ sale con noindex, venga del CMS o de la caché", async () => {
    for (const enCache of [false, true]) {
        const res = await pedirMedio("modelo.pdf", "application/pdf", enCache);
        assert.equal(res.status, 200);
        assert.equal(res.headers.get("X-Robots-Tag"), "noindex", enCache ? "desde la caché" : "desde el CMS");
        assert.equal(await res.text(), "contenido");
    }
});

test("las imágenes y los vídeos de /media/ siguen pudiendo indexarse", async () => {
    for (const [archivo, tipo] of [
        ["foto.webp", "image/webp"],
        ["ensayo.mp4", "video/mp4"],
    ]) {
        for (const enCache of [false, true]) {
            const res = await pedirMedio(archivo, tipo, enCache);
            assert.equal(res.headers.get("X-Robots-Tag"), null, `${archivo} ${enCache ? "desde la caché" : "desde el CMS"}`);
        }
    }
});

test("el dominio sin www y las rutas viejas siguen respondiendo 301", async () => {
    const sinWww = await pedir("https://minkayni.org/about/", estaticos);
    assert.equal(sinWww.status, 301);
    assert.equal(sinWww.headers.get("Location"), "https://www.minkayni.org/about/");

    const vieja = await pedir("https://www.minkayni.org/join", estaticos);
    assert.equal(vieja.status, 301);
    assert.equal(vieja.headers.get("Location"), "https://www.minkayni.org/about#contacto");
});
