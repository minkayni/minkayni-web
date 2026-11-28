/* Fallback local de /projects/batucada-popular/modelo-pedagogico.

   El texto sale del propio documento: «Modelo Pedagógico de la Batucada
   Popular de Guayaquil» (Universidad Casa Grande, 2026). Es el mismo que
   carga en Strapi scripts/seed/modelo-pedagogico.mjs de minkayni-cms. */
import type { ImageMetadata } from "astro";
import type { CmsMedia } from "./types";
import Cover from "../../assets/batucada-popular/modelo-pedagogico-portada.webp";

/** El PDF tal como llega del CMS: basta la URL; el peso (KB) es para la nota. */
export type PedagogyFile = { url?: string | null; size?: number | null } | null;

/** Cuentas que el aviso de descarga invita a seguir, en este orden. Para
    sumar otra (el TikTok de Minkayni cuando exista) basta añadirla aquí. */
/** El equipo que hizo el diseño gráfico y las ilustraciones del documento,
    que son también las de esta página, con los nombres con que firman. */
export const creditoGrafico = { nombres: ["Shoko", "Heidy", "Dámaris", "Karla"] };

/** El documental sobre cómo se elaboró el modelo. Si el enlace deja de ser un
    vídeo de YouTube o Vimeo, la sección no se pinta. */
export const documental = { url: "https://youtu.be/JjFMvMJ9dCo" };

/** La cuenta de Instagram a la que se escribe el código: el bot del CMS
    comprueba ahí el follow y entrega el documento (INSTAGRAM_DM_USERNAME en
    el CMS tiene que ser la misma). */
export const cuentaDm = { usuario: "batucada_popular_" };

export const cuentasParaSeguir = [
    { id: "instagram-batucada", red: "Instagram", cuenta: "Batucada Popular", href: "https://www.instagram.com/batucada_popular_/" },
    { id: "tiktok-batucada", red: "TikTok", cuenta: "Batucada Popular", href: "https://www.tiktok.com/@batucada.popular" },
    { id: "instagram-minkayni", red: "Instagram", cuenta: "Fundación Minkayni", href: "https://www.instagram.com/minkayni_gye/" },
];

