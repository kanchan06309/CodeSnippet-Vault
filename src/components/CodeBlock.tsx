import { useMemo, type ReactNode } from 'react';
import { getTokenClassName, tokenizeCode, type PrismTokenNode } from '../lib/prism.ts';

function renderTokenNodes(nodes: PrismTokenNode[], keyPrefix: string): ReactNode[] {
  return nodes.map((node, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (typeof node === 'string') {
      return node;
    }
    const content = Array.isArray(node.content)
      ? renderTokenNodes(node.content, key)
      : typeof node.content === 'string'
        ? node.content
        : renderTokenNodes([node.content], key);
    return (
      <span key={key} className={getTokenClassName(node)}>
        {content}
      </span>
    );
  });
}

interface CodeBlockProps {
  code: string;
  language: string;
  showLineNumbers?: boolean;
  fontSize?: number;
  maxLines?: number;
  className?: string;
}

export function CodeBlock({
  code,
  language,
  showLineNumbers = true,
  fontSize = 14,
  maxLines,
  className = '',
}: CodeBlockProps) {
  const displayCode = useMemo(() => {
    if (!maxLines) return code;
    const lines = code.split('\n');
    return lines.length > maxLines ? lines.slice(0, maxLines).join('\n') : code;
  }, [code, maxLines]);

  const tokens = useMemo(() => tokenizeCode(displayCode, language), [displayCode, language]);
  const lineCount = useMemo(() => displayCode.split('\n').length, [displayCode]);

  const lineNumbers = useMemo(
    () => Array.from({ length: lineCount }, (_, index) => index + 1),
    [lineCount],
  );

  return (
    <div
      className={`overflow-x-auto bg-[#0D111A] ${className}`}
      style={{ fontSize: `${fontSize}px` }}
    >
      <div className="flex min-w-max py-4">
        {showLineNumbers && (
          <div
            aria-hidden="true"
            className="select-none shrink-0 pr-4 pl-4 text-right font-mono tabular-nums text-[#475569] border-r border-white/[0.06]"
            style={{ lineHeight: 1.65 }}
          >
            {lineNumbers.map((num) => (
              <div key={num}>{num}</div>
            ))}
          </div>
        )}
        <pre
          className={`code-editor-layer m-0 flex-1 ${showLineNumbers ? 'pl-5 pr-6' : 'px-5'} text-[#E2E8F0]`}
        >
          <code>{renderTokenNodes(tokens, 'tok')}</code>
        </pre>
      </div>
    </div>
  );
}
