/* Enlaces internos con barra final, en cada página del build.

   La dirección de cada página termina en barra: así la declaran la canónica,
   los `hreflang` y el sitemap, y así la sirve Cloudflare (`/about` responde
   una redirección a `/about/`). Los enlaces, en cambio, se escriben sin barra
   en el código y en el CMS (`/about`, `/donate`, `/projects`), de modo que
   cada clic interno daba un salto de más y Google encontraba dos direcciones
   para la misma página. El 2026-11-30 Search Console mostraba `/donate` y
   `/projects/batucada-popular` como «Error de redirección» y había elegido
   `/donate`, sin barra, como canónica en contra de la declarada.

   Se corrige aquí y no en cada enlace porque las rutas llegan de muchos
   sitios (menú del CMS, botones de cada página, texto enriquecido) y basta
   que alguien escriba una sin barra para que vuelva a pasar. Solo se tocan
   los `href` cuya ruta es una página del build (`dist/<ruta>/index.html`):
   archivos, anclas, `/media/…` y enlaces externos quedan como están. */
import type { AstroIntegration } from "astro";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

/* ` href="/ruta"` con consulta o ancla opcionales. `(?!\/)` deja fuera las
   direcciones sin protocolo (`//cdn…`). No se ancla a `<a …` porque una
   clase de Tailwind con `>` (`[&>svg]:…`) cortaría la etiqueta antes. */
const HREF_INTERNO = /(\shref=")(\/(?!\/)[^"?#]*)([?#][^"]*)?(")/g;

const decodificar = (ruta: string): string => {
    try {
        return decodeURI(ruta);
    } catch {
        return ruta;
    }
};

/** `href="/about#contacto"` → `href="/about/#contacto"` si `/about` es una página (idempotente). */
export function enlacesConBarraFinal(html: string, esPagina: (ruta: string) => boolean): { html: string; cambios: number } {
    let cambios = 0;
    const salida = html.replace(HREF_INTERNO, (todo: string, antes: string, ruta: string, resto: string | undefined, cierre: string) => {
        if (ruta.endsWith("/") || !esPagina(decodificar(ruta))) return todo;
        cambios += 1;
        return `${antes}${ruta}/${resto ?? ""}${cierre}`;
    });
    return { html: salida, cambios };
}

async function htmlFiles(dir: string): Promise<string[]> {
    const out: string[] = [];
    for (const entry of await readdir(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...(await htmlFiles(full)));
        else if (entry.name.endsWith(".html")) out.push(full);
    }
    return out;
}

/** Rutas sin barra final (`/about`, `/en/donate`) de cada `index.html` bajo `root`. */
export function rutasDePagina(root: string, archivos: string[]): Set<string> {
    const rutas = new Set<string>();
    for (const archivo of archivos) {
        if (path.basename(archivo) !== "index.html") continue;
        const carpeta = path.relative(root, path.dirname(archivo)).split(path.sep).join("/");
        if (carpeta) rutas.add(`/${carpeta}`);
    }
    return rutas;
}

export default function barraFinal(): AstroIntegration {
    return {
        name: "minkayni:barra-final",
        hooks: {
            "astro:build:done": async ({ dir, logger }) => {
                const root = fileURLToPath(dir);
                const archivos = await htmlFiles(root);
                const rutas = rutasDePagina(root, archivos);
                let total = 0;
                for (const archivo of archivos) {
                    const original = await readFile(archivo, "utf8");
                    const { html, cambios } = enlacesConBarraFinal(original, (ruta) => rutas.has(ruta));
                    if (!cambios) continue;
                    await writeFile(archivo, html);
                    total += cambios;
                }
                logger.info(`${total} enlaces internos con barra final en ${archivos.length} páginas`);
            },
        },
    };
}
