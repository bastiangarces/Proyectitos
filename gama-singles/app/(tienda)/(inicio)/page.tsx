import { loadCatalog } from '@/lib/catalog'
import { parseOrden } from '@/lib/search'
import { Catalog } from '@/components/store/Catalog'
import { CatalogEmpty, CatalogError } from '@/components/store/CatalogStates'
import { HowToBuy, Shipping } from '@/components/store/Sections'

export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<{ q?: string | string[]; orden?: string | string[] }> }

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''

export default async function Home({ searchParams }: Props) {
  const sp = await searchParams
  const result = await loadCatalog()

  return (
    <>
      <section className="intro wrap" aria-labelledby="intro-titulo">
        <h1 id="intro-titulo" className="intro-title">
          Cartas sueltas, en mano.
        </h1>
        <p className="intro-text">
          Singles Pokémon TCG en inglés y español, en estado NM. Desde Santiago, con envíos a todo Chile.
        </p>
      </section>

      {!result.ok ? (
        <CatalogError />
      ) : result.cards.length === 0 ? (
        <CatalogEmpty />
      ) : (
        <Catalog cards={result.cards} initialQ={one(sp.q).slice(0, 80)} initialOrden={parseOrden(one(sp.orden))} />
      )}

      <HowToBuy />
      <Shipping />
    </>
  )
}
