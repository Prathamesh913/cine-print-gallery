'use client';

import {
  createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState,
  type ComponentPropsWithRef, type Ref, type RefObject,
} from 'react';
import { Drawer } from '@base-ui/react/drawer';
import { drawerPath } from './drawer-geometry.js';
import { useDrawerMotion } from './use-drawer-motion.js';
import { useDrawerEnvironment } from './provider.js';

type StatefulClass<State> = string | ((state: State) => string | undefined) | undefined;
function withClass<State>(base: string, className: StatefulClass<State>): StatefulClass<State> {
  return typeof className === 'function'
    ? state => [base, className(state)].filter(Boolean).join(' ')
    : [base, className].filter(Boolean).join(' ');
}

function useElementRef<ElementType extends HTMLElement>(ref: Ref<ElementType> | undefined) {
  const element = useRef<ElementType | null>(null);
  const register = useCallback((node: ElementType | null) => {
    element.current = node;
    if (typeof ref === 'function') {
      const cleanup = ref(node);
      if (typeof cleanup === 'function') return () => {
        element.current = null;
        cleanup();
      };
    } else if (ref) ref.current = node;
  }, [ref]);
  return [element, register] as const;
}

interface RootContextValue {
  open: boolean;
  modal: Drawer.Root.Props['modal'];
  openRef: RefObject<boolean>;
  actions: RefObject<Drawer.Root.Actions | null>;
  springMotion: boolean;
  hasSnapPoints: boolean;
  screenAligned: boolean;
  reopen: () => void;
  springOpenComplete: () => void;
}

const RootContext = createContext<RootContextValue | null>(null);
function useRoot() {
  const context = useContext(RootContext);
  if (!context) throw new Error('Rounded Drawer parts must be inside RoundedDrawer.');
  return context;
}

export type RoundedDrawerProps<Payload = unknown> = Drawer.Root.Props<Payload>;

export function RoundedDrawer<Payload = unknown>({
  open: controlledOpen, defaultOpen = false, onOpenChange, onOpenChangeComplete,
  actionsRef, handle, modal = true, swipeDirection = 'down', snapPoints, children, ...props
}: RoundedDrawerProps<Payload>) {
  const env = useDrawerEnvironment();
  const [internalOpen, setOpen] = useState(defaultOpen);
  const open = controlledOpen ?? internalOpen;
  const openRef = useRef(open);
  openRef.current = open;
  const hasSnapPoints = !!snapPoints?.length && (swipeDirection === 'down' || swipeDirection === 'up');
  const springMotion = swipeDirection === 'down' && !hasSnapPoints;
  const screenAligned = springMotion && !!env?.underToolbar;
  const internalActions = useRef<Drawer.Root.Actions>(null);
  const actions = actionsRef ?? internalActions;
  const [internalHandle] = useState(() => Drawer.createHandle<Payload>());
  const activeHandle = handle ?? internalHandle;
  const lastTrigger = useRef<string | null>(null);
  const previousOpen = useRef(open);
  const closeRequested = useRef(false);
  const externalClose = useRef(false);
  const openCompleted = useRef(false);
  const completeRef = useRef(onOpenChangeComplete);
  completeRef.current = onOpenChangeComplete;
  if (!open) openCompleted.current = false;

  const reopen = useCallback(() => activeHandle.open(lastTrigger.current), [activeHandle]);
  const springOpenComplete = useCallback(() => {
    if (openRef.current && !openCompleted.current) {
      openCompleted.current = true;
      completeRef.current?.(true);
    }
  }, []);

  useLayoutEffect(() => {
    // A controlled close may bypass Base UI's event. Request its manual
    // unmount lifecycle before the passive transition completion runs.
    if (springMotion && previousOpen.current && !open && !closeRequested.current) {
      externalClose.current = true;
      try { actions.current?.close(); }
      finally { externalClose.current = false; }
    }
    previousOpen.current = open;
    closeRequested.current = false;
  }, [open, actions, springMotion]);

  function changeOpen(next: boolean, details: Drawer.Root.ChangeEventDetails) {
    if (!externalClose.current) onOpenChange?.(next, details);
    if (details.isCanceled) return;
    if (next && details.trigger?.id) lastTrigger.current = details.trigger.id;
    if (!next && springMotion) {
      details.preventUnmountOnClose();
      closeRequested.current = true;
    }
    if (controlledOpen === undefined) setOpen(next);
  }

  return <RootContext.Provider value={{
    open, modal, openRef, actions, springMotion, hasSnapPoints, screenAligned, reopen, springOpenComplete,
  }}>
    <Drawer.Root {...props} handle={activeHandle} open={open} actionsRef={actions} modal={modal}
      swipeDirection={swipeDirection} snapPoints={snapPoints} onOpenChange={changeOpen}
      onOpenChangeComplete={next => {
        if (!springMotion || !next) onOpenChangeComplete?.(next);
      }}>
      {children}
    </Drawer.Root>
  </RootContext.Provider>;
}

