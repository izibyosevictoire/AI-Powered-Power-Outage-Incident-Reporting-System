export const MAX_INCIDENT_DESCRIPTION_WORDS = 200;

export function countWords(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function trimToWordLimit(text: string, maxWords: number) {
  const parts = text.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= maxWords) return text;
  return parts.slice(0, maxWords).join(" ");
}
