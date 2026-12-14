import 'server-only'
import path from 'node:path'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { getEnv } from '../env'
import { LocalCardRepository } from './local-repo'
import { SupabaseCardRepository } from './supabase-repo'
import { LocalImageStore } from '../storage/local-store'
import { SupabaseImageStore } from '../storage/supabase-store'
import { createMemoryRateLimiter, type RateLimiter } from '../auth/rate-limit'
import { createSupabaseRateLimiter } from '../auth/supabase-rate-limit'
import type { CardRepository } from './types'
import type { ImageStore } from '../storage/types'

export function localDataDir(): string {
  return process.env.GAMA_DATA_DIR || path.join(process.cwd(), 'data')
}

type Backend = { repo: CardRepository; images: ImageStore; limiter: RateLimiter }

const g = globalThis as unknown as { __gamaBackend?: Backend; __gamaBackendKey?: string }

function supabase(): SupabaseClient {
  const env = getEnv()
  if (!env.supabaseUrl || !env.supabaseKey) {
    throw new Error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY para DATA_BACKEND=supabase')
  }
  return createClient(env.supabaseUrl, env.supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

/** Backend según DATA_BACKEND. Se reutiliza entre peticiones del mismo proceso. */
export function getBackend(): Backend {
  const env = getEnv()
  const key = `${env.backend}:${env.backend === 'local' ? localDataDir() : env.supabaseUrl}`
  if (g.__gamaBackend && g.__gamaBackendKey === key) return g.__gamaBackend
  let backend: Backend
  if (env.backend === 'supabase') {
    const db = supabase()
    backend = {
      repo: new SupabaseCardRepository(db),
      images: new SupabaseImageStore(db, env.supabaseBucket),
      limiter: createSupabaseRateLimiter(db),
    }
  } else {
    const dir = localDataDir()
    backend = {
      repo: new LocalCardRepository(dir),
      images: new LocalImageStore(path.join(dir, 'uploads')),
      limiter: createMemoryRateLimiter(),
    }
  }
  g.__gamaBackend = backend
  g.__gamaBackendKey = key
  return backend
}

export const getCardRepository = () => getBackend().repo
export const getImageStore = () => getBackend().images
export const getRateLimiter = () => getBackend().limiter
