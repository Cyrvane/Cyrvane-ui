/** A page an answer is based on. */
export interface CyrSource {
  url: string;
  /** Page title; the site name is shown without it. */
  title?: string;
  /** Short summary or the quoted passage. */
  description?: string;
}

/** Site name of a URL, without `www.`; the URL itself when it cannot be parsed. */
export function cyrSourceHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** Sources without repeated URLs, in their first order. */
export function cyrUniqueSources(sources: readonly CyrSource[]): CyrSource[] {
  const seen = new Set<string>();
  return sources.filter((source) => {
    if (seen.has(source.url)) {
      return false;
    }
    seen.add(source.url);
    return true;
  });
}
