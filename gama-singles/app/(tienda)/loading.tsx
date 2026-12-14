/** Skeleton con la forma real de la tarjeta: foto 4:5, título, línea, precio y botón. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="visually-hidden">Cargando cartas…</span>
      <section className="intro wrap" aria-hidden="true">
        <div className="sk sk-title" />
        <div className="sk sk-line" style={{ width: '70%' }} />
      </section>
      <div className="wrap" aria-hidden="true">
        <div className="grid">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="tile">
              <div className="sk sk-photo" />
              <div className="tile-body">
                <div className="sk sk-line" style={{ width: '85%' }} />
                <div className="sk sk-line" style={{ width: '55%' }} />
                <div className="sk sk-price" />
                <div className="sk sk-btn" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
