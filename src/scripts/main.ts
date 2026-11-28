import { gsap } from "gsap";
import { ScrollTrigger, SplitText, DrawSVGPlugin } from "gsap/all";
import Lenis from "lenis";

/* Solo los plugins que algún componente usa de verdad. Ojo: un plugin se usa
   por la PROPIEDAD del tween, no por su import —`drawSVG:` en BurgerIcon.astro
   (la hamburguesa del menú) no importa nada de gsap/all—. Sin DrawSVG
   registrado la hamburguesa se pinta con sus trazos completos y no anima.
   TextPlugin, MotionPath y ScrollToPlugin sobran: nada usa `text:`,
   `motionPath:` ni `scrollTo:` (los desplazamientos animados van por
   `scrollToY`, más abajo). Draggable e InertiaPlugin (unos 43 KB) solo los
   usan los momentos de la portada: los registra momentsInit.ts, y así el
   resto de páginas no los descarga. */

/* Al registrarse, ScrollTrigger deja un requestAnimationFrame vacío dando
   vueltas para siempre (`_rafBugFix`: un apaño para repintados irregulares de
   Firefox). En los demás navegadores no hace nada salvo despertar la página
   en cada cuadro, y en un móvil eso es ~10 % del hilo principal en reposo.
   Fuera de Firefox se descarta ese bucle, y solo ese: se reconoce por su
   cuerpo (`return x && requestAnimationFrame(y)`) y solo mientras dura el
   registro. Si GSAP lo cambiara, la comprobación deja de coincidir y todo
   sigue como antes. */
const sinBucleVacio = (registrar: () => void) => {
    if (typeof window === "undefined" || /firefox/i.test(navigator.userAgent)) return registrar();
    const original = window.requestAnimationFrame;
    const esBucleVacio = (cb: FrameRequestCallback) => /^function\w*\(\)\{return\w+&&requestAnimationFrame\(\w+\);?\}$/.test(String(cb).replace(/\s+/g, ""));
    window.requestAnimationFrame = (cb) => (esBucleVacio(cb) ? 0 : original.call(window, cb));
    try {
        registrar();
    } finally {
        window.requestAnimationFrame = original;
    }
};
sinBucleVacio(() => gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin));

/* Sella el paso por el sitio en CADA página: la intro de la portada mide
   inactividad, no tiempo desde que se vio. Importado por efecto, sin API. */
import "./visita";
import { isIOS, isMobileViewport, prefersReducedMotion, whenIdle } from "./platform";
import { onWidthResize } from "./viewport";

/* En móvil, ocultar la barra de direcciones dispara `resize` sin que cambie el
   ancho. Sin esto, ScrollTrigger recalcula TODAS sus posiciones en pleno
   desplazamiento y cada animación anclada al scroll da un salto. Es el ajuste
   que GSAP documenta justo para este caso; el resize «real» (rotar, cambiar
   el tamaño de la ventana) sigue refrescando con normalidad. */
ScrollTrigger.config({ ignoreMobileResize: true, autoRefreshEvents: "visibilitychange,load,resize" });

/* Un solo `ScrollTrigger.refresh()` por cuadro. Cada componente pide el suyo
   al arrancar (navbar, intro, momentos, testimonios, carrusel, nav lateral…):
   en la portada eran siete u ocho seguidos, y cada uno vuelve a medir todos
   los disparadores contra un DOM recién escrito —PageSpeed los veía como
   tareas largas de GSAP de 200–300 ms en escritorio—. Aquí se agrupan en
   uno en el siguiente cuadro; ningún llamador lee posiciones justo después.
   El refresco automático de DOMContentLoaded sobra por lo mismo: el de
   `load` (ya con imágenes y fuentes) es el que deja las posiciones buenas. */
const refreshOriginal = ScrollTrigger.refresh.bind(ScrollTrigger);
let refreshPendiente = false;
let refreshSeguro = true;
ScrollTrigger.refresh = ((safe?: boolean) => {
    refreshSeguro = refreshSeguro && safe !== false;
    if (refreshPendiente) return;
    refreshPendiente = true;
    requestAnimationFrame(() => {
        refreshPendiente = false;
        const seguro = refreshSeguro;
        refreshSeguro = true;
        refreshOriginal(seguro);
    });
}) as typeof ScrollTrigger.refresh;

