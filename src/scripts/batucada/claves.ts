/* Lo que la página del modelo pedagógico anota en el navegador. Vive aparte
   para que el texto de «Cómo tratamos los datos» (components/legal/
   DataAndCookies.astro) las nombre desde la misma constante que las usa. */

/** La animación quedó en pausa (botón de la portada). */
export const CLAVE_PAUSA = "minkayni:modelo-pausa";
/** El código que el aviso de descarga dio a esta persona, para enseñárselo
    otra vez si vuelve. No guarda el correo. */
export const CLAVE_DESCARGA = "minkayni:modelo-descarga";
/** Por dónde iba esta pestaña en el aviso (perfiles abiertos y correo
    escrito), por si un perfil se abre en ella y hay que volver. Va en
    sessionStorage: se borra al cerrar la pestaña. */
export const CLAVE_AVISO = "minkayni:modelo-aviso";
