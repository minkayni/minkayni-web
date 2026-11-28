/* El aviso de retribución de la página del modelo pedagógico.

   El documento es gratuito, pero no se descarga desde la web: se entrega por
   mensaje directo de Instagram, que es el único sitio donde se puede
   comprobar de verdad que alguien sigue a una cuenta. El aviso lleva a la
   persona por tres pasos:

   1. Abrir los perfiles de la Batucada y de la fundación. De los tres, solo
      el Instagram de la Batucada se comprueba después; los otros son un
      acuerdo de palabra (ni TikTok ni una segunda cuenta se pueden comprobar).
   2. Dejar un correo y generar el código. El CMS lo da, se copia solo y el
      correo queda bloqueado: el código va con ese correo.
   3. Escribir ese código por mensaje directo. El bot del CMS comprueba el
      follow y responde con el documento, que sale también al correo.

   El boletín va por región (region.ts): en Europa hay una casilla sin marcar;
   en el resto, un texto junto al botón avisa de que pedir el documento
   suscribe, con la baja a un clic. El CMS vuelve a comprobar la región.

   Dos memorias, las dos en este navegador:
   - El código (localStorage), para enseñarlo otra vez a quien vuelve.
   - El avance (sessionStorage, dura lo que la pestaña): qué perfiles se
     abrieron y qué correo se escribió. Los perfiles se abren en otra pestaña,
     pero hay navegadores —los que llevan dentro Instagram o Facebook, sobre
     todo— que los abren en la misma: al volver, la página se recarga y el
     aviso se reabre donde se quedó.

   Sin JavaScript no hay aviso: los botones llevan al mensaje directo de la
   cuenta, donde el bot explica cómo pedirlo. */

import { CLAVE_AVISO, CLAVE_DESCARGA } from "./claves";
import { pidePermisoExpreso } from "./region";

const CODIGO = /^[A-Z]{3}-\d{3}$/;

interface Avance {
    abierto: boolean;
    seguidas: string[];
    correo: string;
}

const recordado = (): string => {
    try {
        const valor = window.localStorage.getItem(CLAVE_DESCARGA) ?? "";
        return CODIGO.test(valor) ? valor : "";
    } catch {
        return ""; /* sin almacenamiento: se pide otra vez en cada visita */
    }
};
const anota = (codigo: string): void => {
    try {
        window.localStorage.setItem(CLAVE_DESCARGA, codigo);
    } catch {
        /* sin almacenamiento */
    }
};
const leerAvance = (): Avance => {
    try {
        const dato = JSON.parse(window.sessionStorage.getItem(CLAVE_AVISO) ?? "{}") as Partial<Avance>;
        return { abierto: dato.abierto === true, seguidas: Array.isArray(dato.seguidas) ? dato.seguidas.map(String) : [], correo: typeof dato.correo === "string" ? dato.correo : "" };
    } catch {
        return { abierto: false, seguidas: [], correo: "" };
    }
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

    let codigo = recordado();
    let pidiendo = false;
    /* "casilla" hasta que se abre el aviso y se sabe desde dónde nos leen. */
    let modo: "casilla" | "aviso" = "casilla";
    const dmBase = enlaceDm?.href ?? "";

    const faltan = () => cuentas.filter((cuenta) => !cuenta.classList.contains("seguida")).length;
    const correoValido = () => correo.value.trim() !== "" && correo.validity.valid;

    const guardarAvance = () => {
        try {
            const avance: Avance = { abierto: dialogo.open, seguidas: cuentas.filter((cuenta) => cuenta.classList.contains("seguida")).map((cuenta) => cuenta.dataset.cuenta ?? ""), correo: correo.value.trim() };
            window.sessionStorage.setItem(CLAVE_AVISO, JSON.stringify(avance));
        } catch {
            /* sin almacenamiento: el avance vale mientras no se recargue la página */
        }
    };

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
       debajo aparece el paso del mensaje directo. Quien vuelve otro día trae
       el código pero no el correo (no se guarda): ahí el paso entero se quita. */
    const mostrarCodigo = () => {
        cuentas.forEach((cuenta) => cuenta.classList.add("seguida"));
        bloquearCorreo(true);
        pasoCorreo.classList.add("bloqueado");
        pasoCorreo.hidden = correo.value.trim() === "";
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

    const abrir = () => {
        modo = pidePermisoExpreso() ? "casilla" : "aviso";
        if (casilla) casilla.hidden = modo === "aviso";
        if (aviso) aviso.hidden = modo === "casilla";
        if (codigo) mostrarCodigo();
        else estado();
        if (!dialogo.open) dialogo.showModal();
        guardarAvance();
    };

    cuentas.forEach((cuenta) =>
        cuenta.addEventListener("click", () => {
            cuenta.classList.add("seguida");
            estado();
            /* antes de que el perfil se abra: si lo hace en esta pestaña, al
               volver el aviso sabe por dónde iba */
            guardarAvance();
        })
    );
    correo.addEventListener("input", () => {
        correo.removeAttribute("aria-invalid");
        estado();
        guardarAvance();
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
                anota(codigo);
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
    dialogo.addEventListener("close", guardarAvance);

    document.querySelectorAll<HTMLAnchorElement>("a[data-descarga]").forEach((enlace) =>
        enlace.addEventListener("click", (evento) => {
            if (evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
            evento.preventDefault();
            abrir();
        })
    );

    /* Lo que ya se hizo en esta pestaña antes de una recarga. */
    const avance = leerAvance();
    cuentas.forEach((cuenta) => cuenta.classList.toggle("seguida", avance.seguidas.includes(cuenta.dataset.cuenta ?? "")));
    if (avance.correo) correo.value = avance.correo;
    if (codigo) mostrarCodigo();
    else estado();
    if (avance.abierto) abrir();
}
