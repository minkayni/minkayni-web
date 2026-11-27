/* El aviso de retribución de la página del modelo pedagógico.

   El documento es gratuito. Antes de descargarlo, la página pide a cambio
   seguir las cuentas de la Batucada y de la fundación, y ofrece aportar.

   Es un acuerdo de palabra: ni Instagram ni TikTok ofrecen a un sitio web una
   forma de comprobar que una visita sigue a una cuenta, así que el aviso da
   por bueno que la persona abrió cada perfil (o que dice que ya los sigue).
   La elección se recuerda en este navegador para no volver a preguntar.

   Mejora progresiva: sin JavaScript, o si el navegador no tiene <dialog>, los
   enlaces de descarga funcionan directamente. */

const CLAVE = "minkayni:modelo-descarga";

export function initRetribucion(): void {
    const dialogo = document.querySelector<HTMLDialogElement>("[data-retribucion]");
    if (!dialogo || typeof dialogo.showModal !== "function" || dialogo.dataset.listo) return;
    dialogo.dataset.listo = "1";

    const descarga = dialogo.querySelector<HTMLAnchorElement>("[data-retribucion-descarga]");
    const pista = dialogo.querySelector<HTMLElement>("[data-retribucion-pista]");
    const yaLosSigo = dialogo.querySelector<HTMLButtonElement>("[data-retribucion-ya]");
    const cuentas = Array.from(dialogo.querySelectorAll<HTMLAnchorElement>("[data-cuenta]"));
    if (!descarga) return;

    let libre = false;
    try {
        libre = window.localStorage.getItem(CLAVE) === "1";
    } catch {
        /* sin almacenamiento: se pregunta en cada visita */
    }

    const actualizar = () => {
        const faltan = cuentas.filter((cuenta) => !cuenta.classList.contains("seguida")).length;
        if (!libre && faltan === 0) libre = true;
        if (libre) {
            descarga.removeAttribute("aria-disabled");
            if (yaLosSigo) yaLosSigo.hidden = true;
            try {
                window.localStorage.setItem(CLAVE, "1");
            } catch {
                /* sin almacenamiento */
            }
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
        if (!libre) {
            evento.preventDefault();
            pista?.classList.remove("aviso");
            void pista?.offsetWidth;
            pista?.classList.add("aviso");
            return;
        }
        /* la descarga se abre en otra pestaña; aquí ya no hace falta el aviso */
        window.setTimeout(() => dialogo.close(), 0);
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
    actualizar();
}
