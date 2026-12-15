export function maskSource(
  source,
  languageId = 'js-subset'
) {
  if (typeof source !== 'string') return '';

  const python = languageId === 'python';
  const javascript = languageId === 'js-subset';

  const result = source.split('');

  let index = 0;
  let state = 'code';
  let quote = '';
  let escaped = false;

  function mask(position) {
    if (
      source[position] !== '\n' &&
      source[position] !== '\r'
    ) {
      result[position] = ' ';
    }
  }

  function maskRange(start, length) {
    for (let offset = 0; offset < length; offset += 1) {
      mask(start + offset);
    }
  }

  while (index < source.length) {
    const ch = source[index];
    const next = source[index + 1];

    if (state === 'line-comment') {
      if (ch === '\r' || ch === '\n') {
        state = 'code';
      } else {
        mask(index);
      }

      index += 1;
      continue;
    }

    if (state === 'block-comment') {
      if (ch === '*' && next === '/') {
        maskRange(index, 2);
        index += 2;
        state = 'code';
      } else {
        mask(index);
        index += 1;
      }

      continue;
    }

    if (state === 'string') {
      if (escaped) {
        mask(index);
        escaped = false;
        index += 1;
        continue;
      }

      if (ch === '\\') {
        mask(index);
        escaped = true;
        index += 1;
        continue;
      }

      if (source.startsWith(quote, index)) {
        maskRange(index, quote.length);
        index += quote.length;
        state = 'code';
        quote = '';
        continue;
      }

      mask(index);
      index += 1;
      continue;
    }

    if (
      (python && ch === '#') ||
      (!python && ch === '/' && next === '/')
    ) {
      state = 'line-comment';

      const length = python ? 1 : 2;

      maskRange(index, length);
      index += length;
      continue;
    }

    if (!python && ch === '/' && next === '*') {
      maskRange(index, 2);
      index += 2;
      state = 'block-comment';
      continue;
    }

    if (
      (python || languageId === 'java') &&
      (
        source.startsWith('"""', index) ||
        (
          python &&
          source.startsWith("'''", index)
        )
      )
    ) {
      quote = source.slice(index, index + 3);
      state = 'string';
      maskRange(index, 3);
      index += 3;
      continue;
    }

    if (
      ch === '"' ||
      ch === "'" ||
      (javascript && ch === '`')
    ) {
      quote = ch;
      state = 'string';
      mask(index);
      index += 1;
      continue;
    }

    index += 1;
  }

  return result.join('');
}