function useNativeHaptics(enabled: boolean) {
  const [native, setNative] = useState(false);
  useLayoutEffect(() => {
    if (enabled) setNative(/iPhone|iPod/.test(navigator.userAgent));
  }, [enabled]);
  return enabled && native;
}

function vibrate() {
  if (typeof navigator.vibrate === 'function') navigator.vibrate(10);
}

export type RoundedDrawerTriggerProps<Payload = unknown> = Drawer.Trigger.Props<Payload> &
  React.RefAttributes<HTMLElement> & { haptics?: boolean };

export function RoundedDrawerTrigger<Payload = unknown>({
  haptics = false, className, children, render, onClick, ...props
}: RoundedDrawerTriggerProps<Payload>) {
  const native = useNativeHaptics(haptics);
  if (native && !render) {
    return <Drawer.Trigger {...props} nativeButton={false}
      aria-label={props['aria-label'] ?? (typeof children === 'string' ? children : undefined)}
      render={(elementProps, state) => (
        <span className={withClass('rd-haptic-switch', typeof className === 'function' ? className(state) : className) as string}>
          <span aria-hidden="true">{children}</span>
          <input {...elementProps} type="checkbox" {...{switch: ''}} checked={state.open} onChange={() => {}}/>
        </span>
      )} onClick={onClick}/>;
  }
  return <Drawer.Trigger {...props} className={className} render={render} onClick={event => {
    onClick?.(event);
    if (haptics && !event.defaultPrevented && !event.baseUIHandlerPrevented) vibrate();
  }}>{children}</Drawer.Trigger>;
}

export type RoundedDrawerCloseProps = Drawer.Close.Props & {
  haptics?: boolean;
  /** Position this close control in Duo's right toolbar rail when available. */
  sideRail?: boolean;
};

export function RoundedDrawerClose({
  haptics = false, sideRail = false, className, children, render, onClick, ref, ...props
}: RoundedDrawerCloseProps) {
  const root = useRoot();
  const env = useDrawerEnvironment();
  const native = useNativeHaptics(haptics);
  const rail = sideRail && root.screenAligned && !!env && env.duoToolbarRail > 0 && !env.duoMirroredCover;
  const [button, register] = useElementRef(ref);
  useEffect(() => {
    if (!root.open || !rail) return;
    const closeInRail = (event: MouseEvent) => {
      const element = button.current;
      if (!element || !event.isTrusted || event.clientX < window.innerWidth ||
          (event.target instanceof Node && element.contains(event.target))) return;
      const {left, top, width, height} = element.getBoundingClientRect();
      if (Math.hypot(event.clientX - (left + width / 2), event.clientY - (top + height / 2)) > width / 2) return;
      event.preventDefault();
      event.stopPropagation();
      element.click();
    };
    document.addEventListener('click', closeInRail, true);
    return () => document.removeEventListener('click', closeInRail, true);
  }, [root.open, rail, button]);

  const resolvedClass = rail ? withClass('rd-rail-close-button', className) : className;
  if (native && !render) {
    return <Drawer.Close {...props} ref={register} nativeButton={false}
      aria-label={props['aria-label'] ?? (typeof children === 'string' ? children : undefined)}
      render={(elementProps, state) => (
        <span className={withClass('rd-haptic-switch', typeof resolvedClass === 'function' ? resolvedClass(state) : resolvedClass) as string}>
          <span aria-hidden="true">{children}</span>
          <input {...elementProps} type="checkbox" {...{switch: ''}} checked={root.open} onChange={() => {}}/>
        </span>
      )} onClick={onClick}/>;
  }
  return <Drawer.Close {...props} ref={register} className={resolvedClass} render={render} onClick={event => {
    onClick?.(event);
    if (haptics && !event.defaultPrevented && !event.baseUIHandlerPrevented) vibrate();
  }}>{children}</Drawer.Close>;
}

export type RoundedDrawerPortalProps = Drawer.Portal.Props & React.RefAttributes<HTMLDivElement> & {
  statusBarTint?: boolean;
};
export function RoundedDrawerPortal({ children, className, keepMounted = true, statusBarTint = true, ...props }: RoundedDrawerPortalProps) {
  const root = useRoot();
  return <Drawer.Portal {...props} keepMounted={keepMounted}
    className={withClass(root.screenAligned ? 'rd-drawer-layer rd-screen-aligned' : 'rd-drawer-layer', className)}>
    {statusBarTint && <div className="rd-status-bar-tint" data-open={root.open ? '' : undefined} aria-hidden="true"/>}
    {children}
  </Drawer.Portal>;
}

