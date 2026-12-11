/** Next hands some dynamic segments back still percent-encoded (notably `:`). */
export function routeParam(value: string): string {
  let current = value;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (!current.includes("%")) return current;
    try {
      const decoded = decodeURIComponent(current);
      if (decoded === current) return current;
      current = decoded;
    } catch {
      return current;
    }
  }
  return current;
}
