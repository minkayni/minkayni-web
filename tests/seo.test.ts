/* Auditoría SEO de la build: lo mínimo que cada página indexable tiene que
 * llevar para que los buscadores y las redes la entiendan, y que no se repita
 * con otra. Va sobre `dist/`, así que exige construir antes:
 *
 *     pnpm build && pnpm test
 *
 * Existe para que una página nueva no salga con el título, la descripción o
 * la imagen de otra sin que nadie se dé cuenta. El 2026-11-28, 34 de las 40
 * páginas compartían la misma imagen al compartirse porque ninguna pasaba la
 * suya a la cabecera.
 *
 * Quedan fuera las páginas `noindex` (404, vista previa) y las redirecciones
 * (páginas con `meta refresh`), que no son destinos para un buscador.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const DIST = path.join(import.meta.dirname, "..", "dist");
const DOMINIO = "https://www.minkayni.org";

/** Cuántas páginas indexables pueden compartir la misma imagen (la foto por
    defecto la llevan la portada, Aporta hoy y Transparencia en los dos
    idiomas). Más que eso es que alguna página nueva no pasa la suya. */
const MAX_PAGINAS_POR_IMAGEN = 8;
/** Lo que muestra Google antes de cortar, con margen. */
const DESCRIPCION_MIN = 50;
const DESCRIPCION_MAX = 200;

type Pagina = { ruta: string; html: string; head: string };

const decodificar = (s: string) =>
    s
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");

const meta = (head: string, nombre: string): string | undefined => {
    for (const etiqueta of head.match(/<meta\b[^>]*>/g) ?? []) {
        const n = etiqueta.match(/(?:name|property)="([^"]+)"/)?.[1];
        if (n === nombre) return decodificar(etiqueta.match(/content="([^"]*)"/)?.[1] ?? "");
    }
    return undefined;
};

const paginas: Pagina[] = (() => {
    if (!fs.existsSync(DIST)) return [];
    const salida: Pagina[] = [];
    const recorrer = (dir: string) => {
        for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
            const ruta = path.join(dir, entrada.name);
            if (entrada.isDirectory()) recorrer(ruta);
            else if (entrada.name.endsWith(".html")) {
                const html = fs.readFileSync(ruta, "utf8");
                const head = html.split("</head>")[0];
                const rel = "/" + path.relative(DIST, ruta).replace(/\\/g, "/").replace(/index\.html$/, "");
                if (/http-equiv="refresh"/.test(head) || /<meta name="robots" content="noindex/.test(head)) continue;
                salida.push({ ruta: rel, html, head });
            }
        }
    };
    recorrer(DIST);
    return salida;
})();

test("hay páginas que auditar (falta `pnpm build`)", () => {
    assert.ok(paginas.length > 10, `solo ${paginas.length} páginas indexables en dist/`);
});

test("cada página tiene título propio, distinto al de las demás", () => {
    const vistos = new Map<string, string>();
    const problemas: string[] = [];
    for (const { ruta, head } of paginas) {
        const titulos = head.match(/<title>([\s\S]*?)<\/title>/g) ?? [];
        if (titulos.length !== 1) problemas.push(`${ruta}: ${titulos.length} <title>`);
        const titulo = decodificar(titulos[0]?.replace(/<\/?title>/g, "").trim() ?? "");
        if (!titulo) continue;
        if (vistos.has(titulo)) problemas.push(`${ruta} repite el título de ${vistos.get(titulo)}: «${titulo}»`);
        vistos.set(titulo, ruta);
    }
    assert.deepEqual(problemas, []);
});

test("cada página tiene una descripción propia y de largo útil", () => {
    const vistos = new Map<string, string>();
    const problemas: string[] = [];
    for (const { ruta, head } of paginas) {
        const descripcion = meta(head, "description")?.trim();
        if (!descripcion) {
            problemas.push(`${ruta}: sin descripción`);
            continue;
        }
        if (descripcion.length < DESCRIPCION_MIN || descripcion.length > DESCRIPCION_MAX) problemas.push(`${ruta}: descripción de ${descripcion.length} caracteres`);
        if (vistos.has(descripcion)) problemas.push(`${ruta} repite la descripción de ${vistos.get(descripcion)}`);
        vistos.set(descripcion, ruta);
    }
    assert.deepEqual(problemas, []);
});

test("cada página declara canónica, Open Graph y tarjeta de X completas", () => {
    const problemas: string[] = [];
    for (const { ruta, head } of paginas) {
        const canonica = head.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1];
        if (!canonica?.startsWith(`${DOMINIO}/`)) problemas.push(`${ruta}: canónica ${canonica ?? "ausente"}`);
        for (const nombre of ["og:title", "og:description", "og:image", "og:url", "twitter:card", "twitter:image"]) {
            if (!meta(head, nombre)) problemas.push(`${ruta}: falta ${nombre}`);
        }
        const imagen = meta(head, "og:image");
        if (imagen && !/^https:\/\//.test(imagen)) problemas.push(`${ruta}: og:image no es absoluta (${imagen})`);
    }
    assert.deepEqual(problemas, []);
});

test("las páginas no comparten todas la misma imagen al compartirse", () => {
    const porImagen = new Map<string, string[]>();
    for (const { ruta, head } of paginas) {
        const imagen = meta(head, "og:image") ?? "";
        porImagen.set(imagen, [...(porImagen.get(imagen) ?? []), ruta]);
    }
    const excedidas = [...porImagen].filter(([, rutas]) => rutas.length > MAX_PAGINAS_POR_IMAGEN).map(([imagen, rutas]) => `${rutas.length}× ${imagen}: ${rutas.join(", ")}`);
    assert.deepEqual(excedidas, []);
});

test("cada página tiene exactamente un h1", () => {
    const problemas = paginas.filter(({ html }) => (html.match(/<h1\b/g) ?? []).length !== 1).map(({ ruta, html }) => `${ruta}: ${(html.match(/<h1\b/g) ?? []).length} h1`);
    assert.deepEqual(problemas, []);
});

test("los datos estructurados son JSON válido", () => {
    const problemas: string[] = [];
    for (const { ruta, html } of paginas) {
        for (const bloque of html.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g) ?? []) {
            const json = bloque.replace(/^<script[^>]*>/, "").replace(/<\/script>$/, "");
            try {
                JSON.parse(json);
            } catch (error) {
                problemas.push(`${ruta}: ${(error as Error).message}`);
            }
        }
    }
    assert.deepEqual(problemas, []);
});

test("la Batucada Popular se presenta como entidad en su página", () => {
    const pagina = paginas.find((p) => p.ruta === "/projects/batucada-popular/");
    assert.ok(pagina, "no se construyó /projects/batucada-popular/");
    assert.match(meta(pagina.head, "og:title") ?? "", /Batucada Popular de Guayaquil/);
    const h1 = pagina.html.match(/<h1\b[\s\S]*?<\/h1>/)?.[0] ?? "";
    assert.match(h1, /Batucada Popular/);
    assert.match(pagina.html, /"@type":"MusicGroup"/);
});
