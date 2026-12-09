import { cyrFormat, type CyrTexts } from '../utils/i18n';
import type { CyrMathError } from './math-expression';

/** Message of a malformed expression, in the language of the app. */
export function cyrMathErrorText(texts: CyrTexts['math'], error: CyrMathError): string {
  return cyrFormat(texts[error.code], error.token, error.position + 1);
}
