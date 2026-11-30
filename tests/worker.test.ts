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

test("el dominio sin www y las rutas viejas siguen respondiendo 301", async () => {
    const sinWww = await pedir("https://minkayni.org/about/", estaticos);
    assert.equal(sinWww.status, 301);
    assert.equal(sinWww.headers.get("Location"), "https://www.minkayni.org/about/");

    const vieja = await pedir("https://www.minkayni.org/join", estaticos);
    assert.equal(vieja.status, 301);
    assert.equal(vieja.headers.get("Location"), "https://www.minkayni.org/about#contacto");
});
