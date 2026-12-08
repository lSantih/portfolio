export const nav = [
  { href: '#inicio', label: 'Inicio' },
  { href: '#proyectos', label: 'Proyectos' },
  { href: '#automatizaciones', label: 'Automatizaciones' },
  { href: '#sobre-mi', label: 'Sobre mí' },
  { href: '#precios', label: 'Precios' },
] as const

/**
 * Configuración centralizada de contacto.
 * - `formEndpoint`: URL para envío directo (ej. Formspree "https://formspree.io/f/tu_id",
 *   Web3Forms "https://api.web3forms.com/submit?access_key=tu_key" o endpoint propio).
 *   Si se deja vacío (""), el formulario abre WhatsApp automáticamente con la consulta armada.
 * - `whatsappNumber`: Número en formato internacional (ej. "5491123456789").
 * - `email`: Correo para consultas directas.
 * - `linkedinUrl`: Perfil profesional de LinkedIn.
 */
export const contact = {
  formEndpoint: process.env.NEXT_PUBLIC_CONTACT_FORM_ENDPOINT ?? '',
  whatsappNumber: process.env.NEXT_PUBLIC_CONTACT_WHATSAPP ?? '5491100000000',
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? 'hola@santiagotomas.com',
  linkedinUrl: process.env.NEXT_PUBLIC_CONTACT_LINKEDIN ?? 'https://www.linkedin.com',
}

