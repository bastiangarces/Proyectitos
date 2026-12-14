import { GLOBAL_WHATSAPP_URL, WHATSAPP_DISPLAY } from '@/lib/whatsapp'
import { Logo } from './Logo'
import { FACEBOOK_URL, INSTAGRAM_URL } from './links'
import { WhatsAppIcon } from './WhatsAppIcon'

/* Íconos de línea con el degradado de la marca, como las destacadas de Instagram. */
function FoilDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <defs>
        <linearGradient id="foil-stroke" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8F52E8" />
          <stop offset="0.55" stopColor="#F062AE" />
          <stop offset="1" stopColor="#FD8054" />
        </linearGradient>
      </defs>
    </svg>
  )
}

const stroke = { fill: 'none', stroke: 'url(#foil-stroke)', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

const icons = {
  chat: (
    <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
      <path {...stroke} d="M4 5.5h16v10H9.5L5.5 19v-3.5H4z" />
      <path {...stroke} d="M8 9.5h8M8 12.5h5" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
      <circle {...stroke} cx="12" cy="12" r="8" />
      <path {...stroke} d="m8.5 12.2 2.4 2.4 4.6-5" />
    </svg>
  ),
  truck: (
    <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
      <path {...stroke} d="M3 6.5h11v9H3zM14 9.5h3.8l3.2 3.2v2.8H14" />
      <circle {...stroke} cx="7" cy="17.5" r="1.8" />
      <circle {...stroke} cx="17" cy="17.5" r="1.8" />
    </svg>
  ),
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap site-header-inner">
        <Logo priority />
        <nav aria-label="Secciones" className="site-nav">
          <a href="/#como-comprar">Cómo comprar</a>
          <a href="/#envios">Envíos</a>
        </nav>
      </div>
    </header>
  )
}

const STEPS = [
  {
    n: '1/3',
    icon: icons.chat,
    title: 'Me escribes por WhatsApp',
    text: 'Toca «Consultar por WhatsApp» en la carta que te gusta. El mensaje llega con el nombre y el precio, así sé de cuál me hablas.',
  },
  {
    n: '2/3',
    icon: icons.check,
    title: 'Acordamos el pago',
    text: 'Te confirmo que sigue disponible y vemos juntos cómo pagar.',
  },
  {
    n: '3/3',
    icon: icons.truck,
    title: 'Te la envío',
    text: 'Coordinamos el despacho desde Santiago a cualquier parte de Chile.',
  },
]

export function HowToBuy({ compact = false }: { compact?: boolean }) {
  const Heading = compact ? 'h2' : 'h2'
  return (
    <section id="como-comprar" className={`howto on-tinta${compact ? ' howto-compact' : ''}`} aria-labelledby="como-comprar-titulo">
      <FoilDefs />
      <div className="wrap">
        <Heading id="como-comprar-titulo" className="section-title">
          Cómo comprar
        </Heading>
        <ol className="steps">
          {STEPS.map((s) => (
            <li key={s.n} className="step">
              <span className="step-icon">{s.icon}</span>
              <span className="step-n tnum" aria-hidden="true">
                {s.n}
              </span>
              <h3 className="step-title">
                <span className="visually-hidden">Paso {s.n.replace('/', ' de ')}: </span>
                {s.title}
              </h3>
              <p className="step-text">{s.text}</p>
            </li>
          ))}
        </ol>
        {!compact && (
          <a className="btn btn-foil howto-cta" href={GLOBAL_WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon size={24} />
            Escribir por WhatsApp
          </a>
        )}
      </div>
    </section>
  )
}

/** Dato que el dueño todavía no entrega: se muestra marcado a propósito. */
function Pendiente({ children }: { children: React.ReactNode }) {
  return (
    <span className="pendiente">
      <span className="pendiente-tag">Por completar</span> {children}
    </span>
  )
}

export function Shipping() {
  return (
    <section id="envios" className="shipping" aria-labelledby="envios-titulo">
      <div className="wrap shipping-inner">
        <div>
          <h2 id="envios-titulo" className="section-title">
            Envíos a todo Chile
          </h2>
          <p className="shipping-lead">Despacho desde Santiago. Los detalles los vemos por WhatsApp al cerrar la compra.</p>
        </div>
        <dl className="shipping-facts">
          <div>
            <dt>Empresa de envío</dt>
            <dd>
              <Pendiente>courier o couriers que usas</Pendiente>
            </dd>
          </div>
          <div>
            <dt>Plazo</dt>
            <dd>
              <Pendiente>días hábiles aproximados</Pendiente>
            </dd>
          </div>
          <div>
            <dt>Costo</dt>
            <dd>
              <Pendiente>tarifa o cómo se calcula</Pendiente>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  )
}

export function SiteFooter() {
  const year = new Date().getFullYear()
  return (
    <footer className="site-footer on-tinta">
      <div className="wrap site-footer-inner">
        <div className="footer-brand">
          <img src="/brand/gama-avatar.png" alt="" width={72} height={72} />
          <div>
            <p className="footer-name">Gama | Pokémon TCG Singles Chile</p>
            <p className="footer-meta">Santiago de Chile</p>
          </div>
        </div>
        <ul className="footer-links">
          <li>
            <a href={GLOBAL_WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
              WhatsApp {WHATSAPP_DISPLAY}
            </a>
          </li>
          <li>
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
              Instagram @gamasingles
            </a>
          </li>
          <li>
            <a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer">
              Facebook gamasingles
            </a>
          </li>
        </ul>
        <p className="footer-legal">
          © {year} Gama Singles. Tienda independiente, sin relación con The Pokémon Company ni Nintendo.
        </p>
      </div>
    </footer>
  )
}
