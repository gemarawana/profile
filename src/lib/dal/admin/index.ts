import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth/require-admin'
import { PUBLIC_REVALIDATE_PATHS } from '@/lib/constants/cms'
import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database.types'

type TableName = keyof Database['public']['Tables']
type TableRow<T extends TableName> = Database['public']['Tables'][T]['Row']
type TableColumn<T extends TableName> = Extract<keyof TableRow<T>, string>

const IDENTIFIER_PATTERN = /^[a-zA-Z_][a-zA-Z0-9_]*$/
const MAX_PAGE_SIZE = 100

function assertSafeIdentifier(name: string, label: string): void {
  if (!IDENTIFIER_PATTERN.test(name)) {
    throw new Error(`Invalid ${label}: ${name}`)
  }
}

/**
 * Escapes user search input for PostgREST `.or()` ilike filters so commas,
 * parentheses, quotes, and wildcards cannot break parsing or inject clauses.
 */
function buildPostgrestIlikeOrFilter(columns: readonly string[], rawSearch: string): string | null {
  const trimmed = rawSearch.trim()
  if (!trimmed || columns.length === 0) return null

  const escaped = trimmed
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_')

  return columns
    .map(col => {
      assertSafeIdentifier(col, 'search column')
      return `${col}.ilike."%${escaped}%"`
    })
    .join(',')
}

function normalizePagination(rawPage?: number, rawPageSize?: number) {
  const page =
    typeof rawPage === 'number' && Number.isFinite(rawPage)
      ? Math.max(1, Math.floor(rawPage))
      : 1
  const pageSize =
    typeof rawPageSize === 'number' && Number.isFinite(rawPageSize)
      ? Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(rawPageSize)))
      : 20

  return { page, pageSize }
}

export function revalidatePublic() {
  revalidatePath('/', 'layout')
  for (const path of PUBLIC_REVALIDATE_PATHS) {
    revalidatePath(path)
  }
  revalidatePath('/artikel/[slug]', 'page')
  revalidatePath('/sitemap.xml')
}

function formatDalError(error: unknown): string {
  if (!error) return 'Terjadi kesalahan sistem'
  const msg =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : String(error)
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : ''

  if (
    code === 'PGRST116' ||
    code === '42501' ||
    msg.includes('Cannot coerce the result') ||
    msg.includes('row-level security') ||
    msg.includes('permission denied')
  ) {
    return 'Anda tidak memiliki akses untuk mengubah data website'
  }

  return msg || 'Gagal memproses data'
}

export async function adminList<
  T extends TableName,
  K extends TableColumn<T> = TableColumn<T>,
>(
  table: T,
  options?: {
    columns?: readonly K[]
    search?: string
    searchColumns?: readonly TableColumn<T>[]
    orderBy?: TableColumn<T>
    ascending?: boolean
    page?: number
    pageSize?: number
    eq?: Partial<Record<TableColumn<T>, string | boolean | number | null>>
  }
): Promise<{
  data: Pick<TableRow<T>, K>[]
  count: number
  page: number
  pageSize: number
  totalPages: number
}> {
  await requireAdmin()
  const supabase = await createClient()
  const { page, pageSize } = normalizePagination(options?.page, options?.pageSize)
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  const selectClause = options?.columns?.length
    ? options.columns
        .map(col => {
          assertSafeIdentifier(col, 'column')
          return col
        })
        .join(', ')
    : '*'

  const orderColumn = options?.orderBy ?? 'order_index'
  assertSafeIdentifier(orderColumn, 'orderBy column')

  let query = supabase.from(table).select(selectClause, { count: 'exact' })

  if (options?.eq) {
    for (const [key, value] of Object.entries(options.eq)) {
      if (value === undefined) continue
      assertSafeIdentifier(key, 'filter column')
      if (value === null) query = query.is(key, null)
      else query = query.eq(key, value)
    }
  }

  if (options?.search && options.searchColumns?.length) {
    const orFilter = buildPostgrestIlikeOrFilter(options.searchColumns, options.search)
    if (orFilter) {
      query = query.or(orFilter)
    }
  }

  query = query
    .order(orderColumn, { ascending: options?.ascending ?? true })
    .range(from, to)

  const { data, error, count } = await query
  if (error) throw new Error(formatDalError(error))

  const totalCount = count ?? 0
  // Supabase cannot infer dynamic column tuples from joined select strings;
  // Pick<TableRow<T>, K> accurately reflects only the requested columns.
  const rows = (data ?? []) as unknown as Pick<TableRow<T>, K>[]

  return {
    data: rows,
    count: totalCount,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
  }
}

