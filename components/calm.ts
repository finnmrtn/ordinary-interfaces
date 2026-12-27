import * as Reanimated from 'react-native-reanimated';

// The mock of Reanimated for Jest leaves out what stands in here. Every part takes these from this file, so it can be drawn in the tests of any app.

/** Whether somebody asked for less motion. */
export const useReducedMotion: () => boolean = Reanimated.useReducedMotion ?? (() => false);
/** Something to do before every frame, for as long as it is on. */
export const useFrameCallback: typeof Reanimated.useFrameCallback = Reanimated.useFrameCallback ?? (() => ({ setActive() {}, isActive: false, callbackId: -1 }));
/** The pace of a movement that runs by itself. */
export const cubicBezier: typeof Reanimated.cubicBezier = Reanimated.cubicBezier ?? (() => 'ease-in-out' as never);
