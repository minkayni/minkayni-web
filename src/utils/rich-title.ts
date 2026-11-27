/* ──────────────────────────────────────────────────────────────────────────
   formatTitle(): convierte un título plano del CMS en HTML seguro.

   Convención editorial (documentada en los campos de Strapi):
   - Un salto de línea            → <br />
   - *texto entre asteriscos*     → <span class="…"> con la clase de acento
     que decida cada sección (color de marca, subrayado, etc.)

   Ej.: "Desde los barrios\n*también se produce* futuro."
─────────────────────────────────────────────────────────────────────────── */

const escapeHtml = (value: string): string =>
    value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function formatTitle(raw: string, accentClass = ""): string {
    const escaped = escapeHtml(raw);
    const withAccent = escaped.replace(/\*([^*\n]+)\*/g, (_, inner: string) =>
        accentClass ? `<span class="${accentClass}">${inner}</span>` : inner
    );
    return withAccent.replace(/\r?\n/g, "<br />");
}

/**
 * Como formatTitle(), pero cada palabra va en su propio `<span class="pal">`
 * con su turno en `--i`, para animarlas una a una. El acento envuelve sus
 * palabras y lleva en `--i` el turno que sigue a la última.
 *
 * `maxTurnos` acota el escalonado: un título largo reparte sus palabras en
 * ese número de turnos (varias entran a la vez) para que la entrada no se
 * alargue con cada palabra de más.
 */
export function formatTitleWords(raw: string, accentClass = "", maxTurnos = Infinity): string {
    const total = raw.replace(/\*/g, "").split(/\s+/).filter(Boolean).length;
    const escala = total - 1 > maxTurnos ? maxTurnos / (total - 1) : 1;
    let cuenta = 0;
    let turno = 0;
    const palabras = (texto: string): string =>
        texto
            .split(/( +)/)
            .map((trozo) => {
                if (!trozo.trim()) return trozo;
                turno = Math.round(cuenta++ * escala);
                return `<span class="pal" style="--i:${turno}">${escapeHtml(trozo)}</span>`;
            })
            .join("");
    return raw
        .split(/\r?\n/)
        .map((linea) =>
            linea
                .split(/(\*[^*\n]+\*)/)
                .map((parte) => {
                    const acento = /^\*([^*\n]+)\*$/.exec(parte);
                    if (!acento) return palabras(parte);
                    const dentro = palabras(acento[1]);
                    return accentClass ? `<span class="${accentClass}" style="--i:${turno + 1}">${dentro}</span>` : dentro;
                })
                .join("")
        )
        .join("<br />");
}

/** Divide un texto largo en párrafos por línea en blanco (para campos text multi-párrafo). */
export function splitParagraphs(raw: string): string[] {
    return raw
        .split(/\r?\n\s*\r?\n/)
        .map((p) => p.trim())
        .filter(Boolean);
}
