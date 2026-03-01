/**
 * ComponentRenderer — core recursive rendering engine.
 *
 * Takes a ComponentNode tree and renders it into React elements using the
 * component registry. Each node is rendered as its registered React component
 * with props injected, event handlers wired, and state bound from CanvasContext.
 *
 * Architecture:
 *   - Registry lookup determines if type is known or unknown.
 *   - useCanvas() provides shared state and dispatch.
 *   - styleOverridesToCss() converts schema StyleOverrides → CSSProperties.
 *   - buildEventHandlers() converts schema ActionEvents → React handler props.
 *   - renderChildren() provides recursive descent for nested nodes.
 *   - UnknownComponent renders a clear fallback for unregistered types.
 */
import { useMemo } from 'react';
import type { ComponentNode, ComponentType } from '../types';
import { useCanvas } from './CanvasContext';
import { styleOverridesToCss } from './styleUtils';
import { buildEventHandlers } from './eventUtils';
import { isRegistered } from './registry';
import { UnknownComponent } from './components/UnknownComponent';

// Layout
import { ContainerComponent, RowComponent, ColumnComponent, StackComponent, GridComponent, TabsComponent, AccordionComponent } from './components/layout';
// Text
import { TextComponent, HeadingComponent, MarkdownComponent, CodeComponent } from './components/text';
// Data Display
import { TableComponent, ListComponent, KeyValueComponent, TreeComponent, CardComponent, TagComponent, StatComponent } from './components/dataDisplay';
// Charts
import { ChartComponent } from './components/charts';
// Forms
import {
  InputComponent,
  TextareaComponent,
  SelectComponent,
  MultiSelectComponent,
  CheckboxComponent,
  RadioComponent,
  SliderComponent,
  ToggleComponent,
  FileComponent,
  ButtonComponent,
  FormComponent,
} from './components/forms';
// Actions & Feedback
import { ButtonGroupComponent, ConfirmDialogComponent, ToastComponent, InlineEditComponent, ActionMenuComponent } from './components/actions';
// Rich Content
import {
  ProgressComponent,
  BadgeComponent,
  ImageComponent,
  LinkComponent,
  DividerComponent,
  SpacerComponent,
  AlertComponent,
  CalloutComponent,
  EmbedComponent,
} from './components/richContent';
// Meta
import { ConditionalComponent, LoadingComponent, ErrorBoundaryComponent } from './components/meta';

// ============================================================================
// Guard: skip rendering when visible=false
// ============================================================================

function shouldRender(node: ComponentNode): boolean {
  // `visible` defaults to true when not set.
  if (node.visible === false) return false;
  // Boolean condition check (string conditions handled by ConditionalComponent).
  if (typeof node.condition === 'boolean' && !node.condition) return false;
  return true;
}

// ============================================================================
// Core renderer
// ============================================================================

interface ComponentRendererProps {
  node: ComponentNode;
  /** Render depth — used for dev tooling / debugging (not visible to users). */
  depth?: number;
}

