'use client';

import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react';
import { Drawer } from '@base-ui/react/drawer';
import { subscribeEnvironment, type IPhoneEnvironment } from 'iphone-geometry';
import { canRenderUnderToolbar } from './screen-alignment.js';

type DrawerEnvironment = IPhoneEnvironment & { underToolbar: boolean };
const EnvironmentContext = createContext<DrawerEnvironment | null>(null);

export interface RoundedDrawerProviderProps {
  children: ReactNode;
  /** Enable screen-aligned rendering on supported Safari layouts. */
  underToolbar?: boolean;
  /** Supply an externally observed environment, for example in a diagnostics page. */
  environment?: IPhoneEnvironment;
}

/** One provider per document. Screen alignment requires a root-level portal. */
export function RoundedDrawerProvider({ children, underToolbar = true, environment }: RoundedDrawerProviderProps) {
  const [observed, setObserved] = useState<IPhoneEnvironment | null>(null);
  useLayoutEffect(() => {
    if (environment) return;
    return subscribeEnvironment(setObserved);
  }, [environment]);

  const detected = environment ?? observed;
  const env = detected && { ...detected, underToolbar: underToolbar && canRenderUnderToolbar(detected) };

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-rounded-drawer', '');
    return () => {
      root.removeAttribute('data-rounded-drawer');
      root.classList.remove('drawer-under-toolbar');
      root.removeAttribute('data-safari-toolbar-mode');
      root.removeAttribute('data-duo-mode');
      root.removeAttribute('data-duo-left-rail');
      for (const name of ['screen-bottom', 'screen-width', 'left-rail', 'right-rail', 'visible-bottom', 'half-screen', 'toolbar-side-inset', 'compact-expanded-bottom']) {
        root.style.removeProperty('--rd-' + name);
      }
    };
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const aligned = env?.underToolbar ?? false;
    root.classList.toggle('drawer-under-toolbar', aligned);
    root.dataset.safariToolbarMode = env?.mode ?? 'unknown';
    if (env?.duoMode) root.dataset.duoMode = env.duoMode;
    else root.removeAttribute('data-duo-mode');
    root.toggleAttribute('data-duo-left-rail', aligned && !!env?.duoMirroredCover);
    root.style.setProperty('--rd-screen-bottom', aligned && env?.topInset != null ? (env.screenHeight - env.topInset) + 'px' : '100dvh');
    root.style.setProperty('--rd-screen-width', aligned && env ? env.screenWidth + 'px' : '100%');
    root.style.setProperty('--rd-left-rail', (aligned && env?.duoMirroredCover ? env.duoToolbarRail : 0) + 'px');
    root.style.setProperty('--rd-right-rail', (aligned && env && !env.duoMirroredCover ? env.duoToolbarRail : 0) + 'px');
    root.style.setProperty('--rd-visible-bottom', aligned && env?.visibleBottom != null ? env.visibleBottom + 'px' : '100dvh');
    root.style.setProperty('--rd-half-screen', aligned && env ? env.screenHeight / 2 + 'px' : '50dvh');
    if (aligned && env?.compactExpandedBottom != null) root.style.setProperty('--rd-compact-expanded-bottom', env.compactExpandedBottom + 'px');
    else root.style.removeProperty('--rd-compact-expanded-bottom');
    if (aligned && env?.toolbarSideInset != null) root.style.setProperty('--rd-toolbar-side-inset', env.toolbarSideInset + 'px');
    else root.style.removeProperty('--rd-toolbar-side-inset');
  }, [env]);

  useLayoutEffect(() => {
    if (!env?.underToolbar || !env.duoMirroredCover) return;
    // The mirrored cover rail needs the document origin to remain at x = 0.
    const alignOrigin = () => {
      if (Math.abs(window.scrollX) > 0.5) {
        window.scrollTo({left: 0, top: window.scrollY, behavior: 'instant'});
      }
    };
    alignOrigin();
    window.addEventListener('scroll', alignOrigin, { passive: true });
    window.visualViewport?.addEventListener('scroll', alignOrigin);
    return () => {
      window.removeEventListener('scroll', alignOrigin);
      window.visualViewport?.removeEventListener('scroll', alignOrigin);
    };
  }, [env?.underToolbar, env?.duoMirroredCover]);

  return <EnvironmentContext.Provider value={env}><Drawer.Provider>{children}</Drawer.Provider></EnvironmentContext.Provider>;
}

export function useDrawerEnvironment() {
  return useContext(EnvironmentContext);
}
