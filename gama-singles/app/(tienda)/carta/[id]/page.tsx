import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { loadCard } from '@/lib/catalog'
import { formatCLP } from '@/lib/format'
import { buildCardLink } from '@/lib/whatsapp'
import { variantUrl } from '@/lib/cards/variants'
import { absoluteUrl } from '@/lib/env'
import { CardPhoto } from '@/components/store/CardPhoto'
import { Foil } from '@/components/store/Foil'
import { HowToBuy } from '@/components/store/Sections'
import { WhatsAppIcon } from '@/components/store/WhatsAppIcon'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ id: string }> }

const getCard = cache((id: string) => loadCard(id))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const card = await getCard((await params).id)
  if (!card) return { title: 'Carta no encontrada' }
  const description = `${formatCLP(card.price_clp)}. ${card.description.replace(/\s+/g, ' ').slice(0, 140)}`.trim()
  return {
    title: card.title,
    description,
    alternates: { canonical: `/carta/${card.id}` },
    openGraph: {
      title: `${card.title} · ${formatCLP(card.price_clp)}`,
      description,
      images: [{ url: absoluteUrl(variantUrl(card.image_url, 960)), width: 960, height: 1200, alt: card.title }],
    },
  }
}

export default async function CardPage({ params }: Props) {
  const card = await getCard((await params).id)
  if (!card) notFound()

  const lines = card.description.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: card.title,
    description: card.description || undefined,
    image: absoluteUrl(card.image_url),
    offers: {
      '@type': 'Offer',
      price: card.price_clp,
      priceCurrency: 'CLP',
      availability: 'https://schema.org/InStock',
    },
  }

  return (
    <>
      <article className="detail wrap" aria-labelledby="detalle-titulo">
        <nav className="detail-back" aria-label="Volver">
          <Link href="/">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Volver al catálogo
          </Link>
        </nav>
        <div className="detail-photo">
          <Foil>
            <CardPhoto url={card.image_url} alt={card.title} priority large sizes="(min-width: 960px) 50vw, 100vw" />
          </Foil>
        </div>
        <div className="detail-info">
          <h1 id="detalle-titulo" className="detail-title">
            {card.title}
          </h1>
          <p className="detail-price tnum" style={{ '--chars': formatCLP(card.price_clp).length } as React.CSSProperties}>
            <span className="visually-hidden">Precio: </span>
            {formatCLP(card.price_clp)}
          </p>
          {lines.length > 0 && (
            <div className="detail-desc">
              {lines.map((l, i) => (
                <p key={i}>{l}</p>
              ))}
            </div>
          )}
          <a className="btn btn-foil detail-cta" href={buildCardLink(card.title, card.price_clp)} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon size={24} />
            Consultar por WhatsApp
          </a>
          <p className="detail-note">Se abre WhatsApp con el nombre de la carta y el precio ya escritos.</p>
        </div>
      </article>
      <HowToBuy compact />
      <script
        type="application/ld+json"
        // JSON.stringify + escape de "<" evita cerrar el script con contenido del título.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
    </>
  )
}
