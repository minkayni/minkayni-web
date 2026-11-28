/* El aviso de retribución de la página del modelo pedagógico.

   El documento es gratuito, pero no se descarga desde la web: se entrega por
   mensaje directo de Instagram, que es el único sitio donde se puede
   comprobar de verdad que alguien sigue a una cuenta. El aviso lleva a la
   persona por tres pasos:

   1. Abrir los perfiles de la Batucada y de la fundación, y pasar en cada uno
      al menos cinco segundos. De los tres, solo el Instagram de la Batucada
      se comprueba después; los otros son un acuerdo de palabra (ni TikTok ni
      una segunda cuenta se pueden comprobar).
   2. Dejar un correo y generar el código. El CMS lo da, se copia solo y el
      correo queda bloqueado: el código va con ese correo.
   3. Escribir ese código por mensaje directo. El bot del CMS comprueba el
      follow y responde con el documento, que sale también al correo.

   Los perfiles se abren aparte, nunca en lugar de la página: en un ordenador,
   en una pestaña nueva; en un teléfono son enlaces normales, que es lo que
   deja al sistema abrir la app de Instagram o TikTok si está instalada.

   No se guarda nada en el navegador: si la página se recarga, el aviso
   empieza de cero. Quien repite con el mismo correo recibe el mismo código.

   El boletín va por región (region.ts): en Europa hay una casilla sin marcar;
   en el resto, un texto junto al botón avisa de que pedir el documento
   suscribe, con la baja a un clic. El CMS vuelve a comprobar la región.

   Sin JavaScript no hay aviso: los botones llevan al mensaje directo de la
   cuenta, donde el bot explica cómo pedirlo. */

import { pidePermisoExpreso } from "./region";

const CODIGO = /^[A-Z]{3}-\d{3}$/;
/** Lo mínimo que hay que pasar en un perfil para que cuente como abierto. */
const ESPERA_MS = 5000;

/* En un teléfono o una tableta el enlace se deja tal cual: un toque sobre un
   enlace normal es lo que hace que iOS y Android abran la app. */
const esMovil = (): boolean => {
    const datos = (navigator as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData;
    return datos?.mobile === true || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/i.test(navigator.userAgent));
};

/* En un ordenador, pestaña nueva pedida expresamente. Si el navegador la
   niega, se deja seguir al enlace, que también la pide (`target="_blank"`). */
