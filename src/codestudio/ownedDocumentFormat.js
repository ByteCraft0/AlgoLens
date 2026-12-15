/**
 * Apply local formatting only while the initiating document
 * operation still owns the current editing context.
 */
export async function runOwnedDocumentFormat({
  source,
  language,
  loadFormatter,
  isCurrent,
  apply,
  notify,
}) {
  if (!isCurrent()) {
    return { status: 'cancelled' };
  }

  try {
    const module = await loadFormatter();

    if (!isCurrent()) {
      return { status: 'cancelled' };
    }

    if (typeof module?.formatCodeLocally !== 'function') {
      throw new Error('Formatter unavailable');
    }

    const result = module.formatCodeLocally(
      source,
      language
    );

    if (!isCurrent()) {
      return { status: 'cancelled' };
    }

    if (
      !result ||
      typeof result.supported !== 'boolean'
    ) {
      throw new Error('Invalid formatter response');
    }

    if (!result.supported) {
      notify(
        typeof result.message === 'string'
          ? result.message
          : 'Formatting is unsupported for this document.'
      );

      return { status: 'unsupported' };
    }

    if (result.changed) {
      if (typeof result.formatted !== 'string') {
        throw new Error('Invalid formatted source');
      }

      apply(result.formatted);
    }

    if (isCurrent()) {
      notify(
        typeof result.message === 'string'
          ? result.message
          : 'Formatting complete.'
      );
    }

    return {
      status: result.changed
        ? 'applied'
        : 'unchanged',
    };
  } catch {
    if (!isCurrent()) {
      return { status: 'cancelled' };
    }

    notify('Unable to load or apply local formatter.');

    return { status: 'error' };
  }
}