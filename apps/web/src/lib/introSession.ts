let freshDocument = true;

/**
 * The intro is a per-document moment: it can run on a full page load, but not
 * on client-side navigations that happen while the app is already open.
 */
export function isIntroDocumentFresh(): boolean {
  return typeof window === 'undefined' ? true : freshDocument;
}

export function markIntroDocumentConsumed(): void {
  if (typeof window !== 'undefined') {
    freshDocument = false;
  }
}
