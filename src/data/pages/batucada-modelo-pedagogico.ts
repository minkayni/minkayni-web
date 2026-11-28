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
/** Quien hizo el diseño gráfico y las ilustraciones del documento, que son
    también las de esta página. El nombre es el que usa para firmar. */
export const creditoGrafico = { nombre: "Shoko" };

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
        body: "Durante años, la Batucada Popular educó sin un documento que recogiera su forma de trabajar. Su propuesta pedagógica se construyó en la práctica, a partir de las necesidades de cada barrio. Este documento la reconstruye junto a quienes la hicieron posible: las ideas y prácticas con las que niñas, niños y jóvenes de Guayaquil aprenden a expresarse en público, a resolver conflictos sin violencia, a reconocer sus derechos y a enseñar a otras personas.",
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
    aboutBody: "El documento habla de reconstruir un modelo pedagógico, no de crearlo, porque ese modelo ya existe, funciona y tiene autoras y autores. Aquí, «modelo pedagógico» quiere decir el conjunto de ideas y prácticas con las que un grupo responde a cuatro preguntas: para qué educa, a quiénes, qué espera que aprendan y cómo lo hace. No es un manual ni una receta.\n\nEs una sistematización: un ejercicio para ordenar la experiencia vivida, analizarla con mirada crítica, comprender por qué sucedió lo que sucedió y obtener aprendizajes útiles para otras organizaciones. Abarca el trabajo educativo de la Batucada entre 2019 y 2025 en el Suburbio, Socio Vivienda, Bastión Popular, Isla Trinitaria y los demás sectores donde ha estado presente.\n\nEntre junio y agosto de 2026, un equipo de la Universidad Casa Grande observó ensayos y talleres, acompañó talleres de cartografía, recopiló bitácoras y entrevistó a jóvenes facilitadores y a las personas fundadoras de la Batucada. Todo lo escrito se devuelve al colectivo para su revisión.",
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
        body: "Cada capítulo cierra con una tabla que resume sus principales acciones y decisiones, para entender en qué condiciones funcionó cada práctica.",
    },
    chapters: [
        { number: "01", title: "El territorio que hizo necesaria la Batucada", text: "El Suburbio, Socio Vivienda, Bastión Popular y la Isla Trinitaria: cómo cambió la violencia en estos sectores y por qué hizo falta una respuesta desde la propia comunidad." },
        { number: "02", title: "La práctica antes que la teoría", text: "Al principio hubo tambores, una necesidad del barrio y personas dispuestas a intentarlo." },
        { number: "03", title: "El horizonte político", text: "Para qué educa la Batucada: los tambores convocan y, a su alrededor, se construyen dignidad y derechos." },
        { number: "04", title: "La comunidad pedagógica", text: "Educar es una tarea colectiva: participantes, jóvenes facilitadores, familias y referentes del barrio enseñan y aprenden juntos." },
        { number: "05", title: "Fundamentos pedagógicos", text: "Siete ideas sobre cómo aprenden las personas, presentes en el trabajo cotidiano de la Batucada." },
        { number: "06", title: "La experiencia pedagógica", text: "El camino de cada participante: desde el primer encuentro con el colectivo hasta que participa, toma decisiones, cuida y propone junto a otras personas." },
        { number: "07", title: "La construcción del sujeto", text: "Lo que cambia en cada persona: cómo se ve a sí misma, cómo se siente parte del grupo y cómo aprende a cuidar de los demás." },
        { number: "08", title: "La producción colectiva de conocimiento", text: "Un conocimiento construido durante años de práctica, errores, diálogo y nuevos intentos." },
        { number: "09", title: "Mediaciones pedagógicas", text: "La música, el tambor, el cuerpo, el juego, el diálogo y la celebración, y lo que los convierte en experiencias educativas." },
        { number: "10", title: "El modelo inacabado", text: "Una guía para otras experiencias: el lugar y las personas pueden cambiar, pero los principios se mantienen." },
        { number: "A", title: "Anexo conceptual y metodológico", text: "Las teorías y la metodología con las que se elaboró el informe, junto con las evidencias del trabajo de campo." },
    ],
    teamHeading: {
        eyebrow: "Quiénes lo hicieron",
        title: "Estudiantes y docentes de la *Universidad Casa Grande.*",
        body: "La reconstrucción del modelo fue un proyecto de vinculación con la comunidad de la carrera de Ciencias de la Educación de la Universidad Casa Grande, parte de una investigación sobre las prácticas pedagógicas que forman liderazgos juveniles en la Batucada Popular de Guayaquil.",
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
            text: "El centro de estudios de la Batucada investiga la violencia que vive Guayaquil desde la experiencia de las juventudes y de las madres de los barrios.",
            href: "https://cescuestudios.org/quienes-somos/",
            linkText: "Ir a cescuestudios.org",
            external: true,
        },
        {
            eyebrow: "Artículo · FLACSO Ecuador",
            title: "Construir con lo que hay: de la desposesión y la violencia a futuros vivibles",
            text: "Cristina Cielo, Cristina Vera y Vanessa Bone analizan cómo las ciudades costeras del Ecuador construyen futuros posibles. El estudio presenta a la Batucada Popular como una de sus «infraestructuras afectivas».",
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
            text: "El conversatorio que analizó la experiencia como una respuesta comunitaria de cuidado y seguridad.",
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
