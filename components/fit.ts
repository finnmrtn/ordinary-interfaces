import { Platform } from 'react-native';
import { type Element } from './web';

/** What every part takes, so it fits into an app that has tests, and something more to tell a screen reader. */
export type Fit = {
  /** On what you press, type into or read. What is inside gets a name behind it: `days` gives `days-plus`. */
  testID?: string;
  /** Read out after the name: what happens when you press it. */
  accessibilityHint?: string;
};

/** The id of a piece inside, or of one item of a list. Without an id outside there is none inside. */
export const within = (id: string | undefined, name: string | number) => (id ? `${id}-${name}` : undefined);

/** A ref for a second drawing of something, only to be looked at. In a browser it loses its ids, so a test never finds two. On a phone tests skip what is hidden. */
export const unnamed = (el: any) => { if (Platform.OS === 'web') el?.querySelectorAll?.('[data-testid]').forEach((x: Element) => x.removeAttribute('data-testid')); };
