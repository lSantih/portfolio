export const nav = [
  { href: '#inicio', label: 'Inicio' },
  { href: '#proyectos', label: 'Proyectos' },
  { href: '#automatizaciones', label: 'Automatizaciones' },
  { href: '#sobre-mi', label: 'Sobre mí' },
  { href: '#precios', label: 'Precios' },
] as const

/**
 * Contact channels are read from the environment so nothing is invented.
 * Leave both empty and the form falls back to copying the message.
 */
export const contact = {
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? '',
  whatsapp: (process.env.NEXT_PUBLIC_CONTACT_WHATSAPP ?? '').replace(/[^\d]/g, ''),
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
  /** Screenshot under /public, used when the project has no coded preview. */
  image?: string
}

/**
 * To add a real project, append an entry with status 'publicado', its `href` and an
 * `image` screenshot. A coded preview is optional: register one under the same id in
 * components/projects/previews.tsx.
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
    interest: 'Web profesional',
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
    interest: 'Web a medida',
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
    interest: 'Web a medida',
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
    interest: 'Landing page',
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

export type Plan = { name: string; text: string; from: number; features: string[] }
export type PricingGroup = {
  id: 'webs' | 'automatizaciones'
  tab: string
  eyebrow: string
  title: string
  billing: string
  plans: Plan[]
}

/** Provisional starting prices in USD. Edit here; the UI and contact form follow. */
export const pricing: PricingGroup[] = [
  {
    id: 'webs',
    tab: 'Webs',
    eyebrow: 'Desarrollo digital',
    title: 'Diseño y desarrollo web',
    billing: 'Pago único · USD',
    plans: [
      {
        name: 'Landing page',
        text: 'Una primera presencia digital que comunique y genere consultas.',
        from: 150,
        features: ['Una página responsive', 'Diseño personalizado', 'Formulario de contacto'],
      },
      {
        name: 'Web profesional',
        text: 'Una web completa para presentar tu negocio y sus servicios.',
        from: 350,
        features: ['Hasta 5 páginas', 'Diseño responsive y SEO básico', 'Formularios e integraciones simples'],
      },
      {
        name: 'Web a medida',
        text: 'Un producto digital con funciones específicas para tu negocio.',
        from: 650,
        features: ['Diseño y desarrollo a medida', 'Integraciones y funcionalidades', 'Alcance definido en conjunto'],
      },
    ],
  },
  {
    id: 'automatizaciones',
    tab: 'Automatizaciones',
    eyebrow: 'Sistemas inteligentes',
    title: 'Automatizaciones e IA',
    billing: 'Implementación · USD',
    plans: [
      {
        name: 'Flujo puntual',
        text: 'Automatizá una tarea repetitiva de principio a fin.',
        from: 100,
        features: ['Un flujo de trabajo', 'Hasta 2 herramientas', 'Prueba y documentación básica'],
      },
      {
        name: 'Sistema integrado',
        text: 'Conectá tus herramientas y automatizá un proceso completo.',
        from: 250,
        features: ['Varios pasos y condiciones', 'Integración con herramientas existentes', 'Validación y manejo de errores'],
      },
      {
        name: 'Solución avanzada',
        text: 'Un sistema personalizado con IA y múltiples procesos.',
        from: 500,
        features: ['Flujos e IA según necesidad', 'Integraciones personalizadas', 'Pruebas y entrega documentada'],
      },
    ],
  },
]

export const maintenance = { web: 25, automation: 40 }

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
  ...pricing.flatMap((g) => g.plans.map((p) => p.name)),
  ...automations.map((a) => `Automatización: ${a.name}`),
  'Otra consulta',
]