export const batucadaModeloPedagogicoFallback = {
    backLink: { text: "Batucada Popular", href: "/projects/batucada-popular/" },
    hero: {
        eyebrow: "Modelo pedagógico",
        title: "Una pedagogía que se vive *antes de nombrarse.*",
        body: "Durante años, la Batucada Popular educó sin tener nada por escrito. Su manera de enseñar se fue formando a prueba y error, según lo que pedía cada barrio. Este documento la recoge con la ayuda de quienes la crearon y describe las ideas y prácticas con las que niñas, niños y jóvenes de Guayaquil aprenden a hablar en público, a resolver conflictos sin violencia, a reconocer sus derechos y a enseñar a otras personas.",
    },
    pulseline: [{ text: "Educación popular" }, { text: "Pedagogía de la ternura" }, { text: "Ética del cuidado" }, { text: "Praxis" }],
    /* Portada y PDF: los pone el CMS (campos «cover» y «file»). La portada tiene
       respaldo local; el PDF no —pesa 29 MB y Cloudflare no admite archivos de
       más de 25 MB dentro del sitio—, así que el botón de descarga solo sale
       cuando el CMS trae el archivo. */
    cover: null as CmsMedia,
    coverLocalImage: Cover as ImageMetadata | undefined,
    file: null as PedagogyFile,
    downloadLabel: "Descargar el documento",
    documentNote: "PDF · 137 páginas",
    aboutHeading: {
        eyebrow: "El documento",
        title: "Un modelo que ya funcionaba y *nadie había escrito.*",
    },
    aboutBody: "Quienes escribieron el documento hablan de reconstruir el modelo porque ya existía, funcionaba y tenía autoras y autores. Llaman «modelo pedagógico» al conjunto de ideas y prácticas con que un grupo decide para qué educa, a quiénes, qué espera que aprendan y cómo lo hace. Describe una experiencia concreta, y quien quiera aplicarla tendrá que adaptarla a su lugar.\n\nEl trabajo es una sistematización. Ordena lo que la Batucada vivió entre 2019 y 2025, lo analiza con sentido crítico para entender por qué pasó lo que pasó y saca de ahí aprendizajes que otras organizaciones puedan usar. Cubre el Suburbio, Socio Vivienda, Bastión Popular, Isla Trinitaria y los demás sectores donde ha trabajado.\n\nEntre junio y agosto de 2026, un equipo de la Universidad Casa Grande observó ensayos y talleres, acompañó talleres de cartografía, recopiló bitácoras y entrevistó a jóvenes facilitadores y a las personas que fundaron la Batucada. Cada texto vuelve al colectivo para que lo corrija.",
    questionHeading: {
        eyebrow: "La pregunta que guía el estudio",
        title: "¿Qué prácticas, vínculos y decisiones de la educación popular hicieron posible que niñas, niños y jóvenes de barrios atravesados por la violencia pasaran a ser ciudadanos activos y comprometidos con su localidad?",
    },
    facts: [
        { value: "137", label: "páginas" },
        { value: "10", label: "capítulos y un anexo metodológico" },
        { value: "2019-2025", label: "la experiencia que se sistematiza" },
        { value: "2026", label: "trabajo de campo con la Universidad Casa Grande" },
    ],
    chaptersHeading: {
        eyebrow: "El recorrido",
        title: "Diez capítulos y *un anexo.*",
        body: "Cada capítulo termina con una tabla que resume las acciones y decisiones más importantes. Así se ve en qué condiciones funcionó cada práctica.",
    },
    chapters: [
        { number: "01", title: "El territorio que hizo necesaria la Batucada", text: "Cómo cambió la violencia en el Suburbio, Socio Vivienda, Bastión Popular y la Isla Trinitaria, y por qué la comunidad tuvo que buscar una respuesta propia." },
        { number: "02", title: "La práctica antes que la teoría", text: "Al principio había tambores, una necesidad en el barrio y personas con ganas de probar." },
        { number: "03", title: "El horizonte político", text: "Para qué educa la Batucada. Los tambores reúnen a la gente y, a partir de ahí, el colectivo trabaja por la dignidad y los derechos de cada persona." },
        { number: "04", title: "La comunidad pedagógica", text: "En la Batucada enseñan y aprenden a la vez los participantes, los jóvenes facilitadores, las familias y los referentes del barrio." },
        { number: "05", title: "Fundamentos pedagógicos", text: "Siete ideas sobre cómo aprende una persona, que se ven en lo que la Batucada hace cada día." },
        { number: "06", title: "La experiencia pedagógica", text: "Lo que pasa desde que alguien llega por primera vez al colectivo hasta que participa, toma decisiones, cuida a otros y propone." },
        { number: "07", title: "La construcción del sujeto", text: "Cómo cambia cada participante: la forma en que se ve, su lugar en el grupo y la responsabilidad que asume con los demás." },
        { number: "08", title: "La producción colectiva de conocimiento", text: "El saber que salió de años de hacer, equivocarse, conversar y volver a intentarlo." },
        { number: "09", title: "Mediaciones pedagógicas", text: "La música, el tambor, el cuerpo, el juego, la conversación y la celebración, y lo que hace falta para que cada uno se convierta en una experiencia educativa." },
        { number: "10", title: "El modelo inacabado", text: "El modelo puede orientar otras experiencias. Cambian el lugar y las personas; los principios se mantienen." },
        { number: "A", title: "Anexo conceptual y metodológico", text: "Las teorías y la metodología que se usaron para escribir el informe, con las evidencias del trabajo de campo." },
    ],
    teamHeading: {
        eyebrow: "Quiénes lo hicieron",
        title: "Estudiantes y docentes de la *Universidad Casa Grande.*",
        body: "La reconstrucción del modelo fue un proyecto de vinculación con la comunidad de la carrera de Ciencias de la Educación de la Universidad Casa Grande. Formó parte de una investigación sobre las prácticas pedagógicas con las que la Batucada Popular de Guayaquil forma liderazgos juveniles.",
    },
    team: [
        { title: "Dirección del proyecto de vinculación con la comunidad", description: "Cindy Heredia Silva" },
        { title: "Dirección del proyecto de investigación", description: "Cindy Heredia Silva, Tatiana Cozzarelli Vásquez y José Daniel Merchán Naranjo" },
        {
            title: "Trabajo de campo y escritura",
            description: "Richard Chichande Indacochea, Heidy Delgado Fernández, Karla Erazo Murillo, Johanna Gordillo López, Mabel Jimenez Peralta, Adela Limones Acosta, Marlin Lopez Guerrero, Dámaris Loor Delgado, Camila Morocho Ibarra, Renata Romero Gordillo y María José Rueda Jaramillo",
        },
        { title: "Institución", description: "Universidad Casa Grande · Facultad de Ecología Humana, Educación y Desarrollo · Carrera de Ciencias de la Educación. Guayaquil, 2026." },
    ],
    referencesHeading: {
        eyebrow: "Anexos y referencias",
        title: "Para seguir *leyendo.*",
        body: "",
    },
    references: [
        {
            eyebrow: "Investigación · CESCU",
            title: "Centro de Estudios Sociales, Comunitarios y Urbanos",
            text: "Investiga el conflicto que vive Guayaquil desde la experiencia de las juventudes y de las madres de los barrios.",
            href: "https://cescuestudios.org/quienes-somos/",
            linkText: "Ir a cescuestudios.org",
            external: true,
        },
        {
            eyebrow: "Artículo · FLACSO Ecuador",
            title: "Construir con lo que hay: de la desposesión y la violencia a futuros vivibles",
            text: "Cristina Cielo, Cristina Vera y Vanessa Bone estudian cómo las ciudades costeras del Ecuador construyen futuros vivibles. El artículo describe a la Batucada Popular como una de sus «infraestructuras afectivas».",
            href: "https://flacso.edu.ec/LabVIRS/wp-content/uploads/2026/08/Articulo_De-la-desposesion-y-la-violencia-a-futuros-vivibles_Version-Castellano.pdf",
            linkText: "Leer el artículo (PDF)",
            external: true,
        },
        {
            eyebrow: "Capítulo · Cultural Anthropology",
            title: "Coastal Cities in Ecuador: From Dispossession and Violence to Futures We Can Live With",
            text: "La versión en inglés del mismo estudio, publicada en 2026 en el libro abierto «Capture, Connect, Shift».",
            href: "https://www.culanth.org/fieldsights/coastal-cities-in-ecuador",
            linkText: "Leer en culanth.org",
            external: true,
        },
        {
            eyebrow: "Diálogo · FLACSO Ecuador",
            title: "Batucada Popular de Guayaquil: arte y violencia",
            text: "Un conversatorio que analizó la experiencia de la Batucada como una respuesta comunitaria de cuidado y seguridad.",
            href: "https://www.flacso.edu.ec/prog_investigacion_reproduccion_ampliada/?p=1328",
            linkText: "Ver en flacso.edu.ec",
            external: true,
        },
        {
            eyebrow: "En esta web",
            title: "Metodología DAARR",
            text: "Diagnóstico, Acción de aprendizaje, Acompañamiento, Revisión y Reflexión: el ciclo que el capítulo 6 describe en detalle.",
            href: "/projects/batucada-popular/#metodologia",
            linkText: "Ver la metodología",
            external: false,
        },
    ],
    ctaHeading: {
        eyebrow: "Para compartirlo con otras organizaciones",
        title: "¿Trabajas con niñez y juventud? *Conversemos.*",
    },
    ctaPrimary: { text: "Escríbenos por WhatsApp", href: "https://wa.me/593985261647" },
    ctaSecondary: { text: "Volver a Batucada Popular", href: "/projects/batucada-popular/" },
    seo: { metaDescription: "El Modelo Pedagógico de la Batucada Popular de Guayaquil: educación popular con niñez y juventud, sistematizada junto a la Universidad Casa Grande." },
};
