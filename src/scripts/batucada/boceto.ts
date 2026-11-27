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
   - El camino del índice y los aros de las cifras se calculan aquí, en
     píxeles, a partir de dónde quedó cada cosa.
   - Pausa: el botón [data-pausa] detiene el reloj y quita `.boceto-activo`
     (todo queda dibujado y quieto). La elección se recuerda. Lo pide WCAG
     2.2.2 para lo que se mueve sin parar más de cinco segundos. */

/** Un cuadro, en ms. El mismo valor que `--cuadro` en la página. */
const CUADRO = 140;
const CLAVE_PAUSA = "minkayni:modelo-pausa";
const SVG_NS = "http://www.w3.org/2000/svg";

/** Ruido determinista: el mismo dibujo en cada visita. */
const ruido = (n: number): number => {
    const x = Math.sin(n * 127.1) * 43758.5453;
    return x - Math.floor(x);
};

type Punto = { x: number; y: number };

/** Curva suave que pasa por todos los puntos (Catmull-Rom a Bézier). */
function curva(puntos: Punto[]): string {
    let d = `M${puntos[0].x.toFixed(1)} ${puntos[0].y.toFixed(1)}`;
    for (let i = 0; i < puntos.length - 1; i++) {
        const p0 = puntos[Math.max(0, i - 1)];
        const p1 = puntos[i];
        const p2 = puntos[i + 1];
        const p3 = puntos[Math.min(puntos.length - 1, i + 2)];
        const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
        const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
        d += ` C${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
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

/* El camino del índice: une las estrellas de las paradas, un tramo por
   capítulo. Cada tramo se dibuja cuando asoma la parada a la que llega. */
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

    const primera = paradas[0];
    tramo(0, `M${primera.x + 16} ${primera.y - 92} C${primera.x - 20} ${primera.y - 64} ${primera.x + 12} ${primera.y - 34} ${primera.x} ${primera.y}`);
    for (let i = 1; i < paradas.length; i++) {
        const a = paradas[i - 1];
        const b = paradas[i];
        const dy = b.y - a.y;
        const desvioA = (ruido(i) - 0.5) * 44;
        const desvioB = (ruido(i + 40) - 0.5) * 44;
        tramo(i, `M${a.x} ${a.y} C${a.x + desvioA} ${a.y + dy * 0.56} ${b.x + desvioB} ${b.y - dy * 0.56} ${b.x} ${b.y}`);
    }
}

/* Un aro de crayón alrededor de una cifra, a la medida exacta del texto: una
   vuelta y un poco más, como cuando se rodea algo a mano. */
function trazarAro(el: HTMLElement, semilla: number): void {
    const ancho = el.offsetWidth;
    const alto = el.offsetHeight;
    if (!ancho || !alto) return;
    const holguraX = Math.max(14, alto * 0.42);
    const holguraY = Math.max(8, alto * 0.2);
    const W = ancho + holguraX * 2;
    const H = alto + holguraY * 2;
    const rx = W / 2 - 5;
    const ry = H / 2 - 5;
    const vueltas = 1.14;
    const N = 18;
    const puntos: Punto[] = Array.from({ length: N + 1 }, (_, i) => {
        const angulo = -2.3 + (i / N) * Math.PI * 2 * vueltas;
        const radio = (1 + (ruido(semilla * 31 + i) - 0.5) * 0.1) * (0.94 + (i / N) * 0.08);
        return { x: W / 2 + Math.cos(angulo) * rx * radio, y: H / 2 + Math.sin(angulo) * ry * radio };
    });

    let svg = el.querySelector<SVGSVGElement>("svg.aro");
    const estreno = !svg;
    if (!svg) {
        svg = document.createElementNS(SVG_NS, "svg");
        svg.setAttribute("class", "garabato aro tiza");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");
        svg.setAttribute("data-boceto", "trazo");
        svg.setAttribute("data-hierve", "tiza");
        svg.style.color = el.dataset.aro || "currentColor";
        el.append(svg);
    }
    svg.setAttribute("viewBox", `0 0 ${W.toFixed(1)} ${H.toFixed(1)}`);
    svg.style.width = `${W}px`;
    svg.style.height = `${H}px`;
    svg.style.left = `${-holguraX}px`;
    svg.style.top = `${-holguraY}px`;
    svg.replaceChildren(trazo(curva(puntos), 6, Math.max(3, alto * 0.07)));
    if (estreno) svg.dispatchEvent(new CustomEvent("boceto:nuevo", { bubbles: true }));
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
        const espera = Math.min(turno, 7) * CUADRO;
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

    /* Geometría medida: aros y camino. Se rehacen si cambia el tamaño (al
       llegar las fuentes, al girar el teléfono). */
    raiz.addEventListener("boceto:nuevo", (evento) => vigilar(evento.target as Element));
    const conMedida = "ResizeObserver" in window;
    raiz.querySelectorAll<HTMLElement>("[data-aro]").forEach((el, indice) => {
        trazarAro(el, indice + 1);
        if (conMedida) {
            let ancho = el.offsetWidth;
            new ResizeObserver(() => {
                if (el.offsetWidth === ancho) return;
                ancho = el.offsetWidth;
                trazarAro(el, indice + 1);
            }).observe(el);
        }
    });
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

    /* Pausa. El botón solo existe para quien ve movimiento. */
    const boton = raiz.querySelector<HTMLButtonElement>("[data-pausa]");
    const rotulo = boton?.querySelector<HTMLElement>("[data-pausa-texto]");
    const pausar = (valor: boolean, recordar: boolean) => {
        pausado = valor;
        html.classList.toggle("boceto-activo", animar && !valor);
        if (boton) boton.dataset.estado = valor ? "pausado" : "en-marcha";
        if (boton && rotulo) rotulo.textContent = (valor ? boton.dataset.reanudar : boton.dataset.pausar) ?? rotulo.textContent;
        if (valor) enCola.splice(0).forEach((entrada) => marcarVisto(entrada.el, 0));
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
        if (!enCola.length) return;
        const lote = enCola.splice(0).sort((a, b) => a.arriba - b.arriba || a.izquierda - b.izquierda);
        lote.forEach((entrada, turno) => marcarVisto(entrada.el, turno));
    };
    window.setInterval(tic, CUADRO);
}
