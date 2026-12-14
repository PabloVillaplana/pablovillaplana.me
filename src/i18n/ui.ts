export const languages = { es: 'Español', en: 'English' } as const;
export type Lang = keyof typeof languages;

export const ui = {
  es: {
    'meta.title': 'Pablo Villaplana — Construyendo en público',
    'meta.description':
      'Productos, experimentos y métricas reales de Pablo Villaplana. SaaS y apps iOS construidos en público, de $0 a $10k al mes.',
    'nav.projects': 'Proyectos',
    'nav.about': 'Sobre mí',
    'hero.followers': 'seguidores',
    'hero.title': 'Construyo productos en público y comparto lo que aprendo',
    'hero.subtitle':
      'Desarrollador de software. Hago SaaS y apps iOS, y publico acá el avance y los números reales de cada uno: de $0 a $10k al mes, a la vista de todos.',
    'hero.cta': 'Sígueme en X',
    'goal.label': 'Meta de ingresos recurrentes',
    'goal.of': 'de',
    'goal.perMonth': '/mes',
    'building.kicker': 'EN CONSTRUCCIÓN',
    'building.title': 'Construyendo ahora',
    'building.live': 'En vivo',
    'building.colProject': 'Proyecto',
    'building.colTime': 'Tiempo construyendo',
    'building.colProgress': 'Avance',
    'building.status': 'Construyendo',
    'building.counting': 'Contando en vivo',
    'building.since': 'Desde el',
    'building.inProgress': 'en progreso',
    'shipped.kicker': 'MÉTRICAS REALES',
    'shipped.title': 'Lanzados',
    'shipped.label': 'En producción',
    'shipped.colApp': 'Producto',
    'shipped.colPlatform': 'Plataforma',
    'shipped.colSince': 'En construcción desde',
    'shipped.pending': 'Métricas por publicar',
    'metric.clients': 'clientes',
    'metric.cards': 'tarjetas emitidas',
    'metric.appointments': 'citas agendadas',
    'metric.subscriptions': 'suscripciones activas',
    'metric.mrr': 'MRR',
    'about.kicker': 'SOBRE MÍ',
    'about.title': 'Construyo en público, con los números a la vista.',
    'about.p1':
      'Soy Pablo Villaplana, desarrollador de software. Construyo productos propios: SaaS para negocios pequeños y apps para iOS.',
    'about.p2':
      'Publico las métricas reales de cada producto, sean grandes, pequeñas o todavía cero. Prefiero mostrar el camino completo, con lo que funciona y lo que no, antes que solo los resultados.',
    'about.statBuilding': 'en construcción',
    'about.statShipped': 'lanzados',
    'about.statMrr': 'MRR total',
    'soon.kicker': 'PRÓXIMAMENTE',
    'soon.title': 'Algo nuevo se está cocinando.',
    'soon.body':
      'Hay más ideas, experimentos y productos pequeños en camino. El próximo aparece acá primero.',
    'soon.status': 'Atento al próximo lanzamiento',
    'footer.updated': 'Datos actualizados el',
  },
  en: {
    'meta.title': 'Pablo Villaplana — Building in public',
    'meta.description':
      'Products, experiments and real metrics from Pablo Villaplana. SaaS and iOS apps built in public, from $0 to $10k a month.',
    'nav.projects': 'Projects',
    'nav.about': 'About',
    'hero.followers': 'followers',
    'hero.title': 'I build products in public and share what I learn',
    'hero.subtitle':
      'Software developer. I make SaaS and iOS apps, and publish the progress and real numbers of each one here: from $0 to $10k a month, in the open.',
    'hero.cta': 'Follow me on X',
    'goal.label': 'Recurring revenue goal',
    'goal.of': 'of',
    'goal.perMonth': '/mo',
    'building.kicker': 'IN PROGRESS',
    'building.title': 'Currently building',
    'building.live': 'Live',
    'building.colProject': 'Project',
    'building.colTime': 'Building time',
    'building.colProgress': 'Progress',
    'building.status': 'Building',
    'building.counting': 'Counting live',
    'building.since': 'Since',
    'building.inProgress': 'in progress',
    'shipped.kicker': 'REAL METRICS',
    'shipped.title': 'Shipped',
    'shipped.label': 'In production',
    'shipped.colApp': 'Product',
    'shipped.colPlatform': 'Platform',
    'shipped.colSince': 'Building since',
    'shipped.pending': 'Metrics coming soon',
    'metric.clients': 'clients',
    'metric.cards': 'cards issued',
    'metric.appointments': 'appointments booked',
    'metric.subscriptions': 'active subscriptions',
    'metric.mrr': 'MRR',
    'about.kicker': 'ABOUT ME',
    'about.title': 'I build in public, with the numbers on the table.',
    'about.p1':
      "I'm Pablo Villaplana, a software developer. I build my own products: SaaS for small businesses and iOS apps.",
    'about.p2':
      "I publish each product's real metrics, whether they are big, small or still zero. I would rather show the whole path, with what works and what doesn't, than only the results.",
    'about.statBuilding': 'in progress',
    'about.statShipped': 'shipped',
    'about.statMrr': 'total MRR',
    'soon.kicker': 'COMING NEXT',
    'soon.title': 'Something new is cooking.',
    'soon.body':
      'More ideas, experiments and small products are on the way. The next one shows up here first.',
    'soon.status': 'Stay tuned for the next launch',
    'footer.updated': 'Data updated on',
  },
} as const;

export type UiKey = keyof (typeof ui)['es'];

export function useTranslations(lang: Lang) {
  return (key: UiKey): string => ui[lang][key];
}
