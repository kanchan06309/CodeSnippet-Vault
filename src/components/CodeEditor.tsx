import { useMemo, useRef, type KeyboardEvent, type ReactNode } from 'react';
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

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: string;
  fontSize?: number;
  tabSize?: number;
  placeholder?: string;
  hasError?: boolean;
}

export function CodeEditor({
  value,
  onChange,
  language,
  fontSize = 14,
  tabSize = 2,
  placeholder = 'Paste or write your code snippet here...',
  hasError = false,
}: CodeEditorProps) {
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const tokens = useMemo(() => tokenizeCode(value || '', language), [value, language]);
  const lineCount = useMemo(() => Math.max(12, value.split('\n').length), [value]);

  const handleScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Tab') {
      event.preventDefault();
      const target = event.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const spaces = ' '.repeat(tabSize);
      const nextValue = value.slice(0, start) + spaces + value.slice(end);
      onChange(nextValue);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + spaces.length;
          textareaRef.current.selectionEnd = start + spaces.length;
        }
      });
    }
  };

  const lineNumbers = useMemo(
    () => Array.from({ length: lineCount }, (_, index) => index + 1),
    [lineCount],
  );

  return (
    <div
      className={`relative flex overflow-hidden rounded-xl border bg-[#0D111A] transition-colors ${
        hasError
          ? 'border-rose-500/60 focus-within:border-rose-400'
          : 'border-white/[0.1] focus-within:border-[#3B82F6]/70'
      }`}
      style={{ height: '380px', fontSize: `${fontSize}px` }}
    >
      {/* Line numbers gutter */}
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="w-12 shrink-0 overflow-hidden select-none border-r border-white/[0.06] bg-[#0B0F17] py-4 pr-3 text-right font-mono tabular-nums text-[#475569]"
        style={{ lineHeight: 1.65 }}
      >
        {lineNumbers.map((num) => (
          <div key={num}>{num}</div>
        ))}
      </div>

      {/* Layered highlighted pre + transparent editable textarea */}
      <div className="relative flex-1 overflow-hidden">
        <pre
          ref={preRef}
          aria-hidden="true"
          className="code-editor-layer pointer-events-none absolute inset-0 m-0 overflow-hidden p-4 text-[#E2E8F0]"
          style={{ tabSize }}
        >
          <code>
            {renderTokenNodes(tokens, 'ed')}
            {value.endsWith('\n') ? '\n' : ''}
          </code>
        </pre>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          placeholder={placeholder}
          aria-label="Code snippet editor"
          className="code-editor-layer relative z-10 h-full w-full resize-none overflow-auto bg-transparent p-4 text-transparent caret-[#F8FAFC] placeholder:text-[#475569] focus:outline-none"
          style={{ tabSize }}
        />
      </div>
    </div>
  );
}
