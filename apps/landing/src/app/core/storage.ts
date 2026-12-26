/**
 * What the visitor chose, kept in the browser. The storage can be blocked (private windows, strict
 * privacy settings) and then any access to it throws: the site works the same, without remembering.
 */
export function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Keeps a value for the next visit, when the browser allows it. */
export function writeStored(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Blocked or full: it is not remembered.
  }
}

/** A stored object, or `null` when there is none or it cannot be read. */
export function readStoredObject<T extends object>(key: string): Partial<T> | null {
  const stored = readStored(key);
  if (stored === null) {
    return null;
  }
  try {
    const value: unknown = JSON.parse(stored);
    return typeof value === 'object' && value !== null ? value : null;
  } catch {
    return null;
  }
}
