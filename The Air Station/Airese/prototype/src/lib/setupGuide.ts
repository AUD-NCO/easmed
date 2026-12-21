import { recall, remember } from './session';

/**
 * "Before you sleep" (SetupGuideSheet) shows on every tap of record, until "Don't show again" is ticked.
 * Engineering: keep this on the device.
 */
export const setupGuideHidden = () => recall('setupGuideHidden', false);
export const hideSetupGuide = (hidden: boolean) => remember('setupGuideHidden', hidden);
