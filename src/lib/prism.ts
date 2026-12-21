import Prism from 'prismjs';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-tsx';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-go';
import 'prismjs/components/prism-rust';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import 'prismjs/components/prism-csharp';
import 'prismjs/components/prism-markup-templating';
import 'prismjs/components/prism-php';
import 'prismjs/components/prism-ruby';
import 'prismjs/components/prism-swift';
import 'prismjs/components/prism-kotlin';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-yaml';
import 'prismjs/components/prism-markdown';
import { getLanguageInfo } from './languages.ts';

export type PrismTokenNode = string | Prism.Token;

export function tokenizeCode(code: string, language: string): PrismTokenNode[] {
  const { prismKey } = getLanguageInfo(language);
  const grammar = Prism.languages[prismKey] ?? Prism.languages['javascript'];
  if (!grammar) return [code];
  return Prism.tokenize(code, grammar);
}

export function getTokenClassName(token: Prism.Token): string {
  const alias = token.alias
    ? Array.isArray(token.alias)
      ? token.alias.map((a) => `tok-${a}`).join(' ')
      : `tok-${token.alias}`
    : '';
  return `tok-${token.type} ${alias}`.trim();
}
