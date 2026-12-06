// Each query must use a stable order (including a unique id).
export async function fetchAllPages<T, E>(query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: E | null }>): Promise<{ data: T[] | null; error: E | null }> {
  const rows: T[] = [];
  const size = 500;
  for (let from = 0; ; from += size) {
    const { data, error } = await query(from, from + size - 1);
    if (error) return { data: null, error };
    rows.push(...(data ?? []));
    if (!data || data.length < size) return { data: rows, error: null };
  }
}
export function localDate(date: Date): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