export async function adminGetById<T extends TableName>(table: T, id: string) {
  await requireAdmin()
  const supabase = await createClient()
  const { data, error } = await supabase.from(table).select('*').eq('id', id).maybeSingle()
  if (error) throw new Error(formatDalError(error))
  return data as TableRow<T> | null
}

export async function adminCreate<T extends TableName>(
  table: T,
  payload: Database['public']['Tables'][T]['Insert']
) {
  await requireAdmin()
  const supabase = await createClient()
  const { data, error } = await supabase.from(table).insert(payload as never).select('*').single()
  if (error) throw new Error(formatDalError(error))
  revalidatePublic()
  return data as TableRow<T>
}

export async function adminUpdate<T extends TableName>(
  table: T,
  id: string,
  payload: Database['public']['Tables'][T]['Update']
) {
  await requireAdmin()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from(table)
    .update(payload as never)
    .eq('id', id)
    .select('*')
    .single()
  if (error) throw new Error(formatDalError(error))
  revalidatePublic()
  return data as TableRow<T>
}

export async function adminDelete<T extends TableName>(table: T, id: string) {
  await requireAdmin()
  const supabase = await createClient()
  const { error } = await supabase.from(table).delete().eq('id', id)
  if (error) throw new Error(formatDalError(error))
  revalidatePublic()
}

export async function adminReorder(
  table: TableName,
  id: string,
  direction: 'up' | 'down',
  orderColumn = 'order_index'
) {
  await requireAdmin()
  assertSafeIdentifier(orderColumn, 'orderColumn')

  const supabase = await createClient()
  const selectCols = `id, ${orderColumn}`

  const { data: current, error: curErr } = await supabase
    .from(table)
    .select(selectCols)
    .eq('id', id)
    .single()

  if (curErr || !current) throw new Error(formatDalError(curErr || 'Item not found'))

  const currentRecord = current as unknown as Record<string, unknown>
  const currentOrder = currentRecord[orderColumn]
  if (typeof currentOrder !== 'number') {
    throw new Error(`Invalid numeric order value on column ${orderColumn}`)
  }

  let neighborQuery = supabase.from(table).select(selectCols)
  if (direction === 'up') {
    neighborQuery = neighborQuery
      .lt(orderColumn, currentOrder)
      .order(orderColumn, { ascending: false })
      .limit(1)
  } else {
    neighborQuery = neighborQuery
      .gt(orderColumn, currentOrder)
      .order(orderColumn, { ascending: true })
      .limit(1)
  }

  const { data: neighbors, error: nErr } = await neighborQuery
  if (nErr) throw new Error(formatDalError(nErr))
  const neighborRecord = (neighbors?.[0] ?? undefined) as unknown as
    | Record<string, unknown>
    | undefined
  if (!neighborRecord) return

  const neighborId = neighborRecord.id
  const neighborOrder = neighborRecord[orderColumn]
  if (typeof neighborId !== 'string' || typeof neighborOrder !== 'number') return

  const { error: e1 } = await supabase
    .from(table)
    .update({ [orderColumn]: neighborOrder } as never)
    .eq('id', id)
  if (e1) throw new Error(formatDalError(e1))

  const { error: e2 } = await supabase
    .from(table)
    .update({ [orderColumn]: currentOrder } as never)
    .eq('id', neighborId)
  if (e2) throw new Error(formatDalError(e2))

  revalidatePublic()
}

export async function adminCount(table: TableName) {
  await requireAdmin()
  const supabase = await createClient()
  const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true })
  if (error) throw new Error(formatDalError(error))
  return count ?? 0
}

export async function adminGetDivisionsOptions() {
  await requireAdmin()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('organization_divisions')
    .select('id, name, slug')
    .order('order_index', { ascending: true })
  if (error) throw new Error(formatDalError(error))
  return data ?? []
}
