import { srcSet, variantUrl } from '@/lib/cards/variants'

type Props = {
  url: string
  alt: string
  sizes: string
  priority?: boolean
  large?: boolean
}

/** Foto 4:5 con srcset de las variantes WebP. El contenedor reserva el alto (sin saltos). */
export function CardPhoto({ url, alt, sizes, priority, large }: Props) {
  return (
    <img
      className="card-photo"
      src={variantUrl(url, large ? 1600 : 960)}
      srcSet={srcSet(url)}
      sizes={sizes}
      alt={alt}
      width={1600}
      height={2000}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding={priority ? 'sync' : 'async'}
    />
  )
}