export function ComponentRenderer({ node, depth = 0 }: ComponentRendererProps) {
  const { getComponentState, setComponentState, canvasState, dispatch } = useCanvas();

  const componentState = getComponentState(node.id);
  const style = useMemo(() => styleOverridesToCss(node.style), [node.style]);
  const eventHandlers = useMemo(
    () => buildEventHandlers(node.id, node.events, dispatch),
    [node.id, node.events, dispatch],
  );
  // onDispatch: called by form components with (value, error).
  // Stores both value and error in canvas state so form validity can be queried.
  // Also dispatches a 'change' event so external listeners (onEvent) are notified.
  const dispatchHandler = useMemo(
    () => (value: unknown, error: string) => {
      // Merge value + error into component state.
      setComponentState(node.id, { value, error, valid: error === '' });
      // Notify external listeners of the change.
      dispatch({ componentId: node.id, eventType: 'change', value });
    },
    [node.id, setComponentState, dispatch],
  );

  // Skip rendering when explicitly hidden.
  if (!shouldRender(node)) return null;

  // Utility: recursively render a list of child nodes.
  function renderChildren(nodes: ComponentNode[]) {
    return nodes.filter(Boolean).map((child) => (
      <ComponentRenderer key={child.id} node={child} depth={depth + 1} />
    ));
  }

  // Unknown type → clear fallback.
  if (!isRegistered(node.type)) {
    return <UnknownComponent componentType={node.type} componentId={node.id} style={style} />;
  }

  const type = node.type as ComponentType;

  // ============================================================
  // Layout
  // ============================================================
  if (type === 'container') {
    return (
      <ContainerComponent props={node.props as any} style={style} className={node.className} data-component-id={node.id} {...eventHandlers}>
        {node.children && renderChildren(node.children)}
      </ContainerComponent>
    );
  }

  if (type === 'row') {
    return (
      <RowComponent props={node.props as any} style={style} {...eventHandlers}>
        {node.children && renderChildren(node.children)}
      </RowComponent>
    );
  }

  if (type === 'column') {
    return (
      <ColumnComponent props={node.props as any} style={style} {...eventHandlers}>
        {node.children && renderChildren(node.children)}
      </ColumnComponent>
    );
  }

  if (type === 'stack') {
    return (
      <StackComponent props={node.props as any} style={style} {...eventHandlers}>
        {node.children && renderChildren(node.children)}
      </StackComponent>
    );
  }

  if (type === 'grid') {
    return (
      <GridComponent props={node.props as any} style={style} {...eventHandlers}>
        {node.children && renderChildren(node.children)}
      </GridComponent>
    );
  }

  if (type === 'tabs') {
    return (
      <TabsComponent
        id={node.id}
        props={node.props as any}
        style={style}
        renderChildren={renderChildren}
      />
    );
  }

  if (type === 'accordion') {
    return (
      <AccordionComponent
        id={node.id}
        props={node.props as any}
        style={style}
        renderChildren={renderChildren}
      />
    );
  }

  // ============================================================
  // Text
  // ============================================================
  if (type === 'text') {
    return <TextComponent props={node.props as any} style={style} />;
  }

  if (type === 'heading') {
    return <HeadingComponent props={node.props as any} style={style} />;
  }

  if (type === 'markdown') {
    return <MarkdownComponent props={node.props as any} style={style} />;
  }

  if (type === 'code') {
    return <CodeComponent props={node.props as any} style={style} />;
  }

  // ============================================================
  // Data Display
  // ============================================================
  if (type === 'table') {
    const handleSelectionChange = (selectedIds: string[]) => {
      setComponentState(node.id, { selectedIds });
      dispatch({ componentId: node.id, eventType: 'change', value: selectedIds });
    };
    return <TableComponent props={node.props as any} style={style} onSelectionChange={handleSelectionChange} />;
  }

  if (type === 'list') {
    return <ListComponent props={node.props as any} style={style} />;
  }

  if (type === 'key-value') {
    return <KeyValueComponent props={node.props as any} style={style} />;
  }

  if (type === 'tree') {
    return <TreeComponent props={node.props as any} style={style} />;
  }

  if (type === 'card') {
    return (
      <CardComponent props={node.props as any} style={style} onClick={eventHandlers.onClick as any}>
        {node.children && renderChildren(node.children)}
      </CardComponent>
    );
  }

  if (type === 'tag') {
    return <TagComponent props={node.props as any} style={style} onClick={eventHandlers.onClick as any} />;
  }

  if (type === 'stat') {
    return <StatComponent props={node.props as any} style={style} />;
  }

  // ============================================================
  // Charts
  // ============================================================
  if (type === 'chart') {
    return <ChartComponent props={node.props as any} style={style} />;
  }

  // ============================================================
  // Form Fields
  // ============================================================
  if (type === 'input') {
    return (
      <InputComponent
        props={node.props as any}
        style={style}
        componentState={componentState}
        onDispatch={dispatchHandler}
        onFocus={eventHandlers.onFocus as any}
        onBlur={eventHandlers.onBlur as any}
      />
    );
  }

  if (type === 'textarea') {
    return (
      <TextareaComponent
        props={node.props as any}
        style={style}
        componentState={componentState}
        onDispatch={dispatchHandler}
      />
    );
  }

  if (type === 'select') {
    return (
      <SelectComponent
        props={node.props as any}
        style={style}
        componentState={componentState}
        onDispatch={dispatchHandler}
      />
    );
  }

  if (type === 'multiselect') {
    return (
      <MultiSelectComponent
        props={node.props as any}
        style={style}
        componentState={componentState}
        onDispatch={dispatchHandler}
      />
    );
  }

  if (type === 'checkbox') {
    return (
      <CheckboxComponent
        props={node.props as any}
        style={style}
        componentState={componentState}
        onDispatch={dispatchHandler}
      />
    );
  }

  if (type === 'radio') {
    return (
      <RadioComponent
        props={node.props as any}
        style={style}
        componentState={componentState}
        onDispatch={dispatchHandler}
      />
    );
  }

  if (type === 'slider') {
    return (
      <SliderComponent
        props={node.props as any}
        style={style}
        componentState={componentState}
        onDispatch={dispatchHandler}
      />
    );
  }

  if (type === 'toggle') {
    return (
      <ToggleComponent
        props={node.props as any}
        style={style}
        componentState={componentState}
        onDispatch={dispatchHandler}
      />
    );
  }

  if (type === 'file') {
    return (
      <FileComponent
        props={node.props as any}
        style={style}
        componentState={componentState}
        onDispatch={dispatchHandler}
      />
    );
  }

  if (type === 'button') {
    return (
      <ButtonComponent
        props={node.props as any}
        style={style}
        onClick={eventHandlers.onClick as any}
      />
    );
  }

  if (type === 'button-group') {
    return (
      <ButtonGroupComponent
        id={node.id}
        props={node.props as any}
        style={style}
        dispatch={dispatch}
      />
    );
  }

  if (type === 'confirm-dialog') {
    return (
      <ConfirmDialogComponent
        id={node.id}
        props={node.props as any}
        style={style}
        dispatch={dispatch}
      />
    );
  }

  if (type === 'toast') {
    return (
      <ToastComponent
        id={node.id}
        props={node.props as any}
        style={style}
        dispatch={dispatch}
      />
    );
  }

  if (type === 'inline-edit') {
    return (
      <InlineEditComponent
        id={node.id}
        props={node.props as any}
        style={style}
        dispatch={dispatch}
        componentState={componentState}
      />
    );
  }

  if (type === 'action-menu') {
    return (
      <ActionMenuComponent
        id={node.id}
        props={node.props as any}
        style={style}
        dispatch={dispatch}
      />
    );
  }

  if (type === 'form') {
    // Collect all child field values from canvas state on submit and dispatch once.
    const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const formData: Record<string, unknown> = {};
      // Gather values from all child components that have state (form fields).
      if (node.children) {
        for (const child of node.children) {
          const childState = getComponentState(child.id);
          // Use the props.name if available (form field convention), else component id.
          const fieldName = (child.props as Record<string, unknown>)?.name as string ?? child.id;
          if (childState?.value !== undefined) {
            formData[fieldName] = childState.value;
          }
        }
      }
      dispatch({ componentId: node.id, eventType: 'submit', value: formData });
    };
    return (
      <FormComponent
        props={node.props as any}
        style={style}
        onSubmit={handleFormSubmit as any}
      >
        {node.children && renderChildren(node.children)}
      </FormComponent>
    );
  }

  // ============================================================
  // Rich Content
  // ============================================================
  if (type === 'progress') {
    return <ProgressComponent props={node.props as any} style={style} />;
  }

  if (type === 'badge') {
    return <BadgeComponent props={node.props as any} style={style} />;
  }

  if (type === 'image') {
    return <ImageComponent props={node.props as any} style={style} />;
  }

  if (type === 'link') {
    return <LinkComponent props={node.props as any} style={style} />;
  }

  if (type === 'divider') {
    return <DividerComponent props={node.props as any} style={style} />;
  }

  if (type === 'spacer') {
    return <SpacerComponent props={node.props as any} style={style} />;
  }

  if (type === 'alert') {
    return <AlertComponent props={node.props as any} style={style} />;
  }

  if (type === 'callout') {
    return <CalloutComponent props={node.props as any} style={style} />;
  }

  if (type === 'embed') {
    return <EmbedComponent props={node.props as any} style={style} />;
  }

  // ============================================================
  // Meta-Components
  // ============================================================
  if (type === 'conditional') {
    return (
      <ConditionalComponent
        props={node.props as any}
        canvasState={canvasState as any}
        renderChildren={renderChildren}
      />
    );
  }

  if (type === 'loading') {
    return (
      <LoadingComponent
        props={node.props as any}
        style={style}
        renderChildren={renderChildren}
      />
    );
  }

  if (type === 'error-boundary') {
    return (
      <ErrorBoundaryComponent
        props={node.props as any}
        style={style}
        renderChildren={renderChildren}
      />
    );
  }

  // This line is a safety net — TypeScript exhaustiveness won't reach here
  // because isRegistered() above already gated all known types.
  return <UnknownComponent componentType={node.type} componentId={node.id} style={style} />;
}

// ============================================================================
// Canvas root renderer
// ============================================================================

/**
 * CanvasRenderer renders a full CanvasDescriptor's root node.
 * Wrap with <CanvasProvider> to supply state and event dispatch.
 */
interface CanvasRendererProps {
  root: ComponentNode;
}

export function CanvasRenderer({ root }: CanvasRendererProps) {
  return <ComponentRenderer node={root} depth={0} />;
}
