import Link from 'next/link'

export default function CardNotFound() {
  return (
    <div className="wrap">
      <div className="state">
        <h1 className="state-title">Esta carta ya no está publicada.</h1>
        <p className="state-text">Puede que se haya vendido. Revisa las que siguen disponibles.</p>
        <div className="state-actions">
          <Link className="btn btn-tinta" href="/">
            Ver el catálogo
          </Link>
        </div>
      </div>
    </div>
  )
}
