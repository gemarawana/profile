import { cache } from 'react'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'
import * as mappers from '@/lib/mappers'
import { DEFAULT_THEME_COLOR, normalizeThemeColor, type ThemeColorConfig } from '@/lib/theme'
import {
  cloneDefaultSectionContents,
  normalizeSectionContents,
  type SectionContentsConfig,
} from '@/lib/section-contents'

const ARTICLE_LIST_COLUMNS =
  'id, title, excerpt, category, publication_date, read_time, author_name, image_url, slug, is_featured, is_published, division_id, created_at, updated_at' as const

type PublicSupabaseClient = ReturnType<typeof createSupabaseClient>

let cachedClient: PublicSupabaseClient | null = null
let cachedClientKey = ''

async function createClient(): Promise<PublicSupabaseClient | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (!url || !key) {
    console.warn('Missing Supabase config; returning empty fallback data.')
    return null
  }

  const nextKey = `${url}::${key}`
  if (!cachedClient || cachedClientKey !== nextKey) {
    cachedClient = createSupabaseClient(url, key, {
      auth: {
        persistSession: false,
      },
    })
    cachedClientKey = nextKey
  }

  return cachedClient
}

function handleQueryError(error: unknown, context: string): never {
  const msg =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String(error.message)
        : JSON.stringify(error)

  console.error(`Supabase DAL Error in ${context}:`, msg)

  throw new Error(`Database query failed in ${context}: ${msg}`)
}

export async function getHeroSlides() {
  const supabase = await createClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('hero_slides')
    .select('*')
    .eq('is_published', true)
    .order('order_index', { ascending: true })

  if (error) {
    handleQueryError(error, 'getHeroSlides')
  }

  return data.map(mappers.mapHeroSlide)
}

export async function getWhyCards() {
  const supabase = await createClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('why_cards')
    .select('*')
    .eq('is_published', true)
    .order('order_index', { ascending: true })

  if (error) {
    handleQueryError(error, 'getWhyCards')
  }

  return data.map(mappers.mapWhyCard)
}

export async function getActivities() {
  const supabase = await createClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .eq('is_published', true)
    .order('order_index', { ascending: true })

  if (error) {
    handleQueryError(error, 'getActivities')
  }

  return data.map(mappers.mapActivity)
}

export async function getActivityBySlug(slug: string) {
  const supabase = await createClient()
  if (!supabase) return null

  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .eq('slug', slug)
    .eq('is_published', true)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null
    handleQueryError(error, 'getActivityBySlug')
  }

  return mappers.mapActivity(data)
}

export async function getJourneySteps() {
  const supabase = await createClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('journey_steps')
    .select('*')
    .eq('is_published', true)
    .order('order_index', { ascending: true })

  if (error) {
    handleQueryError(error, 'getJourneySteps')
  }

  return data.map(mappers.mapJourneyStep)
}

export async function getGalleryItems() {
  const supabase = await createClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('gallery_items')
    .select('*')
    .eq('is_published', true)
    .order('order_index', { ascending: true })

  if (error) {
    handleQueryError(error, 'getGalleryItems')
  }

  return data.map(mappers.mapGalleryItem)
}

export async function getMemberStories() {
  const supabase = await createClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('member_stories')
    .select('*')
    .eq('is_published', true)
    .order('order_index', { ascending: true })

  if (error) {
    handleQueryError(error, 'getMemberStories')
  }

  return data.map(mappers.mapStory)
}

export const getArticles = cache(async () => {
  const supabase = await createClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('articles')
    .select(ARTICLE_LIST_COLUMNS)
    .eq('is_published', true)
    .order('publication_date', { ascending: false })

  if (error) {
    handleQueryError(error, 'getArticles')
  }

  return data.map(mappers.mapArticle)
})

export async function getPublishedArticleSlugs(): Promise<string[]> {
  const supabase = await createClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('articles')
    .select('slug')
    .eq('is_published', true)

  if (error) {
    handleQueryError(error, 'getPublishedArticleSlugs')
  }

  return ((data ?? []) as Pick<Database['public']['Tables']['articles']['Row'], 'slug'>[])
    .map(row => row.slug)
    .filter(Boolean)
}

export async function getRelatedArticlesBySlug(excludeSlug: string, limit = 3) {
  const supabase = await createClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('articles')
    .select(ARTICLE_LIST_COLUMNS)
    .eq('is_published', true)
    .neq('slug', excludeSlug)
    .order('publication_date', { ascending: false })
    .limit(limit)

  if (error) {
    handleQueryError(error, 'getRelatedArticlesBySlug')
  }

  return data.map(mappers.mapArticle)
}

