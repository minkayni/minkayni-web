/* El aviso de retribución de la página del modelo pedagógico.

   El documento es gratuito. Antes de descargarlo, la página pide a cambio
   seguir las cuentas de la Batucada y de la fundación, ofrece aportar y, al
   final, deja apuntar un correo para recibir novedades.

   Seguir las cuentas es un acuerdo de palabra: ni Instagram ni TikTok ofrecen
   a un sitio web una forma de comprobar que una visita sigue a una cuenta, así
   que el aviso da por bueno que la persona abrió cada perfil (o que dice que
   ya los sigue). La elección se recuerda en este navegador para no volver a
   preguntar.

   El correo es voluntario y la descarga no depende de él: un permiso que se
   pide a cambio de algo no es un permiso libre. Va al CMS con la casilla
   marcada por la persona y el texto exacto que aceptó.

   Mejora progresiva: sin JavaScript, o si el navegador no tiene <dialog>, los
   enlaces de descarga funcionan directamente. */

import { CLAVE_BOLETIN, CLAVE_DESCARGA } from "./claves";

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

function initBoletin(dialogo: HTMLDialogElement): void {
    const formulario = dialogo.querySelector<HTMLFormElement>("[data-boletin]");
    if (!formulario) return;
    const correo = formulario.querySelector<HTMLInputElement>('input[name="email"]');
    const permiso = formulario.querySelector<HTMLInputElement>('input[name="consent"]');
    const trampa = formulario.querySelector<HTMLInputElement>('input[name="website"]');
    const boton = formulario.querySelector<HTMLButtonElement>('button[type="submit"]');
    const estado = formulario.querySelector<HTMLElement>("[data-boletin-estado]");
    const textoPermiso = formulario.querySelector<HTMLElement>("[data-boletin-permiso]");
    if (!correo || !permiso || !boton || !estado) return;

    const decir = (texto: string | undefined, tono: "error" | "bien") => {
        estado.classList.remove("error", "bien");
        void estado.offsetWidth;
        estado.textContent = texto ?? "";
        estado.classList.add(tono);
    };
    const guardado = () => {
        formulario.classList.add("guardado");
        decir(estado.dataset.listo, "bien");
    };
    if (recuerda(CLAVE_BOLETIN)) guardado();

    let enviando = false;
    formulario.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        const destino = formulario.dataset.destino;
        if (enviando || !destino) return;

        const valor = correo.value.trim();
        correo.removeAttribute("aria-invalid");
        if (!valor || !correo.validity.valid) {
            correo.setAttribute("aria-invalid", "true");
            decir(estado.dataset.invalido, "error");
            correo.focus();
            return;
        }
        if (!permiso.checked) {
            decir(estado.dataset.permiso, "error");
            permiso.focus();
            return;
        }

        enviando = true;
        const rotulo = boton.textContent;
        boton.setAttribute("aria-disabled", "true");
        boton.textContent = boton.dataset.enviando ?? rotulo;
        try {
            const respuesta = await fetch(destino, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: valor,
                    consent: true,
                    consentText: textoPermiso?.textContent?.trim() ?? "",
                    source: formulario.dataset.origen ?? "web",
                    language: formulario.dataset.idioma ?? "es",
                    website: trampa?.value ?? "",
                }),
            });
            if (respuesta.status === 400) {
                correo.setAttribute("aria-invalid", "true");
                decir(estado.dataset.invalido, "error");
                correo.focus();
            } else if (!respuesta.ok) {
                decir(estado.dataset.fallo, "error");
            } else {
                anota(CLAVE_BOLETIN);
                guardado();
            }
        } catch {
            decir(estado.dataset.fallo, "error");
        } finally {
            enviando = false;
            boton.removeAttribute("aria-disabled");
            boton.textContent = rotulo;
        }
    });
}

export function initRetribucion(): void {
    const dialogo = document.querySelector<HTMLDialogElement>("[data-retribucion]");
    if (!dialogo || typeof dialogo.showModal !== "function" || dialogo.dataset.listo) return;
    dialogo.dataset.listo = "1";

    const descarga = dialogo.querySelector<HTMLAnchorElement>("[data-retribucion-descarga]");
    const pista = dialogo.querySelector<HTMLElement>("[data-retribucion-pista]");
    const yaLosSigo = dialogo.querySelector<HTMLButtonElement>("[data-retribucion-ya]");
    const cuentas = Array.from(dialogo.querySelectorAll<HTMLAnchorElement>("[data-cuenta]"));
    if (!descarga) return;

    let libre = recuerda(CLAVE_DESCARGA);

    const actualizar = () => {
        const faltan = cuentas.filter((cuenta) => !cuenta.classList.contains("seguida")).length;
        if (!libre && faltan === 0) libre = true;
        if (libre) {
            descarga.removeAttribute("aria-disabled");
            if (yaLosSigo) yaLosSigo.hidden = true;
            anota(CLAVE_DESCARGA);
        }
        if (!pista) return;
        const texto = libre ? pista.dataset.lista : faltan === 1 ? pista.dataset.faltaUna : pista.dataset.faltan?.replace("{n}", String(faltan));
        if (texto) pista.textContent = texto;
    };

    cuentas.forEach((cuenta) =>
        cuenta.addEventListener("click", () => {
            cuenta.classList.add("seguida");
            actualizar();
        })
    );
    yaLosSigo?.addEventListener("click", () => {
        libre = true;
        actualizar();
        descarga.focus();
    });
    descarga.addEventListener("click", (evento) => {
        /* Con la descarga activa el PDF se abre en otra pestaña y el aviso
           se queda abierto: al volver, quien quiera puede aportar o dejar su
           correo. */
        if (libre) return;
        evento.preventDefault();
        pista?.classList.remove("aviso");
        void pista?.offsetWidth;
        pista?.classList.add("aviso");
    });
    /* clic fuera de la hoja: cerrar */
    dialogo.addEventListener("click", (evento) => {
        if (evento.target === dialogo) dialogo.close();
    });

    document.querySelectorAll<HTMLAnchorElement>("a[data-descarga]").forEach((enlace) =>
        enlace.addEventListener("click", (evento) => {
            if (libre) return;
            evento.preventDefault();
            actualizar();
            dialogo.showModal();
        })
    );
    initBoletin(dialogo);
    actualizar();
}
