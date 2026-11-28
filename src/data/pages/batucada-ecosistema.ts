/* Fallback local de /projects/batucada-popular/ecosistema. */
import type { OrgCard } from "../../schemas/pages.zod";

export const batucadaEcosistemaFallback = {
    backLink: { text: "Batucada Popular", href: "/projects/batucada-popular/" },
    hero: {
        eyebrow: "El ecosistema",
        title: "La batucada no suena sola.",
        body: "Alrededor de la percusión creció un ecosistema de organizaciones, medios y escuelas que sostienen el proceso: investigación propia, organización adulta, comunicación popular y formación de nuevos liderazgos.",
    },
    pulseline: [{ text: "Investigar" }, { text: "Organizar" }, { text: "Comunicar" }, { text: "Formar" }],
    organismsHeading: {
        eyebrow: "Quiénes lo componen",
        title: "Un mismo pulso, varios cuerpos.",
    },
    organisms: [
        {
            kind: "Investigación",
            name: "CESCU",
            text: "Organización de derecho con estructura propia, dirigida por Camila Martínez, creada para comprender el conflicto que vive Guayaquil desde las experiencias de las juventudes y de las madres precarizadas de los barrios, para que el análisis y la data sean contados y entendidos por su propia gente en las comunidades afectadas por la violencia y la inseguridad.",
        },
        {
            kind: "Organización adulta",
            name: "Movimiento de Barrios Organizados",
            text: "Articula a madres vinculadas a las batucadas, lideresas reconocidas y nuevas mujeres. Discute las necesidades de la ciudad desde los propios barrios, con autonomía frente a las agendas político-electorales y de la cooperación.",
        },
        {
            kind: "Comunicación popular",
            name: "Radio Sin Paro",
            text: "Radio juvenil y campañas que disputan los discursos que muestran a los jóvenes de los sectores populares solo como sospechosos o víctimas: contranarrativas contadas desde el talento y la organización.",
        },
        {
            kind: "Formación",
            name: "Escuela de Líderes Jóvenes",
            text: "Junto a los campamentos juveniles, forma liderazgos con filosofía, debate y formación política: de los liderazgos totalitarios a formas rotativas, colaborativas y asamblearias.",
        },
        {
            kind: "La semilla",
            name: "Batambá",
            text: "Movimiento feminista comunitario que llevó la percusión a los barrios. Las madres que sostenían la vida comunitaria integraron a sus hijas e hijos: ahí empezó el relevo generacional de la batucada.",
        },
        {
            kind: "Proyección",
            name: "CAIS — Paraíso de la Flor",
            text: "El Centro de Articulación e Innovación Social, proyectado en Paraíso de la Flor, se concibe como un ecosistema territorial para fortalecer la organización comunitaria, ampliar el acceso a servicios y generar respuestas innovadoras frente a las desigualdades sociales, económicas, ambientales y tecnológicas de los barrios populares de Guayaquil. Busca ser un espacio permanente de convergencia entre organizaciones sociales y comunitarias, organismos internacionales, universidades, empresas y los gobiernos nacional y local, con una gobernanza colaborativa.",
        },
    ] as OrgCard[],
    horizonsHeading: {
        eyebrow: "Hacia dónde vamos",
        title: "El horizonte: tres a cinco años.",
        body: "La aspiración es convertirse en una de las agrupaciones juveniles más fuertes de Latinoamérica. Estos son los caminos en construcción:",
    },
    horizons: [
        {
            title: "Una red latinoamericana",
            description:
                "Conectar iniciativas juveniles y barriales de Colombia, Ecuador, Brasil, México y El Salvador para investigar juntas, intercambiar aprendizajes y elevar el debate sobre cómo los barrios sobreviven y transitan la violencia.",
        },
        {
            title: "Tambores de plástico reciclado",
            description:
                "Propuesta junto a la ESPOL: crear instrumentos musicales a partir de desechos plásticos con impresión 3D, para que la falta de tambores deje de ser una barrera para llegar a más barrios.",
        },
        {
            title: "Tecnología y oportunidades",
            description:
                "Formación en redes y herramientas digitales con la Universidad de Guayaquil, y módulos de sostenibilidad y economía circular con el Servicio Jesuita a Refugiados: emprendimientos que superen las economías de emergencia.",
        },
        {
            title: "Guayaquil suena y se cuida",
            description:
                "Propuesta de comunidades protectoras desde el arte, la organización juvenil y la comunicación popular: talleres permanentes, campamentos, escuela de líderes, radio juvenil y protocolos de protección.",
        },
    ],
    alliesHeading: {
        eyebrow: "Alianzas que amplifican",
        title: "Nadie toca solo.",
    },
    allies: [
        { text: "ONU Mujeres" },
        { text: "PNUD" },
        { text: "GIZ" },
        { text: "Misión Alianza" },
        { text: "Fundación Terranueva" },
        { text: "CDH" },
        { text: "Servicio Jesuita a Refugiados" },
        { text: "ESPOL" },
        { text: "Universidad de Guayaquil" },
        { text: "Global Initiative (Resilience Fund)" },
    ],
    ctaHeading: {
        eyebrow: "Súmate al ecosistema",
        title: "Hagamos que el ritmo llegue más lejos.",
    },
    ctaPrimary: { text: "Escríbenos por WhatsApp", href: "https://wa.me/593985261647" },
    ctaSecondary: { text: "Volver al proyecto", href: "/projects/batucada-popular/" },
    /* Meta description propia: sin ella todas las páginas heredaban la
       descripción global y competían entre sí en los buscadores. */
    seo: { metaDescription: "Las organizaciones, medios y escuelas que sostienen la Batucada Popular: investigación propia, organización adulta, comunicación y formación de liderazgos." },
};