// Solicitar primero las variantes que usa SplitText. `document.fonts.ready`
// por sí solo puede resolverse antes de que el contenido oculto pida su fuente.
const fontsReady: Promise<void> = (async () => {
    if (typeof document === "undefined" || !document.fonts) return;
    /* Las @font-face las declara FontFaces.astro tras el primer cuadro; hasta
       entonces `document.fonts.load` no encontraría ninguna cara que cargar. */
    await window.fontsDeclared;

    const descriptors = [
        '400 16px "Aristotelica Pro Text"',
        '700 16px "Aristotelica Pro Text"',
        '400 16px "Aristotelica Pro Display"',
        '700 16px "Aristotelica Pro Display"',
        '900 16px "Aristotelica Pro Display"',
        '400 16px "Sao Torpes"',
    ];

    await Promise.allSettled(descriptors.map((descriptor) => document.fonts.load(descriptor)));
    await document.fonts.ready;
})().catch(() => void 0);

const waitForFontsReady = (cb: () => void) => {
    fontsReady.then(() => {
        requestAnimationFrame(() => requestAnimationFrame(cb));
    });
};

const enforceNoOverflowX = () => {
    gsap.set(["html", "body", "#smooth-wrapper", "#smooth-content"], { overflowX: "hidden" });
};

const introFinished = () => !document.getElementById("intro-overlay") && !document.documentElement.classList.contains("no-scroll");

/* ── Scroll suave (Lenis) ───────────────────────────────────────────────
   Antes era ScrollSmoother, que fija la página y la mueve entera con un
   transform en cada cuadro: el desplazamiento dependía del hilo principal y
   en una página cargada (el modelo pedagógico) se trababa. Lenis no mueve
   el contenido: suaviza la posición del scroll del propio navegador, así que
   lo desplaza el compositor, y siguen funcionando `position: sticky`, buscar
   en la página, las anclas y los lectores de pantalla. La web no usaba los
   efectos de ScrollSmoother (`data-speed`, `data-lag`).

   Su bucle solo corre mientras hay un desplazamiento suave en curso: en
   reposo no queda ningún requestAnimationFrame encendido (ver
   `sinBucleVacio`). Lenis lleva su propio reloj y, si se le diera la hora
   real tras una pausa, saltaría de golpe al destino; por eso recibe uno que
   avanza como mucho dos cuadros por vuelta.

   Como antes, solo en escritorio: iOS y las pantallas táctiles estrechas
   conservan el scroll nativo, con su inercia. */
let lenis: Lenis | null = null;
let bucle = 0;
let reloj = 0;
let ultimo = 0;

const vuelta = (ahora: number) => {
    reloj += Math.min(Math.max(0, ahora - ultimo), 34);
    ultimo = ahora;
    lenis?.raf(reloj);
    bucle = lenis?.isScrolling === "smooth" ? requestAnimationFrame(vuelta) : 0;
};
const arrancar = () => {
    if (bucle || !lenis) return;
    ultimo = performance.now();
    bucle = requestAnimationFrame(vuelta);
};

/** ¿Esta visita tendrá scroll suave? Se puede preguntar antes de que se cree. */
const conScrollSuave = (): boolean => !(isIOS() || isMobileViewport() || prefersReducedMotion());

/** `anticipatePin` para los ScrollTrigger con `pin`. Con el scroll nativo
    el desplazamiento va un cuadro por delante del hilo principal y el pin
    se adelanta para no llegar tarde; con Lenis los dos se mueven en el
    mismo cuadro, y adelantarse se ve como un salto al fijarse. */
const anticipoPin = (normal = 1): number => (conScrollSuave() ? 0 : normal);

