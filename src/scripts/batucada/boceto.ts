/* Animación a mano de la página del modelo pedagógico de la Batucada.

   La página se mueve como un dibujo animado hecho hoja por hoja: a siete
   cuadros por segundo, a saltos y sin rebotes (decisión de la fundación para
   esta página; el resto del sitio usa resortes). El CSS de la página define
   las animaciones; este script lleva el reloj y decide CUÁNDO:

   - Un solo reloj: cada CUADRO ms avanza un cuadro y lo escribe en
     [data-modelo] (`data-f` 0-1-2 para el hervor, `data-p` 0-1 para lo que
     alterna dos poses). Las entradas también arrancan en un cuadro del reloj,
     así que todo cambia de pose a la vez y al mismo ritmo.

   - `.boceto-activo` en <html>: hay movimiento. Sin esa clase nada se oculta,
     así que con `prefers-reduced-motion`, o si este script no llega, la página
     se ve entera y quieta.
   - `.visto` en cada [data-boceto] cuando asoma: su trazo se dibuja, su texto
     se escribe. `.hecho` unos segundos después: la entrada terminó y el cursor
     puede volver a dibujarlo.
   - `.vivo` en cada [data-hierve] mientras está en pantalla: el trazo «hierve»
     (cambia de filtro con el reloj). Fuera de pantalla, quieto.
   - El camino del índice se calcula aquí, en píxeles, a partir de dónde
     quedó cada parada.
   - Viento: el césped y las plantas no se mecen todos a la vez. Pasan
     ráfagas de izquierda a derecha y cada mata se inclina cuando le llega,
     con su propio temblor; los árboles apenas se mueven. Una pose nueva por
     cuadro, como todo lo demás.
   - Tambor: las baquetas tocan un compás de 16 cuadros (un tresillo en la
     mano derecha y contratiempos en la izquierda). Un cuadro antes de cada
     golpe la baqueta sube: anticipación.
   - Escalonado: lo que asoma a la vez entra por orden de lectura, de dos en
     dos por cuadro como mínimo y nunca en más de cinco cuadros.
   - Pausa: el botón [data-pausa] detiene el reloj y quita `.boceto-activo`
     (todo queda dibujado y quieto). La elección se recuerda. Lo pide WCAG
     2.2.2 para lo que se mueve sin parar más de cinco segundos. */

/** Un cuadro, en ms. El mismo valor que `--cuadro` en la página. */
const CUADRO = 140;
import { CLAVE_PAUSA } from "./claves";
/* El compás del tambor: en qué cuadros golpea cada mano. */
const COMPAS = 16;
const GOLPES_DERECHA = [0, 6, 10, 12];
const GOLPES_IZQUIERDA = [3, 8, 13];
const SVG_NS = "http://www.w3.org/2000/svg";

/** Ruido determinista: el mismo dibujo en cada visita. */
const ruido = (n: number): number => {
    const x = Math.sin(n * 127.1) * 43758.5453;
    return x - Math.floor(x);
};

/* Cuánto empuja el viento, de -0,4 a 1,5 más o menos, en el instante `t`
   (segundos) y la posición `x` (0 a la izquierda, 1 a la derecha). Una ráfaga
   lenta que cruza la pantalla y, encima, un rizo rápido distinto en cada mata. */
function viento(t: number, x: number, semilla: number): number {
    const rafaga = Math.max(0, Math.sin(t * 0.55 - x * 2.2 + 0.8)) ** 2;
    const rizo = Math.sin(t * 2.3 - x * 9 + semilla * 6.283);
    return rafaga * (0.7 + semilla * 0.6) + rizo * (0.12 + rafaga * 0.3);
}

function trazo(d: string, pasos: number, grosor?: number): SVGPathElement {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    path.setAttribute("pathLength", "1");
    path.setAttribute("class", "trazo");
    if (grosor) path.setAttribute("stroke-width", String(grosor));
    path.style.setProperty("--pasos", String(pasos));
    path.style.setProperty("--espera", "0");
    return path;
}

type Punto = { x: number; y: number };
type Caja = { izq: number; der: number; arriba: number; abajo: number };

/** ¿La curva (cúbica a-c1-c2-b) pasa por dentro de alguna caja? Se muestrea. */
function cruzaTexto(a: Punto, c1: Punto, c2: Punto, b: Punto, cajas: Caja[]): boolean {
    for (let paso = 1; paso < 48; paso++) {
        const t = paso / 48;
        const u = 1 - t;
        const x = u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x;
        const y = u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y;
        if (cajas.some((caja) => x > caja.izq && x < caja.der && y > caja.arriba && y < caja.abajo)) return true;
    }
    return false;
}

