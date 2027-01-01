import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import * as mappers from '@/lib/mappers'
import { DEFAULT_THEME_COLOR, normalizeThemeColor, type ThemeColorConfig } from '@/lib/theme'
import {
  cloneDefaultSectionContents,
  normalizeSectionContents,
  type SectionContentsConfig,
} from '@/lib/section-contents'

async function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (!url || !key) {
    console.warn('Missing Supabase config; returning empty fallback data.')
    return null
  }

  return createSupabaseClient(url, key, {
    auth: {
      persistSession: false,
    },
  })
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

export async function getArticles() {
  const supabase = await createClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('articles')
    .select('*')
    .eq('is_published', true)
    .order('publication_date', { ascending: false })

  if (error) {
    handleQueryError(error, 'getArticles')
  }

  return data.map(mappers.mapArticle)
}

export async function getFeaturedArticle() {
  const supabase = await createClient()
  if (!supabase) return null

  const { data, error } = await supabase
    .from('articles')
    .select('*')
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
      .select('*')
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

export async function getArticleBySlug(slug: string) {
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
}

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

  return data.map(row => ({
    value: row.stat_value,
    label: row.label,
    suffix: row.stat_suffix,
  }))
}

export async function getSiteSettings(key: string): Promise<unknown> {
  const supabase = await createClient()
  if (!supabase) return null

  const { data, error } = await supabase
    .from('site_settings')
    .select('*')
    .eq('key', key)
    .maybeSingle()

  if (error) {
    handleQueryError(error, 'getSiteSettings')
  }

  return data?.value ?? null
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