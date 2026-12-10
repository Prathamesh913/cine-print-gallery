import type { IPhoneEnvironment } from 'iphone-geometry';

/**
 * Screen alignment needs a recognized Safari document origin, not a corner
 * table entry: without corner data the surface falls back to square corners,
 * but it still has to extend under the floating toolbar on iOS 26+.
 */
export function canRenderUnderToolbar(environment: IPhoneEnvironment): boolean {
  return environment.device.isIPhone && environment.isSafari && environment.ios26OrAbove &&
    environment.topInset !== null && Number.isFinite(environment.topInset);
}