const createSmoother = () => {
    if (lenis) return;
    if (!conScrollSuave()) return;

    try {
        lenis = new Lenis({
            autoRaf: false,
            lerp: 0.08,
            allowNestedScroll: true,
        });
        /* ScrollTrigger se entera en el mismo cuadro en que se mueve el
           scroll, no en el siguiente evento `scroll` (sin esto lo anclado
           y lo que va con `scrub` irían un cuadro por detrás). */
        lenis.on("scroll", () => ScrollTrigger.update());
        window.addEventListener("wheel", arrancar, { passive: true });
        enforceNoOverflowX();
    } catch (e) {
        lenis = null;
        console.error("[smooth] Error creando Lenis:", e);
    }
};

/** El scroll suave de escritorio, si está activo. */
const getSmoothScroll = (): Lenis | null => lenis;

type Curva = (t: number) => number;
const CORTAN = ["wheel", "touchstart", "keydown"] as const;

/** Lleva la página a `destino` (px desde arriba, o un elemento con
    `desfase` px de margen superior), con el scroll suave si lo hay. Con
    `curva`, el viaje dura `duracion` segundos con esa curva también sin
    Lenis (móvil), y lo corta la rueda, un toque o una tecla, como hacía
    el `autoKill` de ScrollToPlugin. */
const scrollToY = (destino: number | Element, animado: boolean, desfase = 0, curva?: Curva, duracion = 1.1) => {
    const y =
        typeof destino === "number"
            ? destino
            : window.scrollY + destino.getBoundingClientRect().top - desfase;
    const top = Math.max(0, Math.min(y, ScrollTrigger.maxScroll(window)));
    if (lenis) {
        lenis.scrollTo(top, animado ? { duration: duracion, easing: curva, force: true } : { immediate: true, force: true });
        arrancar();
        return;
    }
    if (!animado || !curva) {
        window.scrollTo({ top, behavior: animado ? "smooth" : "auto" });
        return;
    }
    const posicion = { y: window.scrollY };
    const cortar = () => viaje.kill();
    const soltar = () => CORTAN.forEach((tipo) => window.removeEventListener(tipo, cortar));
    const viaje = gsap.to(posicion, {
        y: top,
        duration: duracion,
        ease: curva,
        onUpdate: () => window.scrollTo(0, posicion.y),
        onComplete: soltar,
        onInterrupt: soltar,
    });
    CORTAN.forEach((tipo) => window.addEventListener(tipo, cortar, { passive: true }));
};

/** Detiene o reanuda el scroll suave (visor de fotos a pantalla completa). */
const pauseSmoothScroll = (pausa: boolean) => {
    if (!lenis) return;
    if (pausa) lenis.stop();
    else lenis.start();
};

const waitForIntroAndInit = () => {
    if (introFinished()) {
        createSmoother();
        return;
    }

    const obs = new MutationObserver(() => {
        if (!introFinished()) return;
        obs.disconnect();
        createSmoother();
    });
    obs.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class"],
    });

    /* Seguro por si la intro no llega a retirarse: sin él, el observador
       seguiría mirando cada span que crean SplitText y ScrollFloat. */
    setTimeout(() => {
        obs.disconnect();
        createSmoother();
    }, 8000);
};

/* El scroll suave se crea en un hueco libre del hilo principal, no en el
   mismo tirón que el resto de scripts (PageSpeed lo sumaba a la tarea larga
   de arranque). Como mucho al segundo; hasta entonces el scroll es el
   nativo, que es exactamente lo que ve el móvil e iOS siempre. */
if (!window.__SMOOTH_CREATED__) {
    window.__SMOOTH_CREATED__ = true;
    document.addEventListener("DOMContentLoaded", () => {
        enforceNoOverflowX();
        whenIdle(waitForIntroAndInit);
    });
    onWidthResize(enforceNoOverflowX);
}

if (prefersReducedMotion()) document.body.dataset.grain = "off";

window.toggleGrain = () => {
    if (document.body.dataset.grain === "off") {
        delete document.body.dataset.grain;
    } else {
        document.body.dataset.grain = "off";
    }
};

export { gsap, ScrollTrigger, SplitText, DrawSVGPlugin };
export { getSmoothScroll, scrollToY, pauseSmoothScroll, anticipoPin };
export { fontsReady, waitForFontsReady };
