export const VARIANT_WIDTHS = [480, 960, 1600] as const
export type VariantWidth = (typeof VARIANT_WIDTHS)[number]

const PATTERN = /-(480|960|1600)\.webp$/

/** "…/abc/17-1600.webp" → "…/abc/17-480.webp". Otras URLs quedan igual. */
export function variantUrl(imageUrl: string, w: VariantWidth): string {
  return PATTERN.test(imageUrl) ? imageUrl.replace(PATTERN, `-${w}.webp`) : imageUrl
}

export function srcSet(imageUrl: string): string | undefined {
  if (!PATTERN.test(imageUrl)) return undefined
  return VARIANT_WIDTHS.map((w) => `${variantUrl(imageUrl, w)} ${w}w`).join(', ')
}
