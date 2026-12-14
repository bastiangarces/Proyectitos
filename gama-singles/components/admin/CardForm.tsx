'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import type { Card } from '@/lib/cards/types'
import { formatCLP, formatPriceInput, parsePrice } from '@/lib/format'
import { cardMessage } from '@/lib/whatsapp'
import { variantUrl } from '@/lib/cards/variants'
import { DESCRIPTION_MAX, TITLE_MAX, type CardErrors } from '@/lib/cards/validate'

const MAX_BYTES = 8 * 1024 * 1024
const MAX_SIDE = 2000
const ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif'

/**
 * Reduce la foto en el navegador antes de subirla (Vercel corta en 4,5 MB).
 * Si el navegador no puede decodificarla (HEIC fuera de Safari), se envía tal
 * cual y la convierte el servidor.
 */
async function prepareImage(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height))
    const w = Math.round(bmp.width * scale)
    const h = Math.round(bmp.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, w, h)
    bmp.close()
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.86))
    if (blob) return blob
  } catch {
    // sigue abajo
  }
  return file
}

type Props = { card?: Card }
type Success = { id: string; title: string; mode: 'create' | 'edit' }

/** El botón Publicar queda fijo abajo en el teléfono: el campo enfocado se desplaza para no quedar debajo (usa el scroll-padding de admin.css). */
function keepFieldVisible(e: React.FocusEvent<HTMLFormElement>) {
  const el = e.target
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) el.scrollIntoView({ block: 'nearest' })
}

