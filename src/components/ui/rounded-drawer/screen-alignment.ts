import type { IPhoneEnvironment } from 'iphone-geometry';

/** Under-toolbar layout needs a recognized Safari document origin; corners use the
 *  device profile when available and fall back to square edges otherwise. */
export function canRenderUnderToolbar(environment: IPhoneEnvironment): boolean {
  return environment.device.isIPhone && environment.isSafari && environment.ios26OrAbove &&
    environment.topInset !== null && Number.isFinite(environment.topInset);
}
