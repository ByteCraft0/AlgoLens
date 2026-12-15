import { formatJavaValue, unboxNumericOrValue } from './javaStdLib.js';
import { JAVA_RESOURCE_LIMITS, JavaResourceError } from './javaResourceBudget.js';
import { JavaTypeError } from './javaTypeSystem.js';

export function formatPrintf(args, budget, append) {
  if (args[0]?.type !== 'String') throw new JavaTypeError('printf requires a String format');
  const format = args[0].value;
  const specifier = /%(?:(\d+)\$)?([-+ 0]*)(\d+)?(?:\.(\d+))?([%nsbcdxXf])/y;
  let nextArg = 1;
  let pos = 0;
  while (pos < format.length) {
    const start = format.indexOf('%', pos);
    if (start < 0) { append(format.slice(pos)); break; }
    if (start > pos) append(format.slice(pos, start));
    specifier.lastIndex = start;
    const match = specifier.exec(format);
    if (!match) throw new JavaTypeError('Unsupported printf conversion');
    pos = specifier.lastIndex;
    const [, index, flags, widthText, precisionText, conversion] = match;
    const width = Number(widthText || 0);
    const precision = precisionText === undefined ? undefined : Number(precisionText);
    if (width > JAVA_RESOURCE_LIMITS.MAX_STRING_LENGTH || precision > JAVA_RESOURCE_LIMITS.MAX_STRING_LENGTH) {
      throw new JavaResourceError('Java printf length limit exceeded');
    }
    const numeric = 'dxfX'.includes(conversion);
    if (new Set(flags).size !== flags.length || (flags.includes('-') && flags.includes('0')) ||
        (flags.includes(' ') && flags.includes('+')) || (/[0-]/.test(flags) && !width) ||
        (!numeric && /[+ 0]/.test(flags)) || ('xX'.includes(conversion) && /[+ ]/.test(flags)) ||
        (precision !== undefined && !'sbf'.includes(conversion))) {
      throw new JavaTypeError('Invalid printf flags or precision');
    }
    let text;
    let sign = '';
    if (conversion === '%') text = '%';
    else if (conversion === 'n') {
      if (width || flags) throw new JavaTypeError('Invalid printf newline format');
      text = '\n';
    } else {
      const arg = args[index ? Number(index) : nextArg++];
      if (!arg || index === '0' || arg.type === 'void') throw new JavaTypeError('Missing printf argument');
      const v = unboxNumericOrValue(arg);
      if (conversion === 'b') text = String(v !== null && (v.type !== 'boolean' || v.value));
      else if (!v) text = 'null';
      else if (conversion === 's') text = formatJavaValue(arg, budget);
      else if (conversion === 'c' && ['char', 'byte', 'short', 'int'].includes(v.type) &&
          v.value >= 0 && v.value <= 0x10ffff) text = String.fromCodePoint(v.value);
      else if (conversion === 'f' && ['float', 'double'].includes(v.type)) {
        if (precision > 100) throw new JavaTypeError('Unsupported printf floating precision above 100');
        text = Number.isFinite(v.value) ? new Intl.NumberFormat('en-US', {
          useGrouping: false, minimumFractionDigits: precision ?? 6, maximumFractionDigits: precision ?? 6,
        }).format(v.value) : String(v.value);
      } else if ('dxX'.includes(conversion) && ['long', 'int', 'short', 'byte'].includes(v.type)) {
        const bits = { byte: 8, short: 16, int: 32, long: 64 }[v.type];
        text = conversion === 'd' ? String(v.value) : BigInt.asUintN(bits, BigInt(v.value)).toString(16);
        if (conversion === 'X') text = text.toUpperCase();
      } else throw new JavaTypeError('Incompatible printf argument for %' + conversion);
      if (precision !== undefined && 'sb'.includes(conversion)) text = text.slice(0, precision);
      if (numeric && v && text !== 'NaN') {
        if (text.startsWith('-')) { sign = '-'; text = text.slice(1); }
        else sign = flags.includes('+') ? '+' : flags.includes(' ') ? ' ' : '';
      }
    }
    const length = Math.max(width, text.length + sign.length);
    budget.reserveString(length);
    const pad = length - text.length - sign.length;
    if (flags.includes('-')) append(sign + text + ' '.repeat(pad));
    else if (flags.includes('0') && !['null', 'Infinity', 'NaN'].includes(text)) append(sign + '0'.repeat(pad) + text);
    else append(' '.repeat(pad) + sign + text);
  }
}
