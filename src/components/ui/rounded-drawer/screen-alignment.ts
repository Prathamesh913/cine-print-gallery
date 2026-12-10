import type { IPhoneEnvironment } from 'iphone-geometry';

/** Screen alignment requires both a known corner and a recognized Safari document origin. */
export function canRenderUnderToolbar(environment: IPhoneEnvironment): boolean {
  return environment.device.isIPhone && environment.isSafari && environment.ios26OrAbove &&
    environment.hasCornerData && environment.topInset !== null && Number.isFinite(environment.topInset);
}