export async function getFeaturedArticle() {
  const supabase = await createClient()
  if (!supabase) return null

  const { data, error } = await supabase
    .from('articles')
    .select(ARTICLE_LIST_COLUMNS)
    .eq('is_featured', true)
    .eq('is_published', true)
    .limit(1)
    .maybeSingle()

  if (error) {
    handleQueryError(error, 'getFeaturedArticle')
  }

  if (!data) {
    const { data: latest, error: latestError } = await supabase
      .from('articles')
      .select(ARTICLE_LIST_COLUMNS)
      .eq('is_published', true)
      .order('publication_date', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (latestError) {
      handleQueryError(latestError, 'getFeaturedArticleFallback')
    }

    return latest ? mappers.mapArticle(latest) : null
  }

  return mappers.mapArticle(data)
}

export const getArticleBySlug = cache(async (slug: string) => {
  const supabase = await createClient()
  if (!supabase) return null

  const { data, error } = await supabase
    .from('articles')
    .select('*')
    .eq('slug', slug)
    .eq('is_published', true)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null
    handleQueryError(error, 'getArticleBySlug')
  }

  return mappers.mapArticle(data)
})

export async function getOrganizationDivisions() {
  const supabase = await createClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('organization_divisions')
    .select('*')
    .eq('is_published', true)
    .order('order_index', { ascending: true })

  if (error) {
    handleQueryError(error, 'getOrganizationDivisions')
  }

  return data
}

export async function getOrganizationMembers() {
  const supabase = await createClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('organization_members')
    .select('*, organization_divisions(*)')
    .eq('is_active', true)
    .order('order_index', { ascending: true })

  if (error) {
    handleQueryError(error, 'getOrganizationMembers')
  }

  return (data as mappers.DbMemberWithDivision[]).map(mappers.mapLeader)
}

export async function getHistoryMilestones() {
  const supabase = await createClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('history_milestones')
    .select('*')
    .eq('is_published', true)
    .order('order_index', { ascending: true })

  if (error) {
    handleQueryError(error, 'getHistoryMilestones')
  }

  return data.map(mappers.mapHistory)
}

export async function getFaqs() {
  const supabase = await createClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('faqs')
    .select('*')
    .eq('is_published', true)
    .order('order_index', { ascending: true })

  if (error) {
    handleQueryError(error, 'getFaqs')
  }

  return data.map(mappers.mapFAQ)
}

export async function getImpactStatistics() {
  const supabase = await createClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('impact_statistics')
    .select('*')
    .order('order_index', { ascending: true })

  if (error) {
    handleQueryError(error, 'getImpactStatistics')
  }

  return ((data ?? []) as Database['public']['Tables']['impact_statistics']['Row'][]).map(row => ({
    value: row.stat_value,
    label: row.label,
    suffix: row.stat_suffix,
  }))
}

const fetchAllSiteSettingsMap = cache(async (): Promise<Map<string, unknown>> => {
  const supabase = await createClient()
  if (!supabase) return new Map()

  const { data, error } = await supabase
    .from('site_settings')
    .select('key, value')

  if (error) {
    handleQueryError(error, 'getSiteSettings')
  }

  const map = new Map<string, unknown>()
  const rows = (data ?? []) as Pick<Database['public']['Tables']['site_settings']['Row'], 'key' | 'value'>[]
  for (const row of rows) {
    map.set(row.key, row.value)
  }
  return map
})

export async function getSiteSettings(key: string): Promise<unknown> {
  const map = await fetchAllSiteSettingsMap()
  return map.get(key) ?? null
}

export async function getThemeColor(): Promise<ThemeColorConfig> {
  try {
    const raw = await getSiteSettings('theme_color')
    return normalizeThemeColor(raw)
  } catch (error) {
    console.warn('Falling back to DEFAULT_THEME_COLOR:', error)
    return { ...DEFAULT_THEME_COLOR }
  }
}

export async function getSectionContents(): Promise<SectionContentsConfig> {
  try {
    const raw = await getSiteSettings('section_contents')
    return normalizeSectionContents(raw)
  } catch (error) {
    console.warn('Falling back to DEFAULT_SECTION_CONTENTS:', error)
    return cloneDefaultSectionContents()
  }
}
