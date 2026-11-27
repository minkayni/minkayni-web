/* ¿Desde dónde nos leen? Solo para saber cómo preguntar por el boletín.

   En el Espacio Económico Europeo, el Reino Unido y Suiza, suscribir a
   alguien exige que lo elija con un gesto propio: ahí el aviso de descarga
   muestra una casilla sin marcar. En el resto basta con decirlo junto al
   botón. La web no sabe el país de quien la visita (es estática), así que se
   guía por la zona horaria del navegador, que no sale del equipo. El CMS
   vuelve a mirarlo con el país de la petición y manda el más estricto de los
   dos: equivocarse aquí solo puede acabar en no suscribir a alguien.

   Entran también los territorios europeos de ultramar y, por ir a lo seguro,
   toda zona `Europe/` aunque el país no esté en la lista. */
const ZONAS = /^(?:Europe\/|Atlantic\/(?:Canary|Madeira|Azores|Reykjavik|Faroe)$|Africa\/Ceuta$|Arctic\/Longyearbyen$|Indian\/(?:Reunion|Mayotte)$|America\/(?:Guadeloupe|Martinique|Cayenne|Marigot|St_Barthelemy)$)/;

/** Una zona horaria desconocida o vacía cuenta como estricta. */
export function zonaPidePermiso(zona: string | undefined | null): boolean {
    return !zona || ZONAS.test(zona);
}

export function pidePermisoExpreso(): boolean {
    try {
        return zonaPidePermiso(Intl.DateTimeFormat().resolvedOptions().timeZone);
    } catch {
        return true;
    }
}
