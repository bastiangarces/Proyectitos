import Link from 'next/link'
import { asset } from '@/lib/base-path'
import { GLOBAL_WHATSAPP_URL, WHATSAPP_DISPLAY } from '@/lib/whatsapp'
import { Logo } from './Logo'
import { FACEBOOK_URL, INSTAGRAM_URL } from './links'
import { WhatsAppIcon } from './WhatsAppIcon'

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap site-header-inner">
        <Logo priority />
        <nav aria-label="Secciones" className="site-nav">
          <Link href="/#como-comprar">Cómo comprar</Link>
          <Link href="/#envios">Envíos</Link>
        </nav>
      </div>
    </header>
  )
}

const STEPS = [
  {
    n: '1/3',
    title: 'Me escribes por WhatsApp',
    text: 'Toca «Consultar por WhatsApp» en la carta que te gusta. El mensaje llega con el nombre y el precio, así sé de cuál me hablas.',
  },
  {
    n: '2/3',
    title: 'Acordamos el pago',
    text: 'Te confirmo que sigue disponible y vemos juntos cómo pagar.',
  },
  {
    n: '3/3',
    title: 'Te la envío',
    text: 'Coordinamos el despacho desde Santiago a cualquier parte de Chile.',
  },
]

export function HowToBuy({ compact = false }: { compact?: boolean }) {
  return (
    <section id="como-comprar" className={`howto on-tinta${compact ? ' howto-compact' : ''}`} aria-labelledby="como-comprar-titulo">
      <div className="wrap">
        <h2 id="como-comprar-titulo" className="section-title">
          Cómo comprar
        </h2>
        <ol className="steps">
          {STEPS.map((s) => (
            <li key={s.n} className="step">
              <span className="step-n tnum" aria-hidden="true">
                {s.n.split('/')[0]}
                <span className="step-of">/{s.n.split('/')[1]}</span>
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
          <img src={asset('/brand/gama-avatar.png')} alt="" width={72} height={72} />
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