const abrirAparte = (evento: MouseEvent, enlace: HTMLAnchorElement): void => {
    if (esMovil() || evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
    const ventana = window.open(enlace.href, "_blank");
    if (!ventana) return;
    ventana.opener = null;
    evento.preventDefault();
};

export function initRetribucion(): void {
    const dialogo = document.querySelector<HTMLDialogElement>("[data-retribucion]");
    if (!dialogo || typeof dialogo.showModal !== "function" || dialogo.dataset.listo) return;
    dialogo.dataset.listo = "1";

    const formulario = dialogo.querySelector<HTMLFormElement>("[data-boletin]");
    const pedir = dialogo.querySelector<HTMLButtonElement>("[data-retribucion-pedir]");
    const pista = dialogo.querySelector<HTMLElement>("[data-retribucion-pista]");
    const correo = dialogo.querySelector<HTMLInputElement>('input[name="email"]');
    const casilla = dialogo.querySelector<HTMLElement>("[data-boletin-casilla]");
    const permiso = dialogo.querySelector<HTMLInputElement>('input[name="consent"]');
    const aviso = dialogo.querySelector<HTMLElement>("[data-boletin-aviso]");
    const trampa = dialogo.querySelector<HTMLInputElement>('input[name="website"]');
    const cuentas = Array.from(dialogo.querySelectorAll<HTMLAnchorElement>("[data-cuenta]"));
    const pasoCorreo = dialogo.querySelector<HTMLElement>("[data-retribucion-correo]");
    const pasoCodigo = dialogo.querySelector<HTMLElement>("[data-retribucion-codigo]");
    const salida = dialogo.querySelector<HTMLElement>("[data-codigo]");
    const copiar = dialogo.querySelector<HTMLButtonElement>("[data-codigo-copiar]");
    const enlaceDm = dialogo.querySelector<HTMLAnchorElement>("[data-retribucion-dm]");
    /* el tambor de junto al botón: boceto.ts lo hace redoblar con `data-redoble` */
    const tambor = dialogo.querySelector<HTMLElement>("[data-tambor]");
    if (!formulario || !pedir || !pista || !correo || !pasoCorreo || !pasoCodigo || !salida) return;

    let codigo = "";
    let pidiendo = false;
    /* "casilla" hasta que se abre el aviso y se sabe desde dónde nos leen. */
    let modo: "casilla" | "aviso" = "casilla";
    const dmBase = enlaceDm?.href ?? "";

    const faltan = () => cuentas.filter((cuenta) => !cuenta.classList.contains("seguida")).length;
    const correoValido = () => correo.value.trim() !== "" && correo.validity.valid;

    const decir = (texto: string | undefined, alerta = false) => {
        if (texto) pista.textContent = texto;
        pista.classList.remove("aviso");
        if (!alerta) return;
        void pista.offsetWidth;
        pista.classList.add("aviso");
    };

    /* El correo no se toca mientras se pide el código ni después: el código
       va con ese correo. */
    const bloquearCorreo = (valor: boolean) => {
        correo.readOnly = valor;
    };

    /* Ya hay código: del paso del correo queda solo el correo, bloqueado, y
       debajo aparece el paso del mensaje directo. */
    const mostrarCodigo = () => {
        bloquearCorreo(true);
        pasoCorreo.classList.add("bloqueado");
        pasoCodigo.hidden = false;
        salida.textContent = codigo;
        /* el enlace lleva el código: si la conversación ya existía, Instagram
           se lo pasa al bot sin que haya que escribirlo */
        if (enlaceDm && dmBase) enlaceDm.href = `${dmBase}?ref=${codigo.replace("-", "")}`;
        tambor?.setAttribute("data-redoble", "");
        decir(pista.dataset.gracias);
    };

    const estado = (alerta = false) => {
        if (codigo) return;
        const pendientes = faltan();
        const listo = pendientes === 0 && correoValido();
        if (listo && !pidiendo) pedir.removeAttribute("aria-disabled");
        else pedir.setAttribute("aria-disabled", "true");
        if (pendientes > 1) decir(pista.dataset.faltan?.replace("{n}", String(pendientes)), alerta);
        else if (pendientes === 1) decir(pista.dataset.faltaUna, alerta);
        else if (!correoValido()) decir(pista.dataset.correo, alerta);
        else decir(pista.dataset.lista);
    };

    /* Un perfil cuenta como abierto cuando la persona pasa fuera de esta
       página al menos cinco segundos después de pulsarlo: lo justo para que
       el perfil cargue y se pueda seguir. La página no puede ver la otra
       pestaña ni la app, así que mide el tiempo que ella misma deja de estar
       delante (oculta o sin foco). Quien vuelve antes tiene que abrirlo otra
       vez. */
    let enCurso: { cuenta: HTMLAnchorElement; fuera: number | null; reloj: number } | null = null;
    const soltar = () => {
        if (!enCurso) return;
        window.clearTimeout(enCurso.reloj);
        enCurso.cuenta.classList.remove("esperando");
        enCurso = null;
    };
    const contar = () => {
        if (!enCurso) return;
        const { cuenta } = enCurso;
        soltar();
        cuenta.classList.add("seguida");
        estado();
    };
    const salir = () => {
        if (!enCurso || enCurso.fuera !== null) return;
        enCurso.fuera = Date.now();
        /* el reloj marca la ficha aunque la persona tarde en volver; en un
           teléfono se para con la página, y entonces decide `volver` */
        enCurso.reloj = window.setTimeout(contar, ESPERA_MS);
    };
    const volver = () => {
        if (!enCurso || enCurso.fuera === null) return;
        if (Date.now() - enCurso.fuera >= ESPERA_MS) {
            contar();
            return;
        }
        soltar();
        decir(pista.dataset.pronto, true);
    };
    document.addEventListener("visibilitychange", () => (document.hidden ? salir() : volver()));
    window.addEventListener("blur", salir);
    window.addEventListener("focus", volver);

    cuentas.forEach((cuenta) =>
        cuenta.addEventListener("click", (evento) => {
            if (cuenta.classList.contains("seguida")) {
                abrirAparte(evento, cuenta);
                return;
            }
            soltar();
            enCurso = { cuenta, fuera: null, reloj: 0 };
            cuenta.classList.add("esperando");
            abrirAparte(evento, cuenta);
        })
    );
    enlaceDm?.addEventListener("click", (evento) => abrirAparte(evento, enlaceDm));
    correo.addEventListener("input", () => {
        correo.removeAttribute("aria-invalid");
        estado();
    });

    formulario.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        const destino = formulario.dataset.destino;
        if (codigo || pidiendo || !destino) return;
        if (faltan() > 0) {
            estado(true);
            cuentas.find((cuenta) => !cuenta.classList.contains("seguida"))?.focus();
            return;
        }
        if (!correoValido()) {
            correo.setAttribute("aria-invalid", "true");
            estado(true);
            correo.focus();
            return;
        }

        pidiendo = true;
        bloquearCorreo(true);
        pedir.setAttribute("aria-disabled", "true");
        decir(pista.dataset.pidiendo);
        /* El código se copia solo al generarse. La copia se pide ya, dentro
           del gesto de la persona, y el texto se entrega cuando llega: Safari
           no deja escribir en el portapapeles después de esperar a la red. */
        let entregar: (valor: string | null) => void = () => {};
        let copia: Promise<boolean> = Promise.resolve(false);
        if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
            const contenido = new Promise<Blob>((resolver, rechazar) => {
                entregar = (valor) => (valor ? resolver(new Blob([valor], { type: "text/plain" })) : rechazar(new Error("sin código")));
            });
            copia = navigator.clipboard.write([new ClipboardItem({ "text/plain": contenido })]).then(
                () => true,
                () => false
            );
        }
        const texto = modo === "aviso" ? aviso : casilla;
        try {
            const respuesta = await fetch(destino, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: correo.value.trim(),
                    mode: modo,
                    consent: modo === "casilla" && permiso?.checked === true,
                    consentText: texto?.textContent?.replace(/\s+/g, " ").trim() ?? "",
                    source: formulario.dataset.origen ?? "web",
                    language: formulario.dataset.idioma ?? "es",
                    website: trampa?.value ?? "",
                }),
            });
            const datos = (await respuesta.json().catch(() => ({}))) as { code?: string };
            if (respuesta.status === 400) {
                bloquearCorreo(false);
                correo.setAttribute("aria-invalid", "true");
                decir(pista.dataset.correo, true);
                correo.focus();
            } else if (!respuesta.ok || !CODIGO.test(datos.code ?? "")) {
                decir(pista.dataset.fallo, true);
            } else {
                codigo = datos.code as string;
                entregar(codigo);
                /* si el navegador no aceptó la copia adelantada, se intenta la directa */
                const copiado =
                    (await copia) ||
                    ((await navigator.clipboard?.writeText(codigo).then(
                        () => true,
                        () => false
                    )) ??
                        false);
                mostrarCodigo();
                if (copiado) decir(pista.dataset.copiadoSolo);
                enlaceDm?.focus();
            }
        } catch {
            decir(pista.dataset.fallo, true);
        } finally {
            entregar(null);
            pidiendo = false;
            if (!codigo) {
                bloquearCorreo(false);
                /* deja el botón como estaba sin pisar el mensaje de error */
                if (faltan() === 0 && correoValido()) pedir.removeAttribute("aria-disabled");
            }
        }
    });

    copiar?.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(codigo);
            decir(pista.dataset.copiado);
        } catch {
            /* sin portapapeles: el código está a la vista para escribirlo */
        }
    });
    /* clic fuera de la hoja: cerrar */
    dialogo.addEventListener("click", (evento) => {
        if (evento.target === dialogo) dialogo.close();
    });

    document.querySelectorAll<HTMLAnchorElement>("a[data-descarga]").forEach((enlace) =>
        enlace.addEventListener("click", (evento) => {
            if (evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
            evento.preventDefault();
            modo = pidePermisoExpreso() ? "casilla" : "aviso";
            if (casilla) casilla.hidden = modo === "aviso";
            if (aviso) aviso.hidden = modo === "casilla";
            if (!codigo) estado();
            dialogo.showModal();
        })
    );
    estado();
}