/* El camino del índice: une las estrellas de las paradas, un tramo por
   capítulo. Cada tramo se dibuja cuando asoma la parada a la que llega.

   En escritorio las estrellas van de un lado a otro y el texto queda junto a
   cada una, así que el camino no cruza en diagonal (pasaba por encima del
   texto): baja de la estrella, cruza por el hueco entre una parada y la
   siguiente con un temblor de mano y vuelve a bajar a la otra estrella. En
   móvil, con las estrellas en columna, baja casi recto. */
function trazarCamino(lista: HTMLElement): void {
    const svg = lista.querySelector<SVGSVGElement>("svg.camino");
    if (!svg) return;
    const base = lista.getBoundingClientRect();
    if (!base.width || !base.height) return;
    const paradas = Array.from(lista.querySelectorAll<HTMLElement>(".parada-marca")).map((marca) => {
        const caja = marca.getBoundingClientRect();
        return { x: caja.left - base.left + caja.width / 2, y: caja.top - base.top + caja.height / 2 };
    });
    if (paradas.length < 2) return;

    const dibujados = new Set(Array.from(svg.querySelectorAll("g.visto")).map((g) => g.getAttribute("data-tramo")));
    svg.setAttribute("viewBox", `0 0 ${base.width.toFixed(1)} ${base.height.toFixed(1)}`);
    svg.replaceChildren();

    const tramo = (indice: number, d: string) => {
        const grupo = document.createElementNS(SVG_NS, "g");
        grupo.setAttribute("data-tramo", String(indice));
        if (dibujados.has(String(indice))) grupo.classList.add("visto", "hecho");
        grupo.append(trazo(d, 6));
        svg.append(grupo);
    };

    /* lo que el camino no debe pisar: el texto de cada parada, con aire */
    const textos = Array.from(lista.querySelectorAll<HTMLElement>(".parada-texto")).map((texto) => {
        const caja = texto.getBoundingClientRect();
        const aire = 14;
        return { izq: caja.left - base.left - aire, der: caja.right - base.left + aire, arriba: caja.top - base.top - aire, abajo: caja.bottom - base.top + aire };
    });
    /* el primero entra desde arriba, sin subir hasta el párrafo de encima */
    const primera = paradas[0];
    const entrada = Math.max(primera.y - 92, -12);
    const alto = primera.y - entrada;
    tramo(0, `M${primera.x + 16} ${entrada} C${primera.x - 20} ${entrada + alto * 0.3} ${primera.x + 12} ${entrada + alto * 0.63} ${primera.x} ${primera.y}`);
    const n = (v: number) => v.toFixed(1);
    /* Cada tramo, una curva en S irregular de estrella a estrella. Cuanto más
       tarda en abrirse al salir de cada estrella (`k`), más lejos pasa del
       texto que tiene al lado: se prueba de menos a más (y al final sin el
       temblor de mano) y se queda la primera que no pisa ningún texto. Más
       allá de k = 1,1 la curva retrocede y hace un rizo. */
    for (let i = 1; i < paradas.length; i++) {
        const a = paradas[i - 1];
        const b = paradas[i];
        const dy = b.y - a.y;
        const desvioA = (ruido(i) - 0.5) * 44;
        const desvioB = (ruido(i + 40) - 0.5) * 44;
        const k0 = Math.abs(b.x - a.x) < 48 ? 0.56 : 0.86 + ruido(i + 80) * 0.12;
        const pruebas: [number, number][] = [0, 0.06, 0.12, 0.18, 0.24].map((mas) => [Math.min(1.1, k0 + mas), 1]);
        pruebas.push([1.1, 0]);
        let d = "";
        for (const [k, temblor] of pruebas) {
            const c1 = { x: a.x + desvioA * temblor, y: a.y + dy * k };
            const c2 = { x: b.x + desvioB * temblor, y: b.y - dy * k };
            d = `M${n(a.x)} ${n(a.y)} C${n(c1.x)} ${n(c1.y)} ${n(c2.x)} ${n(c2.y)} ${n(b.x)} ${n(b.y)}`;
            if (!cruzaTexto(a, c1, c2, b, textos)) break;
        }
        tramo(i, d);
    }
}

