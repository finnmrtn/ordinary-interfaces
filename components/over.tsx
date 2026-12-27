import React from 'react';
import { Dimensions, Modal, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Floor } from './reach';
import { runs, useWay } from './way';

type Props = { /** Android's back. */ onBack: () => void; /** What it holds is on its way out. In a browser the page behind can be pressed at once. */ away?: boolean; children: React.ReactNode };

/**
 * Does the app draw behind the bars of Android? Then the window does too. If not, it ends above them: nothing of it lies
 * under the three buttons, and the system makes it smaller when the keyboard comes. Older versions of React Native do not know the word.
 */
const behind = () => (Platform.OS === 'android' && Dimensions.get('screen').height - Dimensions.get('window').height < 1 ? { navigationBarTranslucent: true } : {}) as object;

/** A window of its own over everything, also over tab bars and headers. In a browser `over.web.tsx` takes its place. */
export function Window({ onBack, children }: Props) {
  return <Modal visible transparent animationType="none" statusBarTranslucent {...behind()} onRequestClose={onBack}><Pulls>{children}</Pulls></Modal>;
}

/** On Android a window has to say once more that it listens to pulls. For what stands in a Modal already. And in every window things run the way they do in the app. */
export const Pulls = ({ children }: { children: React.ReactNode }) => <GestureHandlerRootView {...runs(useWay(), { flex: 1 })}><Floor>{children}</Floor></GestureHandlerRootView>;
