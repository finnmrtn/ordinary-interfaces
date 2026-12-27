# Native mobile

A guide to iOS and Android apps, native or React Native. Motion is in
`mobile-motion.md`. Platform rules change every year, so check the current Human
Interface Guidelines and Material guidance before treating a detail here as final.

## What differs from the web

- There is no hover. The pressed state is all the feedback there is.
- The system owns the edges: status bar, home indicator, back gesture, keyboard.
- People choose their text size, and many do. Layouts have to grow.
- The app gets closed at any moment and is expected to come back as it was.

## Platform differences

| | iOS | Android |
|---|---|---|
| Area of everything you press | 44×44pt `[spec]` | 48×48dp `[spec]` |
| The sign in it | 24pt | 24dp |
| Between two areas | 12pt around a button with a ground, 24pt around a bare sign | 8dp |
| How it grows without the sign | `frame` and `contentShape` | `minimumInteractiveComponentSize` |
| Going back | swipe from the edge, button at the top left | system back gesture, everywhere |
| Top-level places | tab bar | navigation bar, or a rail on wide screens |
| Main action | in the toolbar or in the content | may be a floating button |
| Text sizes | Dynamic Type styles | `sp` units, non-linear scaling |
| Feedback on press | dim or scale | ripple |
| Light and depth | materials and blur | tonal surfaces |

In React Native `hitSlop` does it on both. A sign in the corner of a parent that clips
loses the outer half of its area, so give the parent the room. Code for all three is in
`a11y-implementation.md → hit-area-extension`, watch, glasses, TV and car are in
`interaction.md → touch-target`.

**Keep the same on both:** names, information, order of steps, colour roles, icons
that carry the brand. **Let differ:** navigation, back, dialogs, pickers, switches,
share, haptics and type.

## Navigation

- Three to five tabs. A tab is a place, never an action.
- Each tab keeps its own history. Tapping the active tab goes to its top.
- Push for deeper. Use a sheet for a short task that returns here. Use the full
  screen for something with its own beginning and end.
- Do not stack a sheet on a sheet.
- Never break the back gesture. If leaving loses work, save a draft instead of
  asking.

## Screen edges and the keyboard

- Backgrounds run to the edge. Content and controls stay inside the safe area.
- The field in use, its error and the main button stay above the keyboard.
- Give each field the right keyboard, content type and return key, so codes and
  passwords fill themselves.
- Dragging down closes the keyboard.

## Lists and gestures

- Use the recycling list the platform offers. Give rows stable ids.
- A swipe action is a shortcut. The same action exists somewhere visible.
- Let the scroll view win when a gesture is unclear.
- Pull to refresh only where new data can exist.

## Accessibility

- VoiceOver and TalkBack: each control has a label, a role and a state. Group a row
  into one stop, and offer its swipe actions as custom actions.
- Test the largest accessibility text size. Rows turn into columns, and nothing is
  cut off.
- Honour Reduce Motion, Reduce Transparency, Increase Contrast and Bold Text.

## React Native

- Run gestures and animation on the UI thread with Reanimated and Gesture Handler.
- Use the platform's navigation (native stack) and its sheets before a copy written
  in JavaScript.
- Test a release build. Development builds are slow in ways that mislead.

## Check

On a real device, both platforms if both ship: smallest and largest screen, largest
text, dark mode, one-handed, airplane mode halfway through, a phone call during the
main task, and the app closed by the system and opened again. A simulator does not
show heat, haptics, reach or real speed. Mark those not verified.