export function initBoceto(): void {
    const raiz = document.querySelector<HTMLElement>("[data-modelo]");
    const html = document.documentElement;
    if (!raiz || raiz.dataset.bocetoListo) return;
    raiz.dataset.bocetoListo = "1";

    const conObservador = "IntersectionObserver" in window;
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* Ilustraciones diferidas: se piden al acercarse. */
    const cargar = (dibujo: Element) => {
        const imagen = dibujo.querySelector("image[data-href]");
        if (!imagen) return;
        imagen.setAttribute("href", imagen.getAttribute("data-href") ?? "");
        imagen.removeAttribute("data-href");
    };
    const diferidos = Array.from(raiz.querySelectorAll("svg.dibujo")).filter((dibujo) => dibujo.querySelector("image[data-href]"));
    if (conObservador) {
        const cerca = new IntersectionObserver(
            (entradas) =>
                entradas.forEach((entrada) => {
                    if (!entrada.isIntersecting) return;
                    cargar(entrada.target);
                    cerca.unobserve(entrada.target);
                }),
            { rootMargin: "800px 0px" }
        );
        diferidos.forEach((dibujo) => cerca.observe(dibujo));
    } else {
        diferidos.forEach(cargar);
    }

    /* Entradas y hervor. */
    const animar = conObservador && !quieto;
    let entradas: IntersectionObserver | null = null;
    let vida: IntersectionObserver | null = null;

    const marcarVisto = (el: Element, turno: number) => {
        const espera = Math.min(turno, 5) * CUADRO;
        (el as HTMLElement | SVGElement).style.setProperty("--turno", `${espera}ms`);
        el.classList.add("visto");
        const parada = el.getAttribute("data-tramo-de");
        const tramo = parada === null ? null : raiz.querySelector(`g[data-tramo="${parada}"]`);
        tramo?.classList.add("visto");
        window.setTimeout(() => {
            el.classList.add("hecho");
            tramo?.classList.add("hecho");
        }, espera + 3200);
    };

    /* Lo que asoma espera al siguiente cuadro del reloj para entrar. */
    const enCola: { el: Element; arriba: number; izquierda: number }[] = [];
    let pausado = false;

    if (animar) {
        entradas = new IntersectionObserver(
            (lote) => {
                lote.forEach((entrada) => {
                    if (!entrada.isIntersecting) return;
                    entradas?.unobserve(entrada.target);
                    /* Con la pestaña oculta el navegador frena los temporizadores:
                       nadie mira, así que entra ya y no espera al reloj. */
                    if (document.hidden || pausado) marcarVisto(entrada.target, 0);
                    else enCola.push({ el: entrada.target, arriba: entrada.boundingClientRect.top, izquierda: entrada.boundingClientRect.left });
                });
            },
            { rootMargin: "0px 0px -7% 0px" }
        );
        vida = new IntersectionObserver((lote) => lote.forEach((entrada) => entrada.target.classList.toggle("vivo", entrada.isIntersecting)), { rootMargin: "60px 0px" });
    }

    const vigilar = (el: Element) => {
        if (el.hasAttribute("data-boceto")) entradas?.observe(el);
        if (el.hasAttribute("data-hierve")) vida?.observe(el);
    };

    /* Geometría medida: el camino. Se rehace si cambia el tamaño (al llegar
       las fuentes, al girar el teléfono). */
    const conMedida = "ResizeObserver" in window;
    const lista = raiz.querySelector<HTMLElement>(".recorrido-caja");
    if (lista) {
        trazarCamino(lista);
        if (conMedida) {
            let pendiente = 0;
            new ResizeObserver(() => {
                cancelAnimationFrame(pendiente);
                pendiente = requestAnimationFrame(() => trazarCamino(lista));
            }).observe(lista);
        }
    }

    /* Lo que mueve el viento: matas de césped, flores y árboles del prado y
       de la colina. Solo se recalcula lo que está en pantalla. */
    const hierbas = Array.from(raiz.querySelectorAll<HTMLElement | SVGElement>(".mata, .colina .planta, .pradera .dibujo")).map((el, indice) => {
        const propio = parseFloat(el.style.getPropertyValue("--x"));
        const caja = el.getBoundingClientRect();
        const esMata = el.classList.contains("mata");
        return {
            el,
            zona: el.closest(".pradera, .colina"),
            x: Number.isFinite(propio) ? propio / 100 : (caja.left + caja.width / 2) / Math.max(1, window.innerWidth),
            /* el césped se dobla; una flor, menos; un árbol, casi nada */
            grados: esMata ? 8 : caja.width > 70 ? 1.6 : 4.5,
            semilla: ruido(indice + 7),
            ultimo: "",
        };
    });
    const zonasVisibles = new Set<Element>();
    if (animar && hierbas.length) {
        const vigia = new IntersectionObserver((lote) => lote.forEach((entrada) => (entrada.isIntersecting ? zonasVisibles.add(entrada.target) : zonasVisibles.delete(entrada.target))), { rootMargin: "80px 0px" });
        raiz.querySelectorAll(".pradera, .colina").forEach((zona) => vigia.observe(zona));
    }
    const soplar = (cuadroActual: number) => {
        const segundos = (cuadroActual * CUADRO) / 1000;
        hierbas.forEach((hierba) => {
            if (!hierba.zona || !zonasVisibles.has(hierba.zona)) return;
            /* poses contadas, no un vaivén continuo: el ángulo salta de medio
               en medio «grado propio» de cada planta */
            const paso = hierba.grados / 2;
            const angulo = `${(Math.round((viento(segundos, hierba.x, hierba.semilla) * hierba.grados) / paso) * paso).toFixed(1)}deg`;
            if (angulo === hierba.ultimo) return;
            hierba.ultimo = angulo;
            hierba.el.style.setProperty("--viento", angulo);
        });
    };
    const tambores = Array.from(raiz.querySelectorAll<HTMLElement>("[data-tambor]"));
    const mano = (golpes: number[], paso: number): string => (golpes.includes(paso) ? "g" : golpes.includes((paso + 1) % COMPAS) ? "p" : "");
    /* Con el cursor (o el foco) sobre un tambor o sobre lo que lo contiene,
       ese tambor redobla: una mano por cuadro. También redobla el que lleve
       `data-redoble` (el del aviso de descarga, cuando ya se puede descargar). El reloj es el mismo; cambia
       cuántos golpes caben en el compás. En pantalla táctil no hay cursor
       que acercar, y un toque no lo dispara. */
    const redoblan = new Set<HTMLElement>();
    tambores.forEach((tambor) => {
        const zona = tambor.parentElement ?? tambor;
        zona.addEventListener("pointerenter", (evento) => {
            if ((evento as PointerEvent).pointerType !== "touch") redoblan.add(tambor);
        });
        zona.addEventListener("pointerleave", () => redoblan.delete(tambor));
        zona.addEventListener("focusin", () => redoblan.add(tambor));
        zona.addEventListener("focusout", () => redoblan.delete(tambor));
    });
    const tocar = (cuadroActual: number) => {
        const paso = cuadroActual % COMPAS;
        const derecha = mano(GOLPES_DERECHA, paso);
        const izquierda = mano(GOLPES_IZQUIERDA, paso);
        const par = cuadroActual % 2 === 0;
        tambores.forEach((tambor) => {
            const redoble = redoblan.has(tambor) || tambor.hasAttribute("data-redoble");
            tambor.dataset.d = redoble ? (par ? "g" : "p") : derecha;
            tambor.dataset.i = redoble ? (par ? "p" : "g") : izquierda;
        });
    };
    const calma = () => {
        hierbas.forEach((hierba) => {
            hierba.ultimo = "";
            hierba.el.style.removeProperty("--viento");
        });
        tambores.forEach((tambor) => {
            delete tambor.dataset.d;
            delete tambor.dataset.i;
        });
    };

    /* Pausa. El botón solo existe para quien ve movimiento. */
    const boton = raiz.querySelector<HTMLButtonElement>("[data-pausa]");
    const rotulo = boton?.querySelector<HTMLElement>("[data-pausa-texto]");
    const pausar = (valor: boolean, recordar: boolean) => {
        pausado = valor;
        html.classList.toggle("boceto-activo", animar && !valor);
        if (boton) boton.dataset.estado = valor ? "pausado" : "en-marcha";
        if (boton && rotulo) rotulo.textContent = (valor ? boton.dataset.reanudar : boton.dataset.pausar) ?? rotulo.textContent;
        if (valor) enCola.splice(0).forEach((entrada) => marcarVisto(entrada.el, 0));
        if (valor) calma();
        if (!recordar) return;
        try {
            window.localStorage.setItem(CLAVE_PAUSA, valor ? "1" : "0");
        } catch {
            /* sin almacenamiento: la pausa dura lo que la visita */
        }
    };
    let recordada = false;
    try {
        recordada = window.localStorage.getItem(CLAVE_PAUSA) === "1";
    } catch {
        /* sin almacenamiento */
    }
    if (animar) {
        pausar(recordada, false);
        if (boton) {
            boton.hidden = false;
            boton.addEventListener("click", () => pausar(!pausado, true));
        }
    }
    html.classList.add("boceto-listo");
    raiz.querySelectorAll("[data-boceto], [data-hierve]").forEach(vigilar);
    if (!animar) return;

    /* El reloj. No se para nunca: en una pestaña oculta el propio navegador
       lo frena, y lo que quedara en cola entra en cuanto vuelve a marcar. */
    let cuadro = 0;
    const tic = () => {
        if (pausado) return;
        cuadro++;
        raiz.dataset.f = String(cuadro % 3);
        raiz.dataset.p = String(cuadro % 2);
        soplar(cuadro);
        tocar(cuadro);
        if (!enCola.length) return;
        const lote = enCola.splice(0).sort((a, b) => a.arriba - b.arriba || a.izquierda - b.izquierda);
        const porCuadro = Math.max(2, Math.ceil(lote.length / 5));
        lote.forEach((entrada, indice) => marcarVisto(entrada.el, Math.floor(indice / porCuadro)));
    };
    window.setInterval(tic, CUADRO);
}
