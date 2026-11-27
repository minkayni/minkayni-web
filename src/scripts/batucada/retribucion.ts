/* El aviso de retribución de la página del modelo pedagógico.

   El documento es gratuito. Antes de descargarlo, la página pide dos cosas:
   abrir los perfiles de la Batucada y de la fundación, y un correo, al que
   el CMS envía también el documento.

   Seguir las cuentas es un acuerdo de palabra: ni Instagram ni TikTok ofrecen
   a un sitio web una forma de comprobar que una visita sigue a una cuenta, así
   que el aviso da por bueno que la persona abrió cada perfil.

   El boletín va por región (region.ts). Donde la ley pide que lo elija la
   persona —Europa— hay una casilla sin marcar. En el resto, un texto junto
   al botón avisa de que descargar suscribe, con la baja a un clic. El CMS
   vuelve a comprobar la región por su cuenta y, ante la duda, no suscribe.

   La descarga no espera al CMS: el botón es un enlace de verdad, que abre el
   PDF en el mismo gesto, y el correo sale en segundo plano. Si el CMS no
   responde, el documento se descarga igual: está antes que la lista.

   La respuesta se recuerda en este navegador para no volver a preguntar.
   Mejora progresiva: sin JavaScript, o si el navegador no tiene <dialog>, los
   enlaces de descarga funcionan directamente. */

import { CLAVE_DESCARGA } from "./claves";
import { pidePermisoExpreso } from "./region";

const recuerda = (clave: string): boolean => {
    try {
        return window.localStorage.getItem(clave) === "1";
    } catch {
        return false; /* sin almacenamiento: se pregunta en cada visita */
    }
};
const anota = (clave: string): void => {
    try {
        window.localStorage.setItem(clave, "1");
    } catch {
        /* sin almacenamiento */
    }
};

export function initRetribucion(): void {
    const dialogo = document.querySelector<HTMLDialogElement>("[data-retribucion]");
    if (!dialogo || typeof dialogo.showModal !== "function" || dialogo.dataset.listo) return;
    dialogo.dataset.listo = "1";

    const formulario = dialogo.querySelector<HTMLFormElement>("[data-boletin]");
    const descarga = dialogo.querySelector<HTMLAnchorElement>("[data-retribucion-descarga]");
    const pista = dialogo.querySelector<HTMLElement>("[data-retribucion-pista]");
    const correo = dialogo.querySelector<HTMLInputElement>('input[name="email"]');
    const casilla = dialogo.querySelector<HTMLElement>("[data-boletin-casilla]");
    const permiso = dialogo.querySelector<HTMLInputElement>('input[name="consent"]');
    const aviso = dialogo.querySelector<HTMLElement>("[data-boletin-aviso]");
    const trampa = dialogo.querySelector<HTMLInputElement>('input[name="website"]');
    const cuentas = Array.from(dialogo.querySelectorAll<HTMLAnchorElement>("[data-cuenta]"));
    /* el tambor de junto al botón: boceto.ts lo hace redoblar con `data-redoble` */
    const tambor = dialogo.querySelector<HTMLElement>("[data-tambor]");
    if (!descarga || !pista) return;

    let libre = recuerda(CLAVE_DESCARGA);
    /* "casilla" hasta que se abre el aviso y se sabe desde dónde nos leen. */
    let modo: "casilla" | "aviso" = "casilla";

    const faltan = () => cuentas.filter((cuenta) => !cuenta.classList.contains("seguida")).length;
    const correoValido = () => !correo || (correo.value.trim() !== "" && correo.validity.valid);

    const decir = (texto: string | undefined, alerta = false) => {
        if (texto) pista.textContent = texto;
        pista.classList.remove("aviso");
        if (!alerta) return;
        void pista.offsetWidth;
        pista.classList.add("aviso");
    };
    const estado = (alerta = false) => {
        const pendientes = faltan();
        const listo = pendientes === 0 && correoValido();
        if (libre || listo) descarga.removeAttribute("aria-disabled");
        else descarga.setAttribute("aria-disabled", "true");
        /* redoble de tambor mientras está todo listo y falta pulsar */
        tambor?.toggleAttribute("data-redoble", listo && !libre);
        if (libre) return;
        if (pendientes > 1) decir(pista.dataset.faltan?.replace("{n}", String(pendientes)), alerta);
        else if (pendientes === 1) decir(pista.dataset.faltaUna, alerta);
        else if (!correoValido()) decir(pista.dataset.correo, alerta);
        else decir(pista.dataset.lista);
    };

    /* El correo sale sin esperar respuesta: `keepalive` lo deja terminar aunque
       la pestaña cambie al PDF. */
    const enviar = () => {
        const destino = formulario?.dataset.destino;
        if (!destino || !correo) return;
        const texto = modo === "aviso" ? aviso : casilla;
        void fetch(destino, {
            method: "POST",
            keepalive: true,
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
        }).catch(() => {
            /* el documento ya se abrió; el correo se pierde y no pasa nada más */
        });
    };

    cuentas.forEach((cuenta) =>
        cuenta.addEventListener("click", () => {
            cuenta.classList.add("seguida");
            estado();
        })
    );
    correo?.addEventListener("input", () => {
        correo.removeAttribute("aria-invalid");
        estado();
    });
    descarga.addEventListener("click", (evento) => {
        if (libre) return;
        if (faltan() > 0) {
            evento.preventDefault();
            estado(true);
            cuentas.find((cuenta) => !cuenta.classList.contains("seguida"))?.focus();
            return;
        }
        if (!correoValido()) {
            evento.preventDefault();
            correo?.setAttribute("aria-invalid", "true");
            estado(true);
            correo?.focus();
            return;
        }
        /* Adelante: el enlace abre el PDF en otra pestaña y el aviso se queda
           abierto con las gracias y, para quien pueda, el aporte. */
        enviar();
        libre = true;
        anota(CLAVE_DESCARGA);
        tambor?.removeAttribute("data-redoble");
        decir(pista.dataset.gracias);
    });
    /* Enter en el correo equivale a pulsar el botón. */
    formulario?.addEventListener("submit", (evento) => {
        evento.preventDefault();
        descarga.click();
    });
    /* clic fuera de la hoja: cerrar */
    dialogo.addEventListener("click", (evento) => {
        if (evento.target === dialogo) dialogo.close();
    });

    document.querySelectorAll<HTMLAnchorElement>("a[data-descarga]").forEach((enlace) =>
        enlace.addEventListener("click", (evento) => {
            if (libre) return;
            evento.preventDefault();
            modo = pidePermisoExpreso() ? "casilla" : "aviso";
            if (casilla) casilla.hidden = modo === "aviso";
            if (aviso) aviso.hidden = modo === "casilla";
            estado();
            dialogo.showModal();
        })
    );
    estado();
}