export type RoundedDrawerOverlayProps = ComponentPropsWithRef<typeof Drawer.Backdrop>;
export function RoundedDrawerOverlay({className, ...props}: RoundedDrawerOverlayProps) {
  const root = useRoot();
  return <Drawer.Backdrop {...props} className={withClass(root.modal === true ? 'rd-scrim' : 'rd-scrim rd-nonmodal-scrim', className)}/>;
}

export type RoundedDrawerViewportProps = ComponentPropsWithRef<typeof Drawer.Viewport>;
export function RoundedDrawerViewport({className, ...props}: RoundedDrawerViewportProps) {
  return <Drawer.Viewport {...props} className={withClass('rd-drawer-viewport', className)}/>;
}

export type RoundedDrawerPopupProps = ComponentPropsWithRef<typeof Drawer.Popup>;
export function RoundedDrawerPopup({children, className, ref, initialFocus, ...props}: RoundedDrawerPopupProps) {
  const root = useRoot();
  const env = useDrawerEnvironment();
  const [popup, register] = useElementRef(ref);
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const registerPopup = useCallback((node: HTMLDivElement | null) => {
    setElement(node);
    const cleanup = register(node);
    if (cleanup) return () => {
      setElement(null);
      cleanup();
    };
  }, [register]);
  useDrawerMotion(root.springMotion ? element : null, root.open, root.openRef, root.reopen, root.actions, root.springOpenComplete);
  const [shape, setShape] = useState({width: 0, height: 0, path: ''});
  useLayoutEffect(() => {
    if (!element) return;
    const refresh = () => {
      const width = element.offsetWidth, height = element.offsetHeight;
      const measuredInset = parseFloat(getComputedStyle(element).getPropertyValue('--rd-inset'));
      const inset = Number.isFinite(measuredInset) ? measuredInset : 8;
      const profile = env?.profile ?? {id: 'fallback', left: [0, 0, 0, 0], right: [0, 0, 0, 0]} as const;
      setShape({width, height, path: drawerPath(width, height, profile, inset, env?.landscape ?? false, root.screenAligned)});
    };
    refresh();
    const observer = new ResizeObserver(refresh);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, env, root.open, root.screenAligned]);
  return <Drawer.Popup {...props} ref={registerPopup} initialFocus={initialFocus ?? popup}
    className={withClass('rd-drawer', className)} data-rd-native-motion={!root.springMotion ? '' : undefined}
    data-rd-snap-points={root.hasSnapPoints ? '' : undefined}>
    <svg className="rd-drawer-surface" aria-hidden="true" viewBox={`0 0 ${shape.width} ${shape.height}`} preserveAspectRatio="none">
      <path d={shape.path}/>
    </svg>
    {children}
  </Drawer.Popup>;
}

export interface RoundedDrawerContentProps extends RoundedDrawerPopupProps {
  portalProps?: RoundedDrawerPortalProps;
  overlayProps?: RoundedDrawerOverlayProps;
  viewportProps?: RoundedDrawerViewportProps;
  showOverlay?: boolean;
}

/** Shadcn-style convenience composition. Use the individual parts for custom portals. */
export function RoundedDrawerContent({
  portalProps, overlayProps, viewportProps, showOverlay = true, ...props
}: RoundedDrawerContentProps) {
  return <RoundedDrawerPortal statusBarTint={showOverlay} {...portalProps}>
    {showOverlay && <RoundedDrawerOverlay {...overlayProps}/>}
    <RoundedDrawerViewport {...viewportProps}>
      <RoundedDrawerPopup {...props}/>
    </RoundedDrawerViewport>
  </RoundedDrawerPortal>;
}

export function RoundedDrawerHeader({className, ...props}: ComponentPropsWithRef<'div'>) {
  return <div {...props} className={withClass('rd-drawer-header', className) as string}/>;
}

export function RoundedDrawerFooter({className, ...props}: ComponentPropsWithRef<'div'>) {
  return <div {...props} className={withClass('rd-drawer-footer', className) as string}/>;
}

export function RoundedDrawerTitle({className, ...props}: ComponentPropsWithRef<typeof Drawer.Title>) {
  return <Drawer.Title {...props} className={withClass('rd-drawer-title', className)}/>;
}

export const RoundedDrawerDescription = Drawer.Description;
export const RoundedDrawerBody = Drawer.Content;
export const RoundedDrawerSwipeArea = Drawer.SwipeArea;
export const RoundedDrawerIndent = Drawer.Indent;
export const RoundedDrawerIndentBackground = Drawer.IndentBackground;
export const RoundedDrawerVirtualKeyboardProvider = Drawer.VirtualKeyboardProvider;
export const createRoundedDrawerHandle = Drawer.createHandle;
