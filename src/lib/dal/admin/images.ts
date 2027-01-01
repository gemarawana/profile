'use server'

import { requireAdmin } from '@/lib/auth/require-admin'
import { createClient } from '@/lib/supabase/server'
import { slugify } from '@/lib/utils'

const BUCKET_NAME = 'Image'
const MAX_FILE_SIZE = 5 * 1024 * 1024

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

function sanitizeStorageFolder(rawFolder: string): string {
  const cleaned = rawFolder
    .replace(/\\/g, '/')
    .split('/')
    .map(segment => segment.replace(/[^a-zA-Z0-9_-]/g, ''))
    .filter(Boolean)
    .join('/')

  return cleaned || 'uploads'
}

/**
 * Uploads an image file to Supabase Storage from the server.
 *
 * This helper is kept for server-side upload use cases.
 * Client-side image uploads should use the browser Supabase client
 * directly to avoid sending large files through Next.js Server Actions.
 */
export async function uploadFileToStorage(
  file: File,
  folder: string
): Promise<{ url?: string; error?: string }> {
  await requireAdmin()

  if (!file || file.size === 0) {
    return {
      error: 'Please select an image file.',
    }
  }

  if (file.size > MAX_FILE_SIZE) {
    return {
      error: 'File must be under 5MB.',
    }
  }

  const ext = EXTENSION_BY_MIME[file.type]
  if (!ext) {
    return {
      error: 'Only JPG, PNG, and WebP images are allowed.',
    }
  }

  const safeFolder = sanitizeStorageFolder(folder)
  const slug = slugify(file.name.replace(/\.[^.]+$/, '')) || 'image'
  const storagePath = `${safeFolder}/${slug}-${Date.now()}.${ext}`

  const supabase = await createClient()

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(storagePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    })

  if (uploadError) {
    return {
      error: uploadError.message,
    }
  }

  const { data: publicUrl } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(storagePath)

  return {
    url: publicUrl.publicUrl,
  }
}
