import en from '../../../public/i18n/en.json';
import es from '../../../public/i18n/es.json';
import { COMPONENT_DOCS } from './component-catalog';

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = '', out: Record<string, string> = {}): Record<string, string> {
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix.length > 0 ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      out[path] = value;
    } else {
      flatten(value, path, out);
    }
  }
  return out;
}

const EN = flatten(en as Tree);
const ES = flatten(es as Tree);

/** Voseo imperatives and pronouns: the Spanish documentation must be neutral. */
const VOSEO =
  /\b(vos|podés|tenés|querés|preferís|elegís|cambiás|pasás|pedís|traés|usalos|(?:escrib|eleg|defin|expand|copi|instal|import|us|aplic|coloc|indic|activ|marc|enlaz|ingres|presion|enfoc|guard|busc|pas|invit|empez|agreg|mir)[áéí])(?=[\s,.:;!?)"]|$)/i;
const SPANISH = /[áéíóúñ¿¡]/;

describe('documentation language', () => {
  it('has the same keys in English and Spanish', () => {
    expect(Object.keys(EN).filter((key) => !(key in ES))).toEqual([]);
    expect(Object.keys(ES).filter((key) => !(key in EN))).toEqual([]);
  });

  it('has no empty translations', () => {
    expect(Object.entries(EN).filter(([, value]) => value.trim().length === 0).map(([key]) => key)).toEqual([]);
    expect(Object.entries(ES).filter(([, value]) => value.trim().length === 0).map(([key]) => key)).toEqual([]);
  });

  it('uses neutral Spanish (no voseo)', () => {
    expect(Object.entries(ES).filter(([, value]) => VOSEO.test(value)).map(([key]) => key)).toEqual([]);
  });

  it('keeps the English texts in English', () => {
    expect(Object.entries(EN).filter(([, value]) => SPANISH.test(value)).map(([key]) => key)).toEqual([]);
  });

  it('writes the code examples in English', () => {
    const offending: string[] = [];
    for (const doc of COMPONENT_DOCS) {
      const sources = [doc.usageHtml, ...(doc.examples ?? []).flatMap((ex) => [ex.usageHtml, ex.usageTs ?? ''])];
      for (const code of sources) {
        // Proper names with accents (Córdoba) are valid; voseo and the ¿¡ marks are not.
        if (VOSEO.test(code) || /[¿¡]/.test(code)) {
          offending.push(doc.slug);
        }
      }
    }
    expect([...new Set(offending)]).toEqual([]);
  });
});
