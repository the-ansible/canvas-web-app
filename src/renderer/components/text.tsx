/**
 * Text component implementations: text, heading, markdown, code
 */
import { useState, type CSSProperties } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import type { TextProps, HeadingProps, MarkdownProps, CodeProps } from '../../types';
import { colors, fontSize, fontWeight as fw, lineHeight as lh, radius, spacing, headingSize, textVariantSize } from '../../theme';

// ============================================================================
// Text
// ============================================================================

interface TextComponentProps {
  props: TextProps;
  style?: CSSProperties;
}

export function TextComponent({ props, style }: TextComponentProps) {
  const { content, variant = 'body1', weight = 'normal', truncate, maxLines } = props;

  const fontWeightMap: Record<string, number> = {
    normal: fw.normal,
    medium: fw.medium,
    semibold: fw.semibold,
    bold: fw.bold,
  };

  const css: CSSProperties = {
    fontSize: textVariantSize[variant],
    fontWeight: fontWeightMap[weight],
    lineHeight: lh.normal,
    margin: 0,
    ...(truncate
      ? maxLines && maxLines > 1
        ? {
            display: '-webkit-box',
            WebkitLineClamp: maxLines,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }
        : {
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }
      : {}),
    ...style,
  };

  return <p style={css}>{content}</p>;
}

// ============================================================================
// Heading
// ============================================================================

interface HeadingComponentProps {
  props: HeadingProps;
  style?: CSSProperties;
}

export function HeadingComponent({ props, style }: HeadingComponentProps) {
  const { content, level } = props;
  const Tag = `h${level}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

  const css: CSSProperties = {
    margin: `0 0 ${spacing[2]}`,
    fontSize: headingSize[level],
    fontWeight: fw.bold,
    lineHeight: lh.tight,
    letterSpacing: level <= 2 ? '-0.01em' : undefined,
    color: colors.text.primary,
    ...style,
  };

  return <Tag style={css}>{content}</Tag>;
}

// ============================================================================
// Markdown
// ============================================================================

interface MarkdownComponentProps {
  props: MarkdownProps;
  style?: CSSProperties;
}

export function MarkdownComponent({ props, style }: MarkdownComponentProps) {
  const { content, linkTarget = '_blank' } = props;

  return (
    <div style={{ lineHeight: lh.relaxed, ...style }} className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target={linkTarget} rel={linkTarget === '_blank' ? 'noopener noreferrer' : undefined}>
              {children}
            </a>
          ),
          code: ({ className, children, ...rest }) => {
            const match = /language-(\w+)/.exec(className || '');
            const codeString = String(children).replace(/\n$/, '');
            if (match) {
              return (
                <SyntaxHighlighter
                  style={vscDarkPlus}
                  language={match[1]}
                  PreTag="div"
                >
                  {codeString}
                </SyntaxHighlighter>
              );
            }
            return (
              <code className={className} style={{ background: colors.bg.tertiary, padding: `2px ${spacing[2]}`, borderRadius: radius.sm, fontSize: '0.9em' }} {...rest}>
                {children}
              </code>
            );
          },
          table: ({ children }) => (
            <table style={{ borderCollapse: 'collapse', width: '100%', margin: `${spacing[2]} 0` }}>{children}</table>
          ),
          th: ({ children }) => (
            <th style={{ border: `1px solid ${colors.border.light}`, padding: spacing[2], textAlign: 'left', fontWeight: fw.semibold, background: colors.bg.secondary }}>{children}</th>
          ),
          td: ({ children }) => (
            <td style={{ border: `1px solid ${colors.border.light}`, padding: spacing[2] }}>{children}</td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

// ============================================================================
// Code
// ============================================================================

interface CodeComponentProps {
  props: CodeProps;
  style?: CSSProperties;
}

export function CodeComponent({ props, style }: CodeComponentProps) {
  const { content, language, lineNumbers, copyable, maxHeight } = props;
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard?.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const wrapperStyle: CSSProperties = {
    position: 'relative',
    maxHeight: maxHeight !== undefined ? (typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight) : undefined,
    overflow: maxHeight !== undefined ? 'auto' : undefined,
    ...style,
  };

  return (
    <div style={wrapperStyle} data-testid="code-block">
      {copyable && (
        <button
          onClick={handleCopy}
          style={{
            position: 'absolute',
            top: spacing[2],
            right: spacing[2],
            background: colors.text.secondary,
            color: '#fff',
            border: 'none',
            borderRadius: radius.sm,
            padding: `${spacing[1]} ${spacing[2]}`,
            cursor: 'pointer',
            fontSize: fontSize.sm,
            zIndex: 1,
          }}
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
      )}
      <SyntaxHighlighter
        language={language || 'text'}
        style={vscDarkPlus}
        showLineNumbers={lineNumbers}
        customStyle={{ margin: 0, borderRadius: radius.sm, fontSize: fontSize.sm }}
      >
        {content}
      </SyntaxHighlighter>
    </div>
  );
}
