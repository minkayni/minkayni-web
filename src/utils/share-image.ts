/* La imagen que acompaña a una página cuando se comparte (Open Graph y X).

   Cada página pasa la suya: primero la que el editor haya puesto en el CMS
   (campo `seo.shareImage` de su single type) y, si no hay, una foto propia
   de esa página. Sin esto casi todas salían con la misma foto por defecto
   y, al compartir enlaces distintos, todas las tarjetas se veían iguales. */
import type { ImageMetadata } from "astro";
import { getImage } from "astro:assets";
import type { CmsMedia } from "../data/pages/types";
import { strapiMediaUrl } from "./media-url";

export type ShareImage = { src: string; width?: number; height?: number; alt?: string };

const STRAPI_URL = (import.meta.env.STRAPI_URL ?? "").trim();

/** La imagen del campo `seo` de un single type, si el editor puso una. El
    respaldo local de cada página no la declara, por eso se lee así. */
export const imagenSeo = (seo: object | null | undefined): CmsMedia | undefined => (seo as { shareImage?: CmsMedia } | null | undefined)?.shareImage ?? undefined;
const ANCHO = 1200;

export async function shareImage(cms: CmsMedia | undefined, local?: ImageMetadata, alt?: string): Promise<ShareImage | undefined> {
    if (cms?.url) {
        const src = strapiMediaUrl(cms.url, STRAPI_URL, ANCHO);
        if (src) {
            const proporcion = cms.width && cms.height ? cms.height / cms.width : undefined;
            const ancho = cms.width ? Math.min(ANCHO, cms.width) : undefined;
            return {
                src,
                width: ancho,
                height: ancho && proporcion ? Math.round(ancho * proporcion) : undefined,
                alt: cms.alternativeText?.trim() || alt,
            };
        }
    }
    if (!local) return undefined;
    /* recortada a 1200×630, la proporción que esperan Facebook, LinkedIn y X */
    const imagen = await getImage({ src: local, width: ANCHO, height: 630, format: "webp" });
    return { src: imagen.src, width: ANCHO, height: 630, alt };
}
