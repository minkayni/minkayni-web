/* ──────────────────────────────────────────────────────────────────────────
   ScrollFloat — la animación de ScrollFloat
   (reactbits.dev/text-animations/scroll-float) aplicada a los títulos de
   sección del sitio.

   El original es un <h2> que recibe un texto plano y lo parte letra a letra.
   Aquí los títulos ya están en el HTML, en 24 archivos, y 68 de los 70 llevan
   marcado (una palabra en color, una cursiva, un salto de línea) que un
   `split('')` destruiría. Así que se buscan los `h2[data-scroll-float]`, se
   parten SOLO los nodos de texto en letras y se dejan intactos los elementos
   que los envuelven. El tween de GSAP es el del original, valor por valor.

   Fue una isla de React, y React no hacía nada en ella: pintaba `null` y
   usaba un `useEffect` para arrancar esto. Aun así costaba la hidratación, y
   era la isla más cara de la portada: quitarla recortaba el bloqueo del hilo
   principal de 1001 a 613 ms (CPU frenada 4x, como en PageSpeed). El coste
   de verdad estaba en el trabajo, y aquí se reparte:

   - Cada título se prepara cuando se acerca a la pantalla, no todos al
     cargar. La animación empieza cuando el centro del título está medio
     viewport por debajo del borde inferior; el observador se adelanta con
     margen de sobra (dos pantallas), así que nadie ve un título a medio
     preparar. Los que ya están cerca al cargar se preparan enseguida.
   - `will-change` solo mientras la animación de ese título está activa. Antes
     se quedaba puesto en cada letra para siempre: cientos de capas de
     composición que nadie estaba moviendo.

   Dos cuidados que el original no tiene porque sus demos son cortas:
   - Cada palabra va en un `nowrap`: con las letras sueltas como
     inline-block, el navegador partía línea a mitad de palabra.
   - Un lector de pantalla leería las letras una a una, así que el h2 recibe
     `aria-label` con el texto completo y el contenido partido queda
     `aria-hidden`.

   Los títulos que aparecen DESPUÉS de cargar (la vista previa de borradores
   del constructor pinta el contenido tras pedirlo al CMS) se anuncian con el
   evento `scrollfloat:scan` y reciben la misma animación.
─────────────────────────────────────────────────────────────────────────── */
import { gsap, ScrollTrigger } from "./main";
import { appleOut, APPLE_OUT_CSS } from "./easing";
import { prefersReducedMotion } from "./platform";

const ANIMATION = {
    duration: 1,
    ease: appleOut,
    scrollStart: "center bottom+=50%",
    scrollEnd: "bottom bottom-=40%",
    stagger: 0.03,
} as const;

/* Segunda capa, la del titular del proyecto destacado (Projects.astro), que
   el usuario eligió como modelo: cada letra sube desde debajo de su línea con
   el resorte de caricatura, en cascada, y se deshace al volver hacia arriba.
   Allí sale desde el centro (bilateral); aquí, de izquierda a derecha. Se
   dispara donde se dispara aquel: su sección cruza el 75 % de la pantalla y
   el titular queda 112 px más abajo. Va en un <span> interior de cada letra
   para no pisar el estirón de ScrollFloat, que mueve el exterior.

   El movimiento lo hace el CSS (global.css, `.sf-resorte`): una transición
   con la curva `--ease-spring-cartoon`, la misma que CARTOON en GSAP, y un
   retardo por letra. Antes lo hacía GSAP letra a letra en el hilo principal:
   al subir de un tirón se deshacían todos los títulos a la vez y eran
   decenas de miles de escrituras de estilo (en /about, unas 40 000 en cinco
   segundos de scroll). La transición la lleva el compositor. Al volver hacia
   arriba se deshace como el `reverse()` de antes: la última letra primero y
   la curva al revés (`--ease-spring-cartoon-reverse`, calculada aquí). */
const SPRING_LAYER = {
    start: () => `top ${Math.round(window.innerHeight * 0.75 + 112)}px`,
} as const;

/** La curva del resorte recorrida al revés: f'(t) = 1 - f(1 - t). */
const curvaAlReves = (curva: string): string | null => {
    const dentro = curva.trim().match(/^linear\((.*)\)$/);
    if (!dentro) return null;
    const puntos = dentro[1].split(",").map((parte, i, todas) => {
        const [valor, pos] = parte.trim().split(/\s+/);
        const p = pos ? parseFloat(pos) : (i / (todas.length - 1)) * 100;
        return { v: 1 - parseFloat(valor), p: 100 - p };
    });
    return `linear(${puntos
        .reverse()
        .map(({ v, p }) => `${Number(v.toFixed(4))} ${Number(p.toFixed(2))}%`)
        .join(", ")})`;
};
const prepararCurvaAlReves = () => {
    const raiz = document.documentElement;
    if (raiz.style.getPropertyValue("--ease-spring-cartoon-reverse")) return;
    const alReves = curvaAlReves(getComputedStyle(raiz).getPropertyValue("--ease-spring-cartoon"));
    if (alReves) raiz.style.setProperty("--ease-spring-cartoon-reverse", alReves);
};

