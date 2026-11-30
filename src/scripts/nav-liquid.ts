/* Cristal líquido del navbar con liquidGL (WebGPU/WebGL).

   Por qué así: un shader no puede leer los píxeles de la página. liquidGL
   saca una foto de la página con su propio dibujante (canvas 2D), la sube
   a la tarjeta gráfica y la refracta en cada cuadro en la posición del
   navbar, siguiendo el scroll. Eso funciona también en Firefox, donde la
   lente SVG de Navbar.astro no se puede pintar.

   Lo que una foto no ve, y cómo se compensa aquí:
   - Imágenes con `loading="lazy"`: no existen en la foto hasta que cargan.
     Cada vez que carga una, se vuelve a fotografiar (agrupadas).
   - Animaciones que dependen del scroll (títulos con letras, secciones
     fijadas con GSAP): se vuelve a fotografiar al terminar cada scroll, como
     mucho una vez cada 1,5 s. liquidGL dibuja la foto por trozos de 8 ms,
     así que no bloquea.
   - Lo que flota por encima, fijo a la pantalla (el propio navbar, el aviso
     de cookies, el menú, la cortina…): se excluye con `data-liquid-ignore`.

   Safari no la usa: su documentación avisa de que es inestable cuando el
   cristal ocupa más de la mitad del ancho, y el navbar ocupa todo.
   Tampoco quien pide menos transparencias, ni equipos sin WebGL: ahí se
   queda el cristal CSS de Navbar.astro.

   La lente solo estira mientras la página se mueve: la profundidad del bisel
   y la aberración cromática siguen a la velocidad del scroll con un resorte
   sin rebote y vuelven a cero al parar. */

import liquidGL from "liquid-gl";
import { Spring } from "./spring";

type Lente = {
    options: Record<string, unknown> & { bevelDepth: number; aberration: number };
    renderer?: { captureSnapshot?: () => Promise<void> };
};

const VELOCIDAD_PLENA = 1400;
const BISEL_MAX = 0.16;
const ABERRACION_MAX = 1;

const puedeUsarse = (): boolean => {
    if (navigator.vendor?.startsWith("Apple")) return false;
    if (window.matchMedia("(prefers-reduced-transparency: reduce)").matches) return false;
    const prueba = document.createElement("canvas");
    return Boolean(prueba.getContext("webgl2") ?? prueba.getContext("webgl"));
};

/** Resolución de la foto que cabe en la textura más grande de esta GPU. */
const resolucion = (): number => {
    const gl = document.createElement("canvas").getContext("webgl2") ?? document.createElement("canvas").getContext("webgl");
    const maxima = (gl?.getParameter(gl.MAX_TEXTURE_SIZE) as number | undefined) ?? 8192;
    const alto = document.documentElement.scrollHeight || 1;
    return Math.max(0.3, Math.min(1.5, (maxima * 0.9) / alto));
};

/** Lo que flota sobre la página (fijo a la pantalla) queda fuera de la foto. */
const excluirFlotantes = () => {
    for (const el of document.body.querySelectorAll<HTMLElement>("body *")) {
        if (!el.hasAttribute("data-liquid-ignore") && getComputedStyle(el).position === "fixed") el.setAttribute("data-liquid-ignore", "");
    }
};

export function iniciarCristalLiquido(): void {
    const container = document.getElementById("nav-container");
    if (!container || container.hasAttribute("data-liquid") || !puedeUsarse()) return;

    excluirFlotantes();

    let lente: Lente | null = null;
    try {
        const resultado = liquidGL({
            target: "#nav-container .nav-liquid",
            snapshot: "body",
            resolution: resolucion(),
            refraction: 0,
            bevelDepth: 0,
            bevelWidth: 0.45,
            aberration: 0,
            frost: 2,
            specular: false,
            shadow: false,
            reveal: "fade",
            tilt: false,
        }) as Lente | Lente[] | undefined;
        lente = (Array.isArray(resultado) ? resultado[0] : resultado) ?? null;
    } catch (error) {
        console.error("[cristal] liquidGL no pudo arrancar:", error);
        return;
    }
    if (!lente) return;
    container.setAttribute("data-liquid", "");

    /* Volver a fotografiar, agrupado y nunca a mitad de un scroll. */
    let ultimaFoto = 0;
    let pendiente = 0;
    let desplazando = false;
    const fotografiar = (espera = 400) => {
        window.clearTimeout(pendiente);
        pendiente = window.setTimeout(() => {
            if (desplazando) return fotografiar(espera);
            const ahora = performance.now();
            if (ahora - ultimaFoto < 1500) return fotografiar(1500 - (ahora - ultimaFoto));
            ultimaFoto = ahora;
            void lente?.renderer?.captureSnapshot?.();
        }, espera);
    };
    document.addEventListener(
        "load",
        (evento) => {
            if (evento.target instanceof HTMLImageElement) fotografiar();
        },
        true,
    );
    document.fonts?.ready.then(() => fotografiar());

    /* La lente solo estira mientras la página se mueve. */
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const resorte = new Spring(
        0,
        "smooth",
        (fuerza) => {
            if (!lente) return;
            const f = Math.min(1, Math.abs(fuerza));
            lente.options.bevelDepth = BISEL_MAX * f;
            lente.options.aberration = ABERRACION_MAX * f;
        },
        0.002,
    );
    let ultimaY = window.scrollY;
    let ultimaT = performance.now();
    let calma = 0;
    window.addEventListener(
        "scroll",
        () => {
            desplazando = true;
            const ahora = performance.now();
            const dt = Math.max(ahora - ultimaT, 8) / 1000;
            const velocidad = (window.scrollY - ultimaY) / dt;
            ultimaY = window.scrollY;
            ultimaT = ahora;
            if (!reducido) resorte.to(Math.max(-1, Math.min(1, velocidad / VELOCIDAD_PLENA)));
            window.clearTimeout(calma);
            calma = window.setTimeout(() => {
                desplazando = false;
                resorte.to(0);
                fotografiar(300);
            }, 120);
        },
        { passive: true },
    );
}
