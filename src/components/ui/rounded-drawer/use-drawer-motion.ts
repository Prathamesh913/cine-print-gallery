import { useLayoutEffect, useRef, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { animate, motionValue } from 'motion';
import type { Drawer } from '@base-ui/react/drawer';
import { drawerSpring, releaseVelocity, type SwipeSample } from './drawer-spring.js';

function translation(element: HTMLElement) {
  const transform = getComputedStyle(element).transform;
  return transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42;
}

export function useDrawerMotion(
  popup: HTMLElement | null,
  open: boolean,
  openRef: RefObject<boolean>,
  reopen: () => void,
  actions: RefObject<Drawer.Root.Actions | null>,
  onOpenComplete: () => void,
) {
  const syncRef = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    if (!popup) return;
    const element = popup;
    const y = motionValue(0);
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let initialized = false;
    let target: number | undefined;
    let gesture: { id: number; touch: boolean; samples: SwipeSample[]; moveTime: number; release?: number } | null = null;
    const render = (value: number) => element.style.setProperty('--drawer-motion-y', `${value}px`);
    const unsubscribe = y.on('change', render);
    const closedY = () => element.offsetHeight + parseFloat(getComputedStyle(element).left);

    function settle(velocity = y.getVelocity()) {
      if (element.hidden) {
        initialized = false;
        target = undefined;
        return;
      }
      if (gesture) return;
      if (!initialized) {
        const start = closedY();
        y.jump(start);
        render(start);
        initialized = true;
      }
      const next = openRef.current ? 0 : closedY();
      if (target === next) return;
      target = next;
      const closing = !openRef.current;
      animate(y, next, reducedMotion.matches
        ? { duration: 0.2, ease: 'easeOut', onComplete: complete }
        : { ...drawerSpring, velocity, onComplete: complete });
      function complete() {
        if (closing && !openRef.current && !gesture && target === next) {
          actions.current?.unmount();
          element.style.removeProperty('--drawer-motion-y');
        } else if (!closing && openRef.current && !gesture && target === next) {
          onOpenComplete();
        }
      }
    }

    function start(event: PointerEvent | TouchEvent) {
      if (gesture || element.hidden || !element.contains(event.target as Node)) return;
      const touch = 'touches' in event;
      if (touch ? event.touches.length !== 1 : event.pointerType === 'touch' || event.button !== 0) return;
      const id = touch ? event.changedTouches[0].identifier : event.pointerId;
      const position = translation(element);
      y.jump(position);
      render(position);
      target = undefined;
      gesture = { id, touch, moveTime: event.timeStamp, samples: [{ time: event.timeStamp, y: position }] };
      // Reopening a still-visible closing drawer lets Base UI take over the
      // same gesture from its current presentation position.
      if (!openRef.current) flushSync(reopen);
    }

    function matches(event: PointerEvent | TouchEvent) {
      if (!gesture) return false;
      return 'changedTouches' in event
        ? gesture.touch && Array.from(event.changedTouches).some(touch => touch.identifier === gesture?.id)
        : !gesture.touch && event.pointerId === gesture.id;
    }

    function sample(position: number) {
      if (!gesture) return;
      const { moveTime, samples } = gesture;
      if (samples.at(-1)?.time === moveTime) return;
      samples.push({ time: moveTime, y: position });
      gesture.samples = samples.filter(sample => moveTime - sample.time <= 100);
    }

    function move(event: PointerEvent | TouchEvent) {
      if (!gesture || !matches(event)) return;
      // The last move has already been processed by Base UI. Read its actual
      // position before the next input, including any boundary resistance.
      sample(translation(element));
      gesture.moveTime = event.timeStamp;
    }

    function finishRelease() {
      if (gesture?.release === undefined || element.hasAttribute('data-swiping')) return;
      const velocity = gesture.release;
      gesture = null;
      target = undefined;
      settle(velocity);
    }

    function end(event: PointerEvent | TouchEvent) {
      if (!gesture || !matches(event)) return;
      // Capture before Base UI restores its drag styles or changes open state.
      const position = translation(element);
      sample(position);
      gesture.release = event.type.endsWith('cancel') ? 0 : releaseVelocity(gesture.samples, event.timeStamp);
      y.jump(position);
      render(position);
      // Wait for Base UI to finish its swipe. The saved transform remains in
      // effect when Base UI removes its inline drag transform.
      queueMicrotask(finishRelease);
    }

    const options = { capture: true, passive: true };
    window.addEventListener('pointerdown', start, options);
    window.addEventListener('touchstart', start, options);
    window.addEventListener('pointermove', move, options);
    window.addEventListener('touchmove', move, options);
    window.addEventListener('pointerup', end, options);
    window.addEventListener('touchend', end, options);
    window.addEventListener('pointercancel', end, options);
    window.addEventListener('touchcancel', end, options);
    const observer = new MutationObserver(() => {
      finishRelease();
      settle();
    });
    observer.observe(element, { attributes: true, attributeFilter: ['hidden', 'data-swiping'] });
    syncRef.current = settle;
    settle();
    return () => {
      observer.disconnect();
      window.removeEventListener('pointerdown', start, true);
      window.removeEventListener('touchstart', start, true);
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('touchmove', move, true);
      window.removeEventListener('pointerup', end, true);
      window.removeEventListener('touchend', end, true);
      window.removeEventListener('pointercancel', end, true);
      window.removeEventListener('touchcancel', end, true);
      y.stop();
      unsubscribe();
      element.style.removeProperty('--drawer-motion-y');
      syncRef.current = () => {};
    };
  }, [popup, openRef, reopen, actions, onOpenComplete]);

  useLayoutEffect(() => {
    syncRef.current();
  }, [open]);
}