/* ── El estirón, en CSS ligado al scroll ─────────────────────────────────
   Donde el navegador sabe hacerlo (`animation-timeline: scroll()`: Chrome,
   Edge, Safari 26), el estirón de cada letra es una animación CSS cuyo
   avance lo marca el scroll de la página, y la lleva el compositor: al
   desplazarse el hilo principal no escribe ni un estilo. Antes GSAP
   reescribía cada letra en cada cuadro (unas 30 escrituras por cuadro al
   pasar un título).

   Es el mismo tween, valor por valor:
   - el tramo del scroll lo sigue calculando ScrollTrigger (mismo `start` y
     `end`, mismas correcciones al refrescar), pero sin animación: solo
     escribe en el título dónde empieza (`--sf-s`) y cuánto dura (`--sf-l`),
     en píxeles de scroll. No vale `view()`: se ataría al contenedor con
     `overflow: hidden` más cercano, que no se desplaza;
   - cada letra ocupa su parte de ese tramo como en un `stagger` de GSAP
     (duración 1 y 0,03 entre letras): de 0,03·i a 0,03·i + 1 sobre el
     total, en `--sf-a` y `--sf-b`;
   - misma curva (appleOut) y mismos valores de partida, con el origen
     arriba;
   - la animación solo está enganchada mientras el scroll recorre el tramo
     (`.sf-timeline`). Antes del tramo la letra queda con los valores de
     partida (`.sf-antes`) y después, entera: exactamente los extremos de
     la animación, así que el cambio no se ve. Con todas enganchadas a la
     vez, el navegador recalculaba en cada cuadro las letras de todos los
     títulos de la página, también las que estaban lejos.
   Firefox todavía no lo soporta y sigue con GSAP. */
const CON_TIMELINE = typeof CSS !== "undefined" && CSS.supports("animation-timeline: scroll(root)") && CSS.supports("animation-range: 10px 20px");
const estiloTimeline = () => {
    if (document.getElementById("sf-timeline")) return;
    const estilo = document.createElement("style");
    estilo.id = "sf-timeline";
    estilo.textContent = `h2.sf-antes .sf-letra{opacity:0;transform:translateY(120%) scale(0.7,2.3);transform-origin:50% 0%}
h2.sf-timeline .sf-letra{transform-origin:50% 0%;animation-name:sf-estiron;animation-duration:auto;animation-fill-mode:both;animation-timing-function:${APPLE_OUT_CSS};animation-timeline:scroll(root block);animation-range:calc(var(--sf-s) + var(--sf-a) * var(--sf-l)) calc(var(--sf-s) + var(--sf-b) * var(--sf-l))}
@keyframes sf-estiron{from{opacity:0;transform:translateY(120%) scale(0.7,2.3)}to{opacity:1;transform:translateY(0%) scale(1,1)}}`;
    document.head.appendChild(estilo);
};

/** Distancia de sobra por debajo de la pantalla a la que ya se prepara un título. */
const ANTICIPO = "0px 0px 200% 0px";

const splitTextNodes = (root: HTMLElement): HTMLElement[] => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const textNodes: Text[] = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if ((node.nodeValue ?? "").trim()) textNodes.push(node as Text);
    }

    const chars: HTMLElement[] = [];
    for (const node of textNodes) {
        const fragment = document.createDocumentFragment();
        for (const token of (node.nodeValue ?? "").split(/(\s+)/)) {
            if (!token) continue;
            if (/^\s+$/.test(token)) {
                /* Un espacio normal entre palabras: ahí sí puede partir la línea. */
                fragment.appendChild(document.createTextNode(" "));
                continue;
            }
            const word = document.createElement("span");
            word.className = "inline-block whitespace-nowrap";
            for (const char of token) {
                const span = document.createElement("span");
                span.className = "inline-block";
                const inner = document.createElement("span");
                inner.className = "sf-spring inline-block";
                inner.textContent = char;
                span.appendChild(inner);
                word.appendChild(span);
                chars.push(span);
            }
            fragment.appendChild(word);
        }
        node.parentNode?.replaceChild(fragment, node);
    }
    return chars;
};