/** Builds a clean `wa.me` deep link using the centralized `contact.whatsappNumber`. */
export function buildWhatsappUrl(message: string) {
  const cleanPhone = contact.whatsappNumber.replace(/[^\d]/g, '')
  if (!cleanPhone) return ''
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`
}

export type ProjectDecision = {
  title: string
  description: string
}

export type ProjectTypography = {
  name: string
  role: string
  family: 'serif' | 'sans' | 'mono'
}

export type ProjectSwatch = {
  name: string
  hex: string
}

export type ProjectCaseStudy = {
  /** One-line commercial value headline inside the expanded case study. */
  headline: string
  /** Client industry or vertical. */
  sector: string
  /** Concrete commercial / UX bottleneck before the redesign or build. */
  challenge: string
  /** How the web solution resolves that bottleneck and drives business value. */
  solution: string
  /** Three strategic product & conversion decisions. */
  decisions: ProjectDecision[]
  /** Contained visual identity summary (typography + color tokens). */
  visualSystem: {
    typography: ProjectTypography[]
    palette: ProjectSwatch[]
  }
  /** Concrete deliverables included when a client requests a similar build. */
  deliverables: string[]
}

export type Project = {
  id: string
  name: string
  /** Shown in the browser bar of the preview. Never rendered as a link. */
  url: string
  kind: string
  summary: string
  tags: string[]
  /** 'concepto' is a self-initiated design study. Use 'publicado' only for real, live work. */
  status: 'concepto' | 'publicado'
  /** Longer description for the expanded view. */
  detail: string
  /** What the piece resolves, shown as a short list in the expanded view. */
  highlights: string[]
  /** Plan name from `pricing`, pre-selected in the contact form from the expanded view. */
  interest: string
  /** Published projects only: the public address, linked from the expanded view. */
  href?: string
  /** Desktop screenshot under /public, used when the project has no coded preview. */
  image?: string
  /** Optional mobile screenshot under /public for the mobile device frame. */
  mobileImage?: string
  /** Structured agency-style case study for the expanded modal. */
  caseStudy?: ProjectCaseStudy
}

/**
 * To add a real project, append an entry with status 'publicado', its `href`, `image`
 * (and optional `mobileImage`) plus `caseStudy`. A coded preview is optional: register
 * one under the same id in components/projects/previews.tsx.
 */
export const projects: Project[] = [
  {
    id: 'forma',
    name: 'Forma',
    url: 'estudioforma.demo',
    kind: 'Diseño y desarrollo web · Concepto',
    summary: 'Sitio editorial para un estudio de arquitectura: tipografía serena, obra en primer plano.',
    tags: ['Editorial', 'Arquitectura', 'Sitio institucional'],
    status: 'concepto',
    detail:
      'Un sitio institucional que deja hablar a la obra. Mucho aire, una serif con carácter y fotografía grande para que el estudio se presente con calma.',
    highlights: [
      'Una idea por pantalla, sin ruido alrededor',
      'Fotografía a sangre con epígrafes discretos',
      'Índice de obra pensado para crecer',
    ],
    interest: 'Sitio Web de Marca',
    caseStudy: {
      sector: 'Arquitectura & Interiorismo',
      headline: 'Transmitir autoridad de estudio y convertir visitas en consultas de proyectos de alto ticket.',
      challenge:
        'Muchos estudios profesionales pierden impacto en webs sobrecargadas o en redes sociales donde todas las obras parecen iguales: el cliente potencial no percibe la categoría del estudio ni encuentra un camino claro para iniciar una reunión.',
      solution:
        'Una presencia institucional con ritmo editorial que pone la fotografía arquitectónica en primer plano, ordena el catálogo de obras por tipología y guía al visitante hacia un contacto directo y calificado.',
      decisions: [
        {
          title: 'Autoridad desde el primer segundo',
          description:
            'Apertura limpia con propuesta de valor breve y obra destacada a gran escala para posicionar al estudio sin distracciones.',
        },
        {
          title: 'Índice de obras escalable',
          description:
            'Listado editorial numerado que permite sumar nuevos proyectos sin romper la grilla ni exigir rediseños futuros.',
        },
        {
          title: 'Cierre orientado a reunión',
          description:
            'Llamado a la acción sobrio al final del recorrido, justo cuando el visitante ya validó la calidad del trabajo.',
        },
      ],
      visualSystem: {
        typography: [
          { name: 'Instrument Serif', role: 'Titulares editoriales y nombres de obra', family: 'serif' },
          { name: 'Geist Sans & Mono', role: 'Lectura fluida, fichas técnicas y navegación', family: 'sans' },
        ],
        palette: [
          { name: 'Papel hueso', hex: '#EEEBE3' },
          { name: 'Piedra suave', hex: '#E2DED3' },
          { name: 'Verde salvia', hex: '#556354' },
          { name: 'Carbón', hex: '#22251F' },
        ],
      },
      deliverables: [
        'Diseño visual a medida alineado a la identidad del estudio',
        'Desarrollo responsive rápido para desktop, tablet y celular',
        'Catálogo de proyectos u obras preparado para escalar',
        'SEO técnico base y metadatos listos para compartir',
        'Canal de contacto directo integrado a WhatsApp o correo',
      ],
    },
  },
  {
    id: 'saldo',
    name: 'Saldo',
    url: 'saldo.demo',
    kind: 'Producto digital · Concepto',
    summary: 'Panel de finanzas personales que prioriza claridad: un vistazo y sabés cómo estás.',
    tags: ['Dashboard', 'Finanzas', 'Datos de ejemplo'],
    status: 'concepto',
    detail:
      'Un panel pensado para leerse en segundos: saldo, ingresos y gastos arriba, el detalle debajo. Todos los números son datos de ejemplo.',
    highlights: [
      'Lo importante primero, el detalle a un paso',
      'Gráficos simples, sin decoración',
      'Estados claros para ingresos, gastos y excesos',
    ],
    interest: 'Sitio Web de Marca',
    caseStudy: {
      sector: 'Fintech & Software de Gestión',
      headline: 'Transformar métricas complejas en una interfaz que cualquier usuario entiende en tres segundos.',
      challenge:
        'Las herramientas financieras y paneles internos suelen abrumar con tablas densas y gráficos decorativos: el usuario tarda en detectar desvíos, comete errores operativos o abandona la plataforma.',
      solution:
        'Un dashboard de alto contraste con jerarquía progresiva: indicadores críticos arriba, evolución mensual limpia en el centro y movimientos accionables con estados semánticos claros.',
      decisions: [
        {
          title: 'Lectura ejecutiva inmediata',
          description:
            'Los tres números que definen la salud del mes ocupan el nivel superior con tipografía tabular alineada.',
        },
        {
          title: 'Señales visuales sin ruido',
          description:
            'Un único acento esmeralda marca liquidez y cumplimiento, reservando alertas solo para desvíos reales.',
        },
        {
          title: ' Densidad cómoda en mobile',
          description:
            'Reorganización inteligente de tarjetas y movimientos para consultar métricas clave desde el teléfono sin hacer zoom.',
        },
      ],
      visualSystem: {
        typography: [
          { name: 'Geist Sans', role: 'Jerarquía de interfaz y lectura rápida', family: 'sans' },
          { name: 'Geist Mono', role: 'Importes tabulares, variaciones y fechas', family: 'mono' },
        ],
        palette: [
          { name: 'Pizarra nocturna', hex: '#0B1411' },
          { name: 'Superficie', hex: '#111D19' },
          { name: 'Esmeralda', hex: '#7FE3B1' },
          { name: 'Bruma clara', hex: '#E7F0EA' },
        ],
      },
      deliverables: [
        'Diseño de interfaz (UI/UX) para paneles o aplicaciones web',
        'Componentes modulares de métricas, tablas y estados vacíos',
        'Adaptación completa a pantallas móviles y escritorio',
        'Integración con APIs, bases de datos o flujos existentes',
        'Arquitectura frontend moderna en Next.js + TypeScript',
      ],
    },
  },
  {
    id: 'norte',
    name: 'Norte',
    url: 'norte.demo',
    kind: 'Tienda online · Concepto',
    summary: 'Tienda de cerámica con foco en el objeto: fotografía amplia y compra sin fricción.',
    tags: ['E-commerce', 'Cerámica', 'Catálogo'],
    status: 'concepto',
    detail:
      'Una tienda donde la pieza es la protagonista. Fotos amplias, pocos pasos hasta el carrito y un tono cálido que acompaña al producto.',
    highlights: [
      'Producto y precio visibles desde el inicio',
      'Catálogo liviano y fácil de recorrer',
      'Compra en pocos pasos',
    ],
    interest: 'Sitio Web de Marca',
    caseStudy: {
      sector: 'E-commerce & Marcas de Diseño',
      headline: 'Elevar el valor percibido del producto físico y acortar el camino hasta la compra.',
      challenge:
        'Las plantillas genéricas de e-commerce llenan la pantalla de banners, popups y pasos innecesarios que diluyen la identidad de marca y enfrían la intención de compra, sobre todo en celular.',
      solution:
        'Una vitrina digital cálida donde el producto, su textura y su precio aparecen desde el primer pliegue, con fichas claras y acción de compra directa sin distracciones.',
      decisions: [
        {
          title: 'El producto vende en portada',
          description:
            'Fotografía táctil a gran formato junto a disponibilidad y precio real para reducir clics hasta el catálogo.',
        },
        {
          title: 'Grilla comercial respirada',
          description:
            'Tarjetas de colección con nombre, materialidad y valor visibles de un vistazo para comparar sin abrir diez pestañas.',
        },
        {
          title: 'Pensada para pulgar móvil',
          description:
            'Navegación simplificada y botones de compra cómodos para captar tráfico directo desde anuncios e Instagram.',
        },
      ],
      visualSystem: {
        typography: [
          { name: 'Geist Sans', role: 'Titulares de marca, catálogo y precios claros', family: 'sans' },
          { name: 'Geist Mono', role: 'Series, stock y detalles de colección', family: 'mono' },
        ],
        palette: [
          { name: 'Arena cálida', hex: '#EADFCD' },
          { name: 'Lino claro', hex: '#F5EEE2' },
          { name: 'Terracota', hex: '#96472A' },
          { name: 'Tierra oscura', hex: '#2A2019' },
        ],
      },
      deliverables: [
        'Diseño de tienda o catálogo digital con identidad propia',
        'Fichas de producto optimizadas para conversión mobile',
        'Integración de carrito, medios de pago o pedidos por WhatsApp',
        'Optimización de imágenes para carga veloz en redes móviles',
        'Estructura lista para campañas y posicionamiento orgánico',
      ],
    },
  },
  {
    id: 'orbita',
    name: 'Órbita',
    url: 'orbita.demo',
    kind: 'Identidad y landing · Concepto',
    summary: 'Landing para un estudio creativo independiente, con carácter y un sistema visual propio.',
    tags: ['Landing', 'Identidad', 'Estudio creativo'],
    status: 'concepto',
    detail:
      'Una landing con personalidad para un estudio creativo: tipografía expresiva, un sistema orbital en movimiento y un mensaje directo.',
    highlights: [
      'Identidad visual propia y reconocible',
      'Movimiento sutil que acompaña al mensaje',
      'Una sola página con un llamado claro',
    ],
    interest: 'Landing de Conversión',
    caseStudy: {
      sector: 'Servicios Profesionales & Lanzamientos',
      headline: 'Diferenciarse en segundos con una página única enfocada en generar conversaciones reales.',
      challenge:
        'Cuando un servicio o lanzamiento compite con decenas de propuestas parecidas, una página genérica pasa desapercibida y no logra explicar qué hace único al equipo detrás.',
      solution:
        'Una landing page memorable con sistema visual propio, mensaje directo al grano y un único objetivo de conversión que convierte curiosidad en contacto inmediato.',
      decisions: [
        {
          title: 'Diferenciación visual instantánea',
          description:
            'Sistema gráfico en movimiento suave que captura la atención sin penalizar la velocidad de carga ni la lectura.',
        },
        {
          title: 'Argumento en una sola página',
          description:
            'Secuencia corta —propuesta, capacidades y cierre— pensada para visitantes con poco tiempo.',
        },
        {
          title: 'Un único foco de acción',
          description:
            'Sin menús laberínticos ni fugas: toda la jerarquía empuja hacia iniciar una conversación comercial.',
        },
      ],
      visualSystem: {
        typography: [
          { name: 'Instrument Serif', role: ' Contraste expresivo en palabras clave', family: 'serif' },
          { name: 'Geist Sans', role: 'Titulares modernos y bloques de servicio', family: 'sans' },
        ],
        palette: [
          { name: 'Ciruela profundo', hex: '#190E1B' },
          { name: 'Violeta humo', hex: '#25152B' },
          { name: 'Rosa orbital', hex: '#F59AC1' },
          { name: 'Marfil rosado', hex: '#F4E9EF' },
        ],
      },
      deliverables: [
        'Landing page completa de alto impacto visual y carga rápida',
        'Redacción y ordenamiento estratégico de secciones para venta',
        'Microinteracciones fluidas adaptadas a mobile y desktop',
        'Conexión directa a WhatsApp, agenda de reuniones o formulario',
        'Configuración lista para recibir tráfico de campañas o redes',
      ],
    },
  },
]

/**
 * Automation cases are illustrative solutions, not client engagements.
 * To add one, append an entry here. A 3D scene is optional: register it under the
 * same id in components/automations/scenes/index.ts, otherwise the static poster
 * built from `items` is shown.
 */
export type Automation = {
  id: string
  area: string
  name: string
  title: string
  description: string
  before: string
  after: string
  /** Short labels for the static poster (reduced data, no WebGL, neighbouring cards). */
  items: { before: string[]; after: string[] }
}

export const automations: Automation[] = [
  {
    id: 'ventas',
    area: 'Comercial',
    name: 'Atención y ventas',
    title: 'Las consultas no tienen que esperar.',
    description: 'De mensajes dispersos a respuestas y oportunidades organizadas.',
    before: 'Mensajes dispersos',
    after: 'Oportunidades organizadas',
    items: {
      before: ['Nueva consulta', 'Otro mensaje', 'Seguimiento'],
      after: ['Contacto nuevo', 'Consulta recibida', 'Seguimiento', 'Listo para revisar'],
    },
  },
  {
    id: 'turnos',
    area: 'Operaciones',
    name: 'Turnos',
    title: 'Una agenda que se organiza sola.',
    description: 'De solicitudes de turno a horarios coordinados y confirmaciones.',
    before: 'Solicitudes',
    after: 'Agenda organizada',
    items: {
      before: ['Pedido de turno', '¿Hay lugar el martes?', 'Reprogramar'],
      after: ['Lun 10:00', 'Mar 15:30', 'Jue 09:00', 'Confirmado'],
    },
  },
  {
    id: 'facturas',
    area: 'Administración',
    name: 'Facturas y datos',
    title: 'De papeles a información útil.',
    description: 'Extraé datos de facturas y prepará registros sin cargarlos uno por uno.',
    before: 'Documentos',
    after: 'Datos ordenados',
    items: {
      before: ['Factura A', 'Factura B', 'Ticket'],
      after: ['Proveedor', 'Fecha', 'Total', 'Registro listo'],
    },
  },
  {
    id: 'tickets',
    area: 'Soporte',
    name: 'Tickets',
    title: 'Que ninguna consulta se pierda.',
    description: 'Clasificá solicitudes y priorizá las que necesitan atención.',
    before: 'Bandeja de entrada',
    after: 'Tickets priorizados',
    items: {
      before: ['No puedo entrar', 'Consulta de envío', 'Cambio de dato'],
      after: ['Urgente', 'Normal', 'Baja', 'Asignado'],
    },
  },
  {
    id: 'stock',
    area: 'Inventario',
    name: 'Pedidos y stock',
    title: 'Pedidos y stock, en sincronía.',
    description: 'Conectá las ventas con el inventario y detectá faltantes.',
    before: 'Pedidos',
    after: 'Stock actualizado',
    items: {
      before: ['Pedido #1042', 'Pedido #1043', 'Pedido #1044'],
      after: ['Stock descontado', 'Inventario al día', 'Reponer pronto'],
    },
  },
  {
    id: 'contenido',
    area: 'Marketing',
    name: 'Contenido',
    title: 'De una idea al primer borrador.',
    description: 'Organizá briefs y prepará contenido para revisión humana.',
    before: 'Ideas dispersas',
    after: 'Borrador organizado',
    items: {
      before: ['Idea', 'Público', 'Tono'],
      after: ['Título', 'Estructura', 'Borrador', 'Para revisión'],
    },
  },
]

export const processSteps = [
  {
    stage: 'Descubrir',
    title: 'Entender.',
    text: 'Conversamos sobre tu negocio, el problema y lo que querés conseguir.',
  },
  {
    stage: 'Definir',
    title: 'Diseñar.',
    text: 'Definimos la propuesta, el alcance y el presupuesto antes de empezar.',
  },
  {
    stage: 'Construir',
    title: 'Desarrollar.',
    text: 'Construyo la solución y comparto avances para que puedas dar feedback.',
  },
  {
    stage: 'Entregar',
    title: 'Optimizar.',
    text: 'Probamos, ajustamos y acordamos la entrega y el soporte que necesites.',
  },
]

export type Plan = {
  id: 'landing' | 'web-marca' | 'automatizacion'
  category: 'web' | 'automation'
  name: string
  text: string
  /** Reference price range in ARS, kept on a single line in desktop cards. */
  priceRange: string
  currency: 'ARS'
  features: string[]
  featured?: boolean
}

/** Reference service tiers in ARS. Edit here; Pricing, Contact and Project modals follow. */
export const pricing: Plan[] = [
  {
    id: 'landing',
    category: 'web',
    name: 'Landing de Conversión',
    text: 'Para negocios y profesionales que necesitan captar consultas rápido (pauta, lanzamientos o servicios).',
    priceRange: '$250k – $400k',
    currency: 'ARS',
    features: [
      'Página única a medida orientada a conversión',
      'Integración directa con WhatsApp y formulario',
      'Velocidad, diseño responsive y SEO base',
      'Entrega ágil en 7 a 10 días',
    ],
  },
  {
    id: 'web-marca',
    category: 'web',
    name: 'Sitio Web de Marca',
    text: 'Para empresas y estudios que buscan presencia sólida y diferenciarse de su competencia.',
    priceRange: '$500k – $700k',
    currency: 'ARS',
    features: [
      'Múltiples secciones con diseño a medida de nivel estudio',
      'Arquitectura de contenido, performance y SEO técnico',
      'Formulario inteligente conectado a mail, Sheets o CRM',
      'Optimización completa para mobile y desktop',
    ],
    featured: true,
  },
  {
    id: 'automatizacion',
    category: 'automation',
    name: 'Automatización con IA',
    text: 'Para equipos que pierden horas en tareas repetitivas o respondiendo siempre las mismas consultas.',
    priceRange: '$250k – $400k',
    currency: 'ARS',
    features: [
      'Implementación de un flujo clave a medida (WhatsApp, leads, agenda o backoffice)',
      'Conexión con tus herramientas actuales (CRM, Sheets, mail, calendario)',
      'Integración de IA para clasificar, responder o procesar datos',
      'Pruebas, puesta en marcha y documentación de uso',
    ],
  },
]

export const faqs = [
  {
    q: '¿Necesito tener una idea completamente definida?',
    a: 'No. Podemos partir de un objetivo o de un problema concreto y definir juntos qué solución tiene sentido.',
  },
  {
    q: '¿Cuánto tiempo lleva un proyecto?',
    a: 'Depende del alcance, las integraciones y las revisiones. Antes de empezar acordamos un cronograma y los entregables.',
  },
  {
    q: '¿Puedo automatizar herramientas que ya uso?',
    a: 'Sí, siempre que las herramientas permitan integrarse de forma adecuada. Primero revisamos su compatibilidad y las necesidades de tu negocio.',
  },
  {
    q: '¿Qué incluyen los precios?',
    a: 'Los importes son puntos de partida para presupuestar la implementación. El alcance, el hosting, los dominios, el consumo de IA y las licencias se detallan por separado cuando corresponda.',
  },
  {
    q: '¿Qué pasa después de la entrega?',
    a: 'Podemos acordar documentación, soporte y mantenimiento según el proyecto. Los servicios recurrentes se presupuestan por separado.',
  },
  {
    q: '¿Cómo se manejan los datos de mi negocio?',
    a: 'Antes de empezar, acordamos qué información necesita la solución y cómo protegerla, limitando el acceso a lo indispensable.',
  },
]

export const interestOptions = [
  ...pricing.map((p) => p.name),
  'Sistema a medida (Web + IA)',
  ...automations.map((a) => `Automatización: ${a.name}`),
  'Otra consulta',
]
