const POSTNOMINALS = /(?:,?\s+(?:OBE|MBE|CBE|KBE|DBE|BEM|MC|KC|QC))+\s*$/

export function stripPostnominals(name: string): string {
  return name.replace(POSTNOMINALS, '')
}

export function stripHonorifics(name: string): string {
  return stripPostnominals(name)
    .replace(/^(Mr|Mrs|Ms|Miss|Dr|Prof|Rev|Sir|Dame|Lord|Lady|Baroness|Baron)\s+/i, '')
    .trim()
}

export function formatTabledBy(tabledBy: string | null): string | null {
  if (!tabledBy) return null
  return tabledBy
    .split(', ')
    .map(stripHonorifics)
    .map((name) => (name === 'Elliott of Ballinamallard' ? 'Tom Elliott' : name))
    .join(', ')
}