const enhance = (el: HTMLElement) => {
    if (el.dataset.scrollFloatReady) return;
    el.dataset.scrollFloatReady = "1";

    /* La lectura antes de cualquier escritura: leer el margen después de
       tocar el título obligaba a recalcular el diseño de toda la página. */
    const margin = getComputedStyle(el).marginBottom;

    el.setAttribute("aria-label", (el.textContent ?? "").replace(/\s+/g, " ").trim());

    const inner = document.createElement("span");
    inner.setAttribute("aria-hidden", "true");
    inner.className = "inline-block max-w-full";
    while (el.firstChild) inner.appendChild(el.firstChild);
    el.appendChild(inner);

    /* El original recorta con overflow-hidden para que las letras suban desde
       fuera, pero eso recorta también a los lados y estos títulos se ajustan
       al ancho de su texto: el último glifo se quedaba fuera. .clip-reveal
       recorta solo en vertical (ver global.css). El aire de abajo sigue
       haciendo falta: los interlineados son muy prietos y la tinta de
       Aristotelica mide 1,10 em. */
    el.classList.add("clip-reveal");
    el.style.paddingBottom = "0.14em";
    el.style.marginBottom = `calc(${margin} - 0.14em)`;

    const chars = splitTextNodes(inner);
    if (!chars.length) return;

    /* La capa de resorte se marca ya, en la misma tarea en que nacen las
       letras: si el navegador llegara a calcularlas visibles antes, la clase
       las ocultaría con transición (un parpadeo). El titular destacado ya
       trae su propia capa (desde el centro). */
    const conResorte = !el.closest("#featured-project");
    if (conResorte) {
        prepararCurvaAlReves();
        chars.forEach((c, i) => (c.firstElementChild as HTMLElement).style.setProperty("--sf-i", String(i)));
        el.style.setProperty("--sf-n", String(chars.length));
        el.classList.add("sf-resorte");
    }

    if (CON_TIMELINE) {
        estiloTimeline();
        const total = ANIMATION.duration + ANIMATION.stagger * (chars.length - 1);
        chars.forEach((c, i) => {
            c.classList.add("sf-letra");
            c.style.setProperty("--sf-a", ((ANIMATION.stagger * i) / total).toFixed(5));
            c.style.setProperty("--sf-b", ((ANIMATION.stagger * i + ANIMATION.duration) / total).toFixed(5));
        });
        const tramo = (st: ScrollTrigger) => {
            el.style.setProperty("--sf-s", `${st.start.toFixed(1)}px`);
            el.style.setProperty("--sf-l", `${Math.max(1, st.end - st.start).toFixed(1)}px`);
        };
        const fase = (st: ScrollTrigger) => {
            /* (`isActive` llega sin definir antes del primer cálculo, y
               `toggle(clase, undefined)` alternaría en vez de fijar) */
            const dentro = st.isActive === true;
            el.classList.toggle("sf-timeline", dentro);
            el.classList.toggle("sf-antes", !dentro && st.progress === 0);
        };
        const disparo = ScrollTrigger.create({
            trigger: el,
            start: ANIMATION.scrollStart,
            end: ANIMATION.scrollEnd,
            onRefresh: (st) => {
                tramo(st);
                fase(st);
            },
            /* `onUpdate` también: un salto que cruza el tramo entero (una
               ancla, Inicio/Fin) no lo activa nunca, pero sí cambia el progreso */
            onToggle: fase,
            onUpdate: fase,
        });
        tramo(disparo);
        fase(disparo);
    } else gsap.fromTo(
        chars,
        { opacity: 0, yPercent: 120, scaleY: 2.3, scaleX: 0.7, transformOrigin: "50% 0%" },
        {
            duration: ANIMATION.duration,
            ease: ANIMATION.ease,
            opacity: 1,
            yPercent: 0,
            scaleY: 1,
            scaleX: 1,
            stagger: ANIMATION.stagger,
            scrollTrigger: {
                trigger: el,
                start: ANIMATION.scrollStart,
                end: ANIMATION.scrollEnd,
                scrub: true,
                /* Capas de composición solo mientras las letras se mueven. */
                onToggle: (self) => gsap.set(chars, { willChange: self.isActive ? "opacity, transform" : "auto" }),
            },
        }
    );

    if (!conResorte) return;
    /* (como el `toggleActions: "play none none reverse"` de antes: entra al
       pasar la línea hacia abajo y se deshace al volver a cruzarla hacia
       arriba) */
    const entra = () => el.classList.add("sf-arriba");
    const sale = () => el.classList.remove("sf-arriba");
    const disparo = ScrollTrigger.create({ trigger: el, start: SPRING_LAYER.start, end: "max", invalidateOnRefresh: true, onEnter: entra, onLeaveBack: sale });
    if (disparo.progress > 0) entra();
};

const pendientes = () =>
    Array.from(document.querySelectorAll<HTMLElement>("h2[data-scroll-float]")).filter(
        (el) => !el.dataset.scrollFloatReady && !el.dataset.scrollFloatWatched && !el.classList.contains("sr-only") && (el.textContent ?? "").trim()
    );

export const initScrollFloat = (): void => {
    if (document.documentElement.dataset.scrollFloat === "ready") return;
    document.documentElement.dataset.scrollFloat = "ready";
    if (prefersReducedMotion()) return;

    const observador = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                observador.unobserve(entry.target);
                enhance(entry.target as HTMLElement);
            }
        },
        { rootMargin: ANTICIPO }
    );

    const vigilar = () => {
        for (const el of pendientes()) {
            el.dataset.scrollFloatWatched = "1";
            observador.observe(el);
        }
    };

    vigilar();
    window.addEventListener("scrollfloat:scan", vigilar);
};
