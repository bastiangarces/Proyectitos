'use client'

import { CatalogError } from '@/components/store/CatalogStates'

export default function StoreError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="error-page">
      <CatalogError onRetry={reset} />
    </div>
  )
}
