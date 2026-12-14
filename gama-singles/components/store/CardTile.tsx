import Link from 'next/link'
import type { Card } from '@/lib/cards/types'
import { formatCLP } from '@/lib/format'
import { buildCardLink } from '@/lib/whatsapp'
import { CardPhoto } from './CardPhoto'
import { Foil } from './Foil'
import { WhatsAppIcon } from './WhatsAppIcon'

export function firstLine(text: string): string {
  return text.split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? ''
}

type Props = { card: Card; featured?: boolean; priority?: boolean }

export function CardTile({ card, featured, priority }: Props) {
  const href = `/carta/${card.id}`
  const sub = firstLine(card.description)
  return (
    <article className={`tile${featured ? ' tile-featured' : ''}`} aria-labelledby={`t-${card.id}`}>
      <Link href={href} className="tile-photo" tabIndex={-1} aria-hidden="true">
        <Foil>
          <CardPhoto
            url={card.image_url}
            alt=""
            priority={priority}
            large={featured}
            sizes={
              featured
                ? '(min-width: 1024px) 50vw, (min-width: 640px) 50vw, 100vw'
                : '(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'
            }
          />
        </Foil>
      </Link>
      <div className="tile-body">
        <h3 id={`t-${card.id}`} className="tile-title">
          <Link href={href}>{card.title}</Link>
        </h3>
        {sub && <p className="tile-sub">{sub}</p>}
        <p className="tile-price tnum" style={{ '--chars': formatCLP(card.price_clp).length } as React.CSSProperties}>
          <span className="visually-hidden">Precio: </span>
          {formatCLP(card.price_clp)}
        </p>
        <a
          className={`btn ${featured ? 'btn-foil' : 'btn-tinta'} tile-wa`}
          href={buildCardLink(card.title, card.price_clp)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <WhatsAppIcon size={20} />
          Consultar por WhatsApp
          <span className="visually-hidden"> sobre {card.title}</span>
        </a>
      </div>
    </article>
  )
}
