import Link from 'next/link'

/** Wordmark real de la marca (recorte del logo; provisorio hasta tener el archivo original). */
export function Logo({ priority = false }: { priority?: boolean }) {
  return (
    <Link href="/" className="logo" aria-label="Gama Singles, inicio">
      <img
        src="/brand/gama-wordmark.webp"
        alt=""
        width={569}
        height={269}
        fetchPriority={priority ? 'high' : undefined}
      />
    </Link>
  )
}