export function CardForm({ card }: Props) {
  const router = useRouter()
  const editing = Boolean(card)
  const ids = { image: useId(), title: useId(), desc: useId(), price: useId() }

  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(card ? variantUrl(card.image_url, 960) : null)
  const [previewFailed, setPreviewFailed] = useState(false)
  const [title, setTitle] = useState(card?.title ?? '')
  const [description, setDescription] = useState(card?.description ?? '')
  const [price, setPrice] = useState(card ? formatPriceInput(String(card.price_clp)) : '')
  const [errors, setErrors] = useState<CardErrors>({})
  const [formError, setFormError] = useState('')
  const [pending, setPending] = useState(false)
  const [success, setSuccess] = useState<Success | null>(null)

  const fileRef = useRef<HTMLInputElement>(null)
  const successRef = useRef<HTMLDivElement>(null)
  const fieldRefs = {
    image: useRef<HTMLButtonElement>(null),
    title: useRef<HTMLInputElement>(null),
    description: useRef<HTMLTextAreaElement>(null),
    price: useRef<HTMLInputElement>(null),
  }

  // Libera la URL temporal de la vista previa.
  useEffect(() => {
    return () => {
      if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview)
    }
  }, [preview])

  useEffect(() => {
    if (success) successRef.current?.focus()
  }, [success])

  const priceNumber = parsePrice(price)

  function pickFile(f: File | undefined) {
    if (!f) return
    setSuccess(null)
    if (f.size > MAX_BYTES) {
      setErrors((e) => ({ ...e, image: 'La foto pesa más de 8 MB. Elige otra o sácala con menos resolución.' }))
      return
    }
    setErrors((e) => ({ ...e, image: undefined }))
    setFile(f)
    setPreviewFailed(false)
    setPreview(URL.createObjectURL(f))
  }

  function validate(): CardErrors {
    const e: CardErrors = {}
    if (!editing && !file) e.image = 'Sube una foto de la carta.'
    if (!title.trim()) e.title = 'Escribe el título de la carta.'
    else if (title.trim().length > TITLE_MAX) e.title = `El título puede tener hasta ${TITLE_MAX} caracteres.`
    if (description.trim().length > DESCRIPTION_MAX)
      e.description = `La descripción puede tener hasta ${DESCRIPTION_MAX} caracteres.`
    if (priceNumber === null) e.price = 'Escribe un precio válido en pesos, solo números.'
    return e
  }

  function focusFirst(e: CardErrors) {
    const order = ['image', 'title', 'description', 'price'] as const
    const first = order.find((k) => e[k])
    if (first) fieldRefs[first].current?.focus()
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault()
    if (pending) return
    setFormError('')
    const e = validate()
    setErrors(e)
    if (Object.values(e).some(Boolean)) {
      focusFirst(e)
      return
    }
    setPending(true)
    try {
      const fd = new FormData()
      fd.set('title', title.trim())
      fd.set('description', description.trim())
      fd.set('price', String(priceNumber))
      if (file) {
        const blob = await prepareImage(file)
        fd.set('image', blob, blob === file ? file.name : 'foto.jpg')
      }
      const res = await fetch(editing ? `/api/admin/cards/${card!.id}` : '/api/admin/cards', {
        method: editing ? 'PUT' : 'POST',
        body: fd,
      })
      if (res.status === 401) {
        setFormError('Tu sesión expiró. Vuelve a entrar; lo que escribiste no se guardó.')
        return
      }
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (body.errors) {
          setErrors(body.errors)
          focusFirst(body.errors)
        }
        setFormError(
          res.status === 413
            ? 'La foto es demasiado pesada para subirla. Prueba con otra.'
            : body.error || 'No se pudo guardar. Intenta de nuevo.',
        )
        return
      }
      const saved: Card = body.card
      router.refresh()
      setSuccess({ id: saved.id, title: saved.title, mode: editing ? 'edit' : 'create' })
      if (!editing) {
        setFile(null)
        setPreview(null)
        setTitle('')
        setDescription('')
        setPrice('')
        if (fileRef.current) fileRef.current.value = ''
      } else {
        setFile(null)
        setPreview(variantUrl(saved.image_url, 960))
      }
    } catch {
      setFormError('Sin conexión. Revisa tu internet e intenta de nuevo.')
    } finally {
      setPending(false)
    }
  }

  const describedBy = (k: keyof CardErrors, hint?: string) =>
    [errors[k] ? `${ids[k === 'description' ? 'desc' : k]}-error` : '', hint ?? ''].filter(Boolean).join(' ') || undefined

  return (
    <div className="editor">
      <form className="form editor-form" onSubmit={onSubmit} onFocus={keepFieldVisible} noValidate>
        {success && (
          <div className="form-alert form-alert-ok" role="status" tabIndex={-1} ref={successRef}>
            <p>
              <strong>{success.mode === 'create' ? 'Carta publicada.' : 'Cambios guardados.'}</strong> «{success.title}» ya
              está en la tienda.
            </p>
            <p className="form-alert-links">
              <a href={`/carta/${success.id}`} target="_blank" rel="noopener">
                Ver en la tienda
              </a>
              <Link href="/gamaadmin">Volver a mis cartas</Link>
            </p>
          </div>
        )}
        {formError && (
          <p className="form-alert form-alert-error" role="alert">
            {formError}
          </p>
        )}

        <div className="field">
          <span className="field-label" id={`${ids.image}-label`}>
            Foto de la carta
          </span>
          <input
            ref={fileRef}
            id={ids.image}
            type="file"
            accept={ACCEPT}
            hidden
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
          <button
            ref={fieldRefs.image}
            type="button"
            className={`photo-pick${errors.image ? ' is-invalid' : ''}`}
            onClick={() => fileRef.current?.click()}
            aria-labelledby={`${ids.image}-label ${ids.image}-action`}
            aria-describedby={describedBy('image', `${ids.image}-hint`)}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="13.2" r="3.3" fill="none" stroke="currentColor" strokeWidth="1.9" />
            </svg>
            <span id={`${ids.image}-action`}>
              {file ? 'Cambiar foto' : editing ? 'Reemplazar foto' : 'Tomar o elegir foto'}
            </span>
          </button>
          <p className="field-hint" id={`${ids.image}-hint`}>
            {file ? `${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB` : 'JPG, PNG, WebP o HEIC, hasta 8 MB.'}
          </p>
          {errors.image && (
            <p className="field-error" id={`${ids.image}-error`}>
              {errors.image}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor={ids.title}>Título</label>
          <input
            ref={fieldRefs.title}
            id={ids.title}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="🔥 Charizard ex #199 · Scarlet & Violet 151"
            maxLength={TITLE_MAX + 20}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={describedBy('title', `${ids.title}-hint`)}
            autoComplete="off"
            required
          />
          <p className="field-hint" id={`${ids.title}-hint`}>
            Emoji del tipo, nombre, número y set. Así se ve igual que en Instagram.
          </p>
          {errors.title && (
            <p className="field-error" id={`${ids.title}-error`}>
              {errors.title}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor={ids.desc}>
            Descripción <span className="field-optional">(opcional)</span>
          </label>
          <textarea
            ref={fieldRefs.description}
            id={ids.desc}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={'🇪🇸 Español · NM\nEn toploader.'}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={describedBy('description', `${ids.desc}-hint`)}
          />
          <p className="field-hint" id={`${ids.desc}-hint`}>
            Idioma con bandera, condición y lo que quieras destacar. La primera línea se ve en el catálogo.
          </p>
          {errors.description && (
            <p className="field-error" id={`${ids.desc}-error`}>
              {errors.description}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor={ids.price}>Precio</label>
          <div className="input-prefix">
            <span aria-hidden="true">$</span>
            <input
              ref={fieldRefs.price}
              id={ids.price}
              inputMode="numeric"
              pattern="[0-9.]*"
              value={price}
              onChange={(e) => setPrice(formatPriceInput(e.target.value))}
              placeholder="29.990"
              aria-invalid={Boolean(errors.price)}
              aria-describedby={describedBy('price', `${ids.price}-hint`)}
              autoComplete="off"
              required
            />
          </div>
          <p className="field-hint" id={`${ids.price}-hint`}>
            En pesos chilenos, solo números.
          </p>
          {errors.price && (
            <p className="field-error" id={`${ids.price}-error`}>
              {errors.price}
            </p>
          )}
        </div>

        <div className="editor-submit">
          <button type="submit" className="btn btn-tinta btn-block btn-lg" disabled={pending} aria-disabled={pending}>
            {pending ? (editing ? 'Guardando…' : 'Publicando…') : editing ? 'Guardar cambios' : 'Publicar carta'}
          </button>
        </div>
      </form>

      <aside className="editor-preview" aria-label="Vista previa en la tienda">
        <p className="preview-label">Así se verá en la tienda</p>
        <div className="preview-tile">
          <div className="preview-photo">
            {preview && !previewFailed ? (
              <img src={preview} alt="" onError={() => setPreviewFailed(true)} />
            ) : (
              <span className="preview-photo-empty">
                {previewFailed ? 'Este formato no tiene vista previa aquí. Se convertirá al publicar.' : 'Aquí va la foto'}
              </span>
            )}
          </div>
          <p className="preview-title">{title.trim() || 'Título de la carta'}</p>
          {description.trim() && <p className="preview-sub">{description.trim().split(/\r?\n/)[0]}</p>}
          <p className="preview-price tnum">{priceNumber ? formatCLP(priceNumber) : '$—'}</p>
        </div>
        <div className="preview-msg">
          <p className="preview-msg-label">Mensaje que te llegará por WhatsApp</p>
          <p className="preview-bubble">
            {cardMessage(title.trim() || 'Título de la carta', priceNumber ?? 0).replace('$0', '$—')}
          </p>
        </div>
      </aside>
    </div>
  )
}
