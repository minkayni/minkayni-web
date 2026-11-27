/* Lo que la página del modelo pedagógico anota en el navegador. Vive aparte
   para que el texto de «Cómo tratamos los datos» (components/legal/
   DataAndCookies.astro) las nombre desde la misma constante que las usa. */

/** La animación quedó en pausa (botón de la portada). */
export const CLAVE_PAUSA = "minkayni:modelo-pausa";
/** El aviso de descarga ya se respondió: no se vuelve a preguntar. */
export const CLAVE_DESCARGA = "minkayni:modelo-descarga";
/** Ya se dejó un correo para el boletín. Guarda solo la marca, no el correo. */
export const CLAVE_BOLETIN = "minkayni:boletin";
