const SRC_PATTERN = /^[A-Za-z0-9-]{1,20}$/;

// Optional ?src= on /join — a simple campaign/source tag (letters, numbers,
// dashes, max 20 chars). Anything else is dropped rather than stored or
// counted, so this can never carry personal data or arbitrary text.
export function parseSrc(raw: string | undefined | null): string | undefined {
  const trimmed = (raw ?? "").trim();
  return SRC_PATTERN.test(trimmed) ? trimmed : undefined;
}
