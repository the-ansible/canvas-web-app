/**
 * Rich Content Component tests
 *
 * Success criteria:
 *   ✅ Markdown renders standard GFM syntax (tables, strikethrough, task lists)
 *   ✅ Code blocks highlight common languages (JS, Python, JSON, bash)
 *   ✅ Images load and respect size constraints
 *   ✅ Alerts display with appropriate styling per variant (info, warning, error, success)
 *   ✅ Callouts render with title, content, icon, and variant
 *   ✅ Embeds render iframes with sandbox and sizing
 *   ✅ Text renders with typography variants
 *   ✅ Headings render at correct levels
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ComponentRenderer } from '../ComponentRenderer';
import { CanvasProvider } from '../CanvasContext';
import type { ComponentNode } from '../../types';

// ============================================================================
// Test helpers
// ============================================================================

function renderWithCanvas(node: ComponentNode, onEvent?: (event: any) => void) {
  return render(
    <CanvasProvider onEvent={onEvent}>
      <ComponentRenderer node={node} />
    </CanvasProvider>,
  );
}

// ============================================================================
// 1. Markdown — GFM rendering
// ============================================================================

describe('Markdown component', () => {
  it('renders basic markdown content', () => {
    const node: ComponentNode = {
      id: 'md-1',
      type: 'markdown',
      props: { content: '# Hello World\n\nThis is a paragraph.' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Hello World')).toBeTruthy();
    expect(screen.getByText('This is a paragraph.')).toBeTruthy();
  });

  it('renders GFM tables', () => {
    const node: ComponentNode = {
      id: 'md-2',
      type: 'markdown',
      props: {
        content: '| Name | Value |\n|------|-------|\n| Foo  | 42    |\n| Bar  | 99    |',
      },
    };
    const { container } = renderWithCanvas(node);
    const table = container.querySelector('table');
    expect(table).toBeTruthy();
    expect(screen.getByText('Foo')).toBeTruthy();
    expect(screen.getByText('42')).toBeTruthy();
  });

  it('renders GFM strikethrough', () => {
    const node: ComponentNode = {
      id: 'md-3',
      type: 'markdown',
      props: { content: '~~deleted text~~' },
    };
    const { container } = renderWithCanvas(node);
    const del = container.querySelector('del');
    expect(del).toBeTruthy();
    expect(del!.textContent).toBe('deleted text');
  });

  it('renders GFM task lists', () => {
    const node: ComponentNode = {
      id: 'md-4',
      type: 'markdown',
      props: { content: '- [x] Done\n- [ ] Not done' },
    };
    const { container } = renderWithCanvas(node);
    const checkboxes = container.querySelectorAll('input[type="checkbox"]');
    expect(checkboxes.length).toBe(2);
    expect((checkboxes[0] as HTMLInputElement).checked).toBe(true);
    expect((checkboxes[1] as HTMLInputElement).checked).toBe(false);
  });

  it('renders links with correct target', () => {
    const node: ComponentNode = {
      id: 'md-5',
      type: 'markdown',
      props: { content: '[Click me](https://example.com)', linkTarget: '_blank' },
    };
    renderWithCanvas(node);
    const link = screen.getByText('Click me');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toContain('noopener');
  });

  it('renders inline code without syntax highlighting', () => {
    const node: ComponentNode = {
      id: 'md-6',
      type: 'markdown',
      props: { content: 'Use `console.log()` to debug.' },
    };
    const { container } = renderWithCanvas(node);
    const code = container.querySelector('code');
    expect(code).toBeTruthy();
    expect(code!.textContent).toContain('console.log()');
  });

  it('renders bold and italic text', () => {
    const node: ComponentNode = {
      id: 'md-7',
      type: 'markdown',
      props: { content: '**bold** and *italic*' },
    };
    const { container } = renderWithCanvas(node);
    expect(container.querySelector('strong')!.textContent).toBe('bold');
    expect(container.querySelector('em')!.textContent).toBe('italic');
  });
});

// ============================================================================
// 2. Code — Syntax Highlighting
// ============================================================================

describe('Code component', () => {
  it('renders code content', () => {
    const node: ComponentNode = {
      id: 'code-1',
      type: 'code',
      props: { content: 'console.log("hello");', language: 'javascript' },
    };
    renderWithCanvas(node);
    expect(screen.getByText(/console/)).toBeTruthy();
  });

  it('renders with JavaScript language', () => {
    const node: ComponentNode = {
      id: 'code-2',
      type: 'code',
      props: { content: 'const x = 42;', language: 'javascript' },
    };
    const { container } = renderWithCanvas(node);
    // SyntaxHighlighter renders with language class
    const pre = container.querySelector('pre');
    expect(pre).toBeTruthy();
  });

  it('renders with Python language', () => {
    const node: ComponentNode = {
      id: 'code-3',
      type: 'code',
      props: { content: 'def hello():\n    print("hi")', language: 'python' },
    };
    const { container } = renderWithCanvas(node);
    expect(container.querySelector('pre')).toBeTruthy();
    expect(screen.getByText(/hello/)).toBeTruthy();
  });

  it('renders with JSON language', () => {
    const node: ComponentNode = {
      id: 'code-4',
      type: 'code',
      props: { content: '{"key": "value"}', language: 'json' },
    };
    renderWithCanvas(node);
    expect(screen.getByText(/key/)).toBeTruthy();
  });

  it('renders with bash language', () => {
    const node: ComponentNode = {
      id: 'code-5',
      type: 'code',
      props: { content: 'echo "hello world"', language: 'bash' },
    };
    renderWithCanvas(node);
    expect(screen.getByText(/echo/)).toBeTruthy();
  });

  it('shows copy button when copyable is true', () => {
    const node: ComponentNode = {
      id: 'code-6',
      type: 'code',
      props: { content: 'test', language: 'text', copyable: true },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Copy')).toBeTruthy();
  });

  it('does not show copy button when copyable is false', () => {
    const node: ComponentNode = {
      id: 'code-7',
      type: 'code',
      props: { content: 'test', language: 'text' },
    };
    renderWithCanvas(node);
    expect(screen.queryByText('Copy')).toBeNull();
  });

  it('shows line numbers when lineNumbers is true', () => {
    const node: ComponentNode = {
      id: 'code-8',
      type: 'code',
      props: { content: 'line1\nline2\nline3', language: 'text', lineNumbers: true },
    };
    const { container } = renderWithCanvas(node);
    // react-syntax-highlighter adds line number elements
    const lineNumbers = container.querySelectorAll('.linenumber, .react-syntax-highlighter-line-number');
    expect(lineNumbers.length).toBeGreaterThan(0);
  });

  it('respects maxHeight constraint', () => {
    const node: ComponentNode = {
      id: 'code-9',
      type: 'code',
      props: { content: 'test', language: 'text', maxHeight: 200 },
    };
    const { container } = renderWithCanvas(node);
    const wrapper = container.querySelector('[data-testid="code-block"]');
    expect(wrapper).toBeTruthy();
    expect(wrapper!.getAttribute('style')).toContain('max-height');
  });
});

// ============================================================================
// 3. Image
// ============================================================================

describe('Image component', () => {
  it('renders an image with src and alt', () => {
    const node: ComponentNode = {
      id: 'img-1',
      type: 'image',
      props: { src: 'https://example.com/pic.png', alt: 'Test image' },
    };
    renderWithCanvas(node);
    const img = screen.getByAltText('Test image') as HTMLImageElement;
    expect(img.src).toContain('example.com/pic.png');
  });

  it('respects width and height constraints', () => {
    const node: ComponentNode = {
      id: 'img-2',
      type: 'image',
      props: { src: 'https://example.com/pic.png', alt: 'Sized', width: 300, height: 200 },
    };
    renderWithCanvas(node);
    const img = screen.getByAltText('Sized') as HTMLImageElement;
    expect(img.style.width).toBe('300px');
    expect(img.style.height).toBe('200px');
  });

  it('defaults to lazy loading', () => {
    const node: ComponentNode = {
      id: 'img-3',
      type: 'image',
      props: { src: 'https://example.com/pic.png', alt: 'Lazy' },
    };
    renderWithCanvas(node);
    const img = screen.getByAltText('Lazy') as HTMLImageElement;
    expect(img.getAttribute('loading')).toBe('lazy');
  });

  it('supports objectFit contain', () => {
    const node: ComponentNode = {
      id: 'img-4',
      type: 'image',
      props: { src: 'https://example.com/pic.png', alt: 'Contain', objectFit: 'contain' },
    };
    renderWithCanvas(node);
    const img = screen.getByAltText('Contain') as HTMLImageElement;
    expect(img.style.objectFit).toBe('contain');
  });

  it('defaults width to 100% when not specified', () => {
    const node: ComponentNode = {
      id: 'img-5',
      type: 'image',
      props: { src: 'https://example.com/pic.png', alt: 'Full width' },
    };
    renderWithCanvas(node);
    const img = screen.getByAltText('Full width') as HTMLImageElement;
    expect(img.style.width).toBe('100%');
  });

  it('supports string size values', () => {
    const node: ComponentNode = {
      id: 'img-6',
      type: 'image',
      props: { src: 'https://example.com/pic.png', alt: 'Pct', width: '50%', height: '10rem' },
    };
    renderWithCanvas(node);
    const img = screen.getByAltText('Pct') as HTMLImageElement;
    expect(img.style.width).toBe('50%');
    expect(img.style.height).toBe('10rem');
  });
});

// ============================================================================
// 4. Alert
// ============================================================================

describe('Alert component', () => {
  it('renders info variant with correct styling', () => {
    const node: ComponentNode = {
      id: 'alert-1',
      type: 'alert',
      props: { content: 'Informational message', variant: 'info' },
    };
    renderWithCanvas(node);
    const alert = screen.getByRole('alert');
    expect(alert).toBeTruthy();
    expect(alert.getAttribute('data-variant')).toBe('info');
    expect(screen.getByText('Informational message')).toBeTruthy();
  });

  it('renders warning variant', () => {
    const node: ComponentNode = {
      id: 'alert-2',
      type: 'alert',
      props: { content: 'Be careful', variant: 'warning' },
    };
    renderWithCanvas(node);
    const alert = screen.getByRole('alert');
    expect(alert.getAttribute('data-variant')).toBe('warning');
  });

  it('renders error variant', () => {
    const node: ComponentNode = {
      id: 'alert-3',
      type: 'alert',
      props: { content: 'Something broke', variant: 'error' },
    };
    renderWithCanvas(node);
    expect(screen.getByRole('alert').getAttribute('data-variant')).toBe('error');
  });

  it('renders success variant', () => {
    const node: ComponentNode = {
      id: 'alert-4',
      type: 'alert',
      props: { content: 'All good', variant: 'success' },
    };
    renderWithCanvas(node);
    expect(screen.getByRole('alert').getAttribute('data-variant')).toBe('success');
  });

  it('renders with title', () => {
    const node: ComponentNode = {
      id: 'alert-5',
      type: 'alert',
      props: { content: 'Details here', title: 'Alert Title', variant: 'info' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Alert Title')).toBeTruthy();
    expect(screen.getByText('Details here')).toBeTruthy();
  });

  it('can be dismissed when dismissible', () => {
    const node: ComponentNode = {
      id: 'alert-6',
      type: 'alert',
      props: { content: 'Dismissible alert', variant: 'info', dismissible: true },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Dismissible alert')).toBeTruthy();

    const dismissBtn = screen.getByLabelText('Dismiss alert');
    fireEvent.click(dismissBtn);
    expect(screen.queryByText('Dismissible alert')).toBeNull();
  });

  it('does not show dismiss button when not dismissible', () => {
    const node: ComponentNode = {
      id: 'alert-7',
      type: 'alert',
      props: { content: 'Permanent alert', variant: 'error' },
    };
    renderWithCanvas(node);
    expect(screen.queryByLabelText('Dismiss alert')).toBeNull();
  });

  it('has distinct background colors per variant', () => {
    const variants = ['info', 'warning', 'error', 'success'] as const;
    const bgColors: string[] = [];

    for (const variant of variants) {
      const { container, unmount } = renderWithCanvas({
        id: `alert-color-${variant}`,
        type: 'alert',
        props: { content: `${variant} msg`, variant },
      });
      const alert = container.querySelector('[role="alert"]') as HTMLElement;
      bgColors.push(alert.style.backgroundColor);
      unmount();
    }

    // All four should have distinct background colors
    const unique = new Set(bgColors);
    expect(unique.size).toBe(4);
  });
});

// ============================================================================
// 5. Callout
// ============================================================================

describe('Callout component', () => {
  it('renders with content and default variant', () => {
    const node: ComponentNode = {
      id: 'callout-1',
      type: 'callout',
      props: { content: 'Important note here' },
    };
    renderWithCanvas(node);
    const callout = screen.getByTestId('callout');
    expect(callout).toBeTruthy();
    expect(callout.getAttribute('data-variant')).toBe('note');
    expect(screen.getByText('Important note here')).toBeTruthy();
  });

  it('renders with title', () => {
    const node: ComponentNode = {
      id: 'callout-2',
      type: 'callout',
      props: { content: 'Body text', title: 'Callout Title', variant: 'info' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('Callout Title')).toBeTruthy();
    expect(screen.getByText('Body text')).toBeTruthy();
  });

  it('renders all variant types', () => {
    const variants = ['info', 'warning', 'error', 'success', 'note'] as const;
    for (const variant of variants) {
      const { container, unmount } = renderWithCanvas({
        id: `callout-v-${variant}`,
        type: 'callout',
        props: { content: `${variant} callout`, variant },
      });
      const callout = container.querySelector('[data-testid="callout"]');
      expect(callout!.getAttribute('data-variant')).toBe(variant);
      unmount();
    }
  });

  it('uses custom icon when provided', () => {
    const node: ComponentNode = {
      id: 'callout-3',
      type: 'callout',
      props: { content: 'Custom icon', icon: '🔥' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('🔥')).toBeTruthy();
  });

  it('uses default icon when none provided', () => {
    const node: ComponentNode = {
      id: 'callout-4',
      type: 'callout',
      props: { content: 'Default icon', variant: 'info' },
    };
    renderWithCanvas(node);
    expect(screen.getByText('ℹ')).toBeTruthy();
  });
});

// ============================================================================
// 6. Embed
// ============================================================================

describe('Embed component', () => {
  it('renders an iframe with correct src', () => {
    const node: ComponentNode = {
      id: 'embed-1',
      type: 'embed',
      props: { src: 'https://example.com/embed' },
    };
    renderWithCanvas(node);
    const iframe = screen.getByTestId('embed') as HTMLIFrameElement;
    expect(iframe.src).toContain('example.com/embed');
  });

  it('sets title for accessibility', () => {
    const node: ComponentNode = {
      id: 'embed-2',
      type: 'embed',
      props: { src: 'https://example.com', title: 'My Embed' },
    };
    renderWithCanvas(node);
    const iframe = screen.getByTitle('My Embed') as HTMLIFrameElement;
    expect(iframe).toBeTruthy();
  });

  it('uses default title when none provided', () => {
    const node: ComponentNode = {
      id: 'embed-3',
      type: 'embed',
      props: { src: 'https://example.com' },
    };
    renderWithCanvas(node);
    const iframe = screen.getByTitle('Embedded content') as HTMLIFrameElement;
    expect(iframe).toBeTruthy();
  });

  it('respects width and height', () => {
    const node: ComponentNode = {
      id: 'embed-4',
      type: 'embed',
      props: { src: 'https://example.com', width: 800, height: 600 },
    };
    renderWithCanvas(node);
    const iframe = screen.getByTestId('embed') as HTMLIFrameElement;
    expect(iframe.style.width).toBe('800px');
    expect(iframe.style.height).toBe('600px');
  });

  it('defaults to 100% width and 400px height', () => {
    const node: ComponentNode = {
      id: 'embed-5',
      type: 'embed',
      props: { src: 'https://example.com' },
    };
    renderWithCanvas(node);
    const iframe = screen.getByTestId('embed') as HTMLIFrameElement;
    expect(iframe.style.width).toBe('100%');
    expect(iframe.style.height).toBe('400px');
  });

  it('applies sandbox attribute', () => {
    const node: ComponentNode = {
      id: 'embed-6',
      type: 'embed',
      props: { src: 'https://example.com', sandbox: 'allow-scripts' },
    };
    renderWithCanvas(node);
    const iframe = screen.getByTestId('embed') as HTMLIFrameElement;
    expect(iframe.getAttribute('sandbox')).toContain('allow-scripts');
  });

  it('applies default sandbox when not specified', () => {
    const node: ComponentNode = {
      id: 'embed-7',
      type: 'embed',
      props: { src: 'https://example.com' },
    };
    renderWithCanvas(node);
    const iframe = screen.getByTestId('embed') as HTMLIFrameElement;
    const sandbox = iframe.getAttribute('sandbox')!;
    expect(sandbox).toContain('allow-scripts');
    expect(sandbox).toContain('allow-same-origin');
  });
});

// ============================================================================
// 7. Text (typography variants)
// ============================================================================

describe('Text component', () => {
  it('renders body1 variant by default', () => {
    const node: ComponentNode = {
      id: 'text-1',
      type: 'text',
      props: { content: 'Body text' },
    };
    const { container } = renderWithCanvas(node);
    const p = container.querySelector('p')!;
    expect(p.textContent).toBe('Body text');
    expect(p.style.fontSize).toBe('16px');
  });

  it('renders body2 variant', () => {
    const node: ComponentNode = {
      id: 'text-2',
      type: 'text',
      props: { content: 'Smaller text', variant: 'body2' },
    };
    const { container } = renderWithCanvas(node);
    expect(container.querySelector('p')!.style.fontSize).toBe('14px');
  });

  it('renders caption variant', () => {
    const node: ComponentNode = {
      id: 'text-3',
      type: 'text',
      props: { content: 'Caption', variant: 'caption' },
    };
    const { container } = renderWithCanvas(node);
    expect(container.querySelector('p')!.style.fontSize).toBe('12px');
  });

  it('renders overline variant', () => {
    const node: ComponentNode = {
      id: 'text-4',
      type: 'text',
      props: { content: 'Overline', variant: 'overline' },
    };
    const { container } = renderWithCanvas(node);
    expect(container.querySelector('p')!.style.fontSize).toBe('11px');
  });

  it('applies font weight', () => {
    const node: ComponentNode = {
      id: 'text-5',
      type: 'text',
      props: { content: 'Bold text', weight: 'bold' },
    };
    const { container } = renderWithCanvas(node);
    expect(container.querySelector('p')!.style.fontWeight).toBe('700');
  });

  it('truncates with ellipsis when truncate is true', () => {
    const node: ComponentNode = {
      id: 'text-6',
      type: 'text',
      props: { content: 'Long text', truncate: true },
    };
    const { container } = renderWithCanvas(node);
    const p = container.querySelector('p')!;
    expect(p.style.overflow).toBe('hidden');
    expect(p.style.textOverflow).toBe('ellipsis');
  });

  it('supports multiline truncation with maxLines', () => {
    const node: ComponentNode = {
      id: 'text-7',
      type: 'text',
      props: { content: 'Multi-line text', truncate: true, maxLines: 3 },
    };
    const { container } = renderWithCanvas(node);
    const p = container.querySelector('p')!;
    expect(p.style.webkitLineClamp).toBe('3');
  });
});

// ============================================================================
// 8. Heading
// ============================================================================

describe('Heading component', () => {
  it('renders h1', () => {
    const node: ComponentNode = {
      id: 'h-1',
      type: 'heading',
      props: { content: 'Title', level: 1 },
    };
    const { container } = renderWithCanvas(node);
    const h1 = container.querySelector('h1');
    expect(h1).toBeTruthy();
    expect(h1!.textContent).toBe('Title');
  });

  it('renders h2', () => {
    const node: ComponentNode = {
      id: 'h-2',
      type: 'heading',
      props: { content: 'Subtitle', level: 2 },
    };
    const { container } = renderWithCanvas(node);
    expect(container.querySelector('h2')).toBeTruthy();
  });

  it('renders h3 through h6', () => {
    for (const level of [3, 4, 5, 6] as const) {
      const { container, unmount } = renderWithCanvas({
        id: `h-${level}`,
        type: 'heading',
        props: { content: `Level ${level}`, level },
      });
      expect(container.querySelector(`h${level}`)).toBeTruthy();
      unmount();
    }
  });

  it('applies correct font sizes per level', () => {
    const sizes: Record<number, string> = { 1: '30px', 2: '24px', 3: '20px' };
    for (const [level, size] of Object.entries(sizes)) {
      const { container, unmount } = renderWithCanvas({
        id: `h-size-${level}`,
        type: 'heading',
        props: { content: `H${level}`, level: Number(level) as 1 | 2 | 3 },
      });
      const heading = container.querySelector(`h${level}`)!;
      expect(heading.style.fontSize).toBe(size);
      unmount();
    }
  });
});
