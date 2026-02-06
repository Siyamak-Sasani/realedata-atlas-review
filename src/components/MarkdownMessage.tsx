import { useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface MarkdownMessageProps {
  text: string;
}

export function MarkdownMessage({ text }: MarkdownMessageProps) {
  return (
    <div className="space-y-2">
      {parseMarkdown(text)}
    </div>
  );
}

function parseMarkdown(text: string) {
  const lines = text.split('\n');
  const elements: JSX.Element[] = [];
  let inCodeBlock = false;
  let codeBlockContent: string[] = [];
  let codeBlockLang = '';
  let listItems: string[] = [];
  let key = 0;

  const flushList = () => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`list-${key++}`} className="ml-4 space-y-1">
          {listItems.map((item, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="text-blue-600">•</span>
              <span>{renderInline(item)}</span>
            </li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  const flushCodeBlock = () => {
    if (codeBlockContent.length > 0) {
      elements.push(
        <CodeBlock
          key={`code-${key++}`}
          code={codeBlockContent.join('\n')}
          language={codeBlockLang}
        />
      );
      codeBlockContent = [];
      codeBlockLang = '';
    }
  };

  for (const line of lines) {
    // Code blocks
    if (line.trim().match(/^```(\w+)?/)) {
      if (inCodeBlock) {
        flushCodeBlock();
        inCodeBlock = false;
      } else {
        flushList();
        inCodeBlock = true;
        codeBlockLang = line.trim().replace(/```/, '') || 'text';
      }
      continue;
    }

    if (inCodeBlock) {
      codeBlockContent.push(line);
      continue;
    }

    // Headers
    if (line.startsWith('# ')) {
      flushList();
      elements.push(
        <h1 key={`h1-${key++}`} className="text-2xl font-bold mt-4 mb-2">
          {renderInline(line.slice(2))}
        </h1>
      );
      continue;
    }
    if (line.startsWith('## ')) {
      flushList();
      elements.push(
        <h2 key={`h2-${key++}`} className="text-xl font-bold mt-3 mb-2">
          {renderInline(line.slice(3))}
        </h2>
      );
      continue;
    }
    if (line.startsWith('### ')) {
      flushList();
      elements.push(
        <h3 key={`h3-${key++}`} className="text-lg font-semibold mt-2 mb-1">
          {renderInline(line.slice(4))}
        </h3>
      );
      continue;
    }

    // Lists
    if (line.match(/^[\-\*]\s/)) {
      listItems.push(line.slice(2));
      continue;
    } else {
      flushList();
    }

    // Regular paragraphs
    if (line.trim()) {
      elements.push(
        <p key={`p-${key++}`} className="leading-relaxed">
          {renderInline(line)}
        </p>
      );
    } else {
      elements.push(<div key={`br-${key++}`} className="h-2" />);
    }
  }

  flushList();
  flushCodeBlock();

  return elements;
}

function renderInline(text: string): (string | JSX.Element)[] {
  const elements: (string | JSX.Element)[] = [];
  let remaining = text;
  let key = 0;

  // Links [text](url) - Process FIRST before bold/code
  const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
  let match;
  let lastIndex = 0;

  while ((match = linkRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      // Process the text before the link for bold/code
      elements.push(...processBoldAndCode(text.slice(lastIndex, match.index), key));
    }
    // Create clickable link
    const linkText = match[1];
    const linkUrl = match[2];
    elements.push(
      <a
        key={`link-${key++}`}
        href={linkUrl}
        className="text-indigo-600 hover:text-indigo-800 font-semibold underline"
        onClick={(e) => {
          // Handle internal navigation
          if (linkUrl.startsWith('/')) {
            e.preventDefault();
            window.location.href = linkUrl;
          }
        }}
      >
        {linkText}
      </a>
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    elements.push(...processBoldAndCode(text.slice(lastIndex), key));
  }

  return elements;
}

function processBoldAndCode(text: string, startKey: number): (string | JSX.Element)[] {
  const elements: (string | JSX.Element)[] = [];
  let key = startKey;

  // Bold **text**
  const boldRegex = /\*\*([^*]+)\*\*/g;
  let match;
  let lastIndex = 0;

  while ((match = boldRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      elements.push(text.slice(lastIndex, match.index));
    }
    elements.push(<strong key={`b-${key++}`}>{match[1]}</strong>);
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    elements.push(text.slice(lastIndex));
  }

  // Inline code `text`
  return elements.flatMap((el, i) => {
    if (typeof el === 'string') {
      const parts: (string | JSX.Element)[] = [];
      const codeRegex = /`([^`]+)`/g;
      let codeMatch;
      let codeLastIndex = 0;

      while ((codeMatch = codeRegex.exec(el)) !== null) {
        if (codeMatch.index > codeLastIndex) {
          parts.push(el.slice(codeLastIndex, codeMatch.index));
        }
        parts.push(
          <code
            key={`code-${i}-${key++}`}
            className="bg-gray-700 bg-opacity-20 px-1.5 py-0.5 rounded text-sm font-mono"
          >
            {codeMatch[1]}
          </code>
        );
        codeLastIndex = codeMatch.index + codeMatch[0].length;
      }

      if (codeLastIndex < el.length) {
        parts.push(el.slice(codeLastIndex));
      }

      return parts.length > 0 ? parts : [el];
    }
    return [el];
  });
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const Highlighter = SyntaxHighlighter as any;

  return (
    <div className="relative group my-2">
      <div className="flex items-center justify-between bg-gray-800 text-gray-300 px-3 py-1 rounded-t text-xs">
        <span className="font-mono">{language}</span>
        <button
          onClick={copyToClipboard}
          className="px-2 py-1 bg-gray-700 hover:bg-gray-600 rounded text-xs transition"
        >
          {copied ? '✓ Copied' : '📋 Copy'}
        </button>
      </div>
      <Highlighter
        language={language || 'text'}
        style={vscDarkPlus}
        customStyle={{ 
          margin: 0, 
          borderTopLeftRadius: 0, 
          borderTopRightRadius: 0,
          borderBottomLeftRadius: '0.375rem',
          borderBottomRightRadius: '0.375rem'
        }}
      >
        {code}
      </Highlighter>
    </div>
  );
}
