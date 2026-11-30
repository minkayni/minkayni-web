/* Enlaces internos con barra final (src/integrations/barra-final.ts).
 *
 * Las dos primeras pruebas van sobre la función; la última audita `dist/`, así
 * que exige construir antes (`pnpm build && pnpm test`). Existe porque el
 * 2026-11-30 Search Console marcaba `/donate` y `/projects/batucada-popular`
 * como «Error de redirección»: casi todos los enlaces del sitio iban sin
 * barra y cada uno pasaba por una redirección hacia la dirección canónica.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import { enlacesConBarraFinal, rutasDePagina } from "../src/integrations/barra-final";

const DIST = path.join(import.meta.dirname, "..", "dist");
const PAGINAS = new Set(["/about", "/donate", "/en", "/projects/batucada-popular", "/novedades/día-de-minga"]);
const esPagina = (ruta: string) => PAGINAS.has(ruta);

test("añade la barra a las rutas que son páginas y conserva consulta y ancla", () => {
    const casos: Array<[string, string]> = [
        ['<a href="/about">', '<a href="/about/">'],
        ['<a class="[&>svg]:size-4" href="/about#contacto">', '<a class="[&>svg]:size-4" href="/about/#contacto">'],
        ['<a href="/donate?monto=20#paso">', '<a href="/donate/?monto=20#paso">'],
        ['<a href="/en">', '<a href="/en/">'],
        ['<a href="/novedades/d%C3%ADa-de-minga">', '<a href="/novedades/d%C3%ADa-de-minga/">'],
    ];
    for (const [entrada, esperado] of casos) {
        assert.deepEqual(enlacesConBarraFinal(entrada, esPagina), { html: esperado, cambios: 1 });
    }
});

test("deja intacto lo que no es una página sin barra", () => {
    const intactos = [
        '<a href="/">',
        '<a href="/about/">',
        '<a href="/about/#contacto">',
        '<a href="#contacto">',
        '<a href="/media/modelo.pdf">',
        '<link rel="stylesheet" href="/_astro/about.css">',
        '<a href="//about">',
        '<a href="https://www.minkayni.org/about">',
        '<a href="/no-existe">',
        '<a data-href="/about">',
    ];
    for (const html of intactos) {
        assert.deepEqual(enlacesConBarraFinal(html, esPagina), { html, cambios: 0 }, html);
    }
});

test("ningún enlace interno de la build pasa por la redirección de la barra final", () => {
    if (!fs.existsSync(DIST)) return;
    const archivos: string[] = [];
    const recorrer = (dir: string) => {
        for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
            const ruta = path.join(dir, entrada.name);
            if (entrada.isDirectory()) recorrer(ruta);
            else if (entrada.name.endsWith(".html")) archivos.push(ruta);
        }
    };
    recorrer(DIST);
    const rutas = rutasDePagina(DIST, archivos);
    assert.ok(rutas.has("/about") && rutas.has("/en/about"), "dist/ no tiene las páginas esperadas");

    const problemas: string[] = [];
    for (const archivo of archivos) {
        const { cambios } = enlacesConBarraFinal(fs.readFileSync(archivo, "utf8"), (ruta) => rutas.has(ruta));
        if (cambios) problemas.push(`${path.relative(DIST, archivo)}: ${cambios} enlaces sin barra final`);
    }
    assert.deepEqual(problemas, []);
});
