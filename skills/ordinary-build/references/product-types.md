# Product types

A guide. Four kinds of product need different density, navigation and motion. Name
the kind before choosing values. A site and the app behind it are two kinds, even
when they share a brand.

| | Web app | Landing page | Native mobile | Desktop app |
|---|---|---|---|---|
| Someone is here to | get work done, again | decide whether to care | do one thing, briefly | work for hours |
| Seen | daily | once or twice | many short visits | all day |
| Density | medium to high | low | low, one task per screen | high |
| Main input | pointer and keyboard | scroll | thumb | keyboard and pointer |
| Motion | feedback only | one or two moments | continuity between screens | almost none |
| Fails by | hiding the work | saying nothing specific | ignoring the platform | behaving like a web page |

## Web app

- **The content is the interface.** Navigation and toolbars recede. The table, the
  document or the queue gets the space and the contrast.
- **Put state in the URL.** Filters, tabs, search and the open item should survive a
  reload and be shareable.
- **Design for the hundredth visit.** Keep positions stable, remember choices, and
  give frequent actions a shortcut.
- **Bulk work is normal.** If there is a list, someone will want to select twenty
  rows. Decide what happens when three of the twenty fail.
- **Check:** forty rows and zero rows, a second user editing the same thing, an
  expired session with a half-filled form.

## Landing page

- **Say what it is in the first screen.** Someone who has never heard of it should
  be able to repeat what it does after reading the heading and one line.
- **Order follows doubt.** What is it, does it work for me, who else trusts it, what
  does it cost, how do I start. Move a section to where its question comes up.
- **Show the real product.** A true screenshot with plausible data beats an abstract
  illustration.
- **Be specific.** "Send an invoice in two minutes" can be believed or doubted.
  "Streamline your workflow" cannot.
- **One action, repeated,** with the same words each time.
- **Spend boldness once.** One section carries the character. Reveal effects on
  every section hide content from people who scroll fast
  (`load-animation-on-everything`).
- **Check:** the first screen on a phone, with fonts and images still loading.

## Native mobile

- **Follow the platform** for navigation, back, sheets, menus and text fields. Spend
  the brand on content, colour and one or two moments.
- **One main action per screen,** within reach of the thumb.
- **Expect interruption.** Someone will leave halfway. Come back to the same place
  with the input intact.
- Detail is in `native-mobile.md`.

## Desktop app

- **Keyboard first.** Every command is in a menu with its shortcut. Focus is always
  visible, and arrow keys move through lists.
- **Respect the window.** It resizes, splits, goes full screen, moves between
  displays with different scaling, and remembers where it was.
- **Use system behaviour:** native menus, drag and drop to and from other apps,
  multiple selection with Shift and with Cmd or Ctrl, and undo everywhere.
- **Small targets are fine** with a pointer, down to the floor in `touch-target`.
- **Check:** the smallest window allowed, two windows open, no network, and a day of
  being left running.

## When a product is several kinds

Share the tokens, the voice and the core components. Do not share density, type
scale or motion settings. Move someone from the site to the app without making them
learn a second vocabulary: the feature has one name in both (`consistent-vocabulary`).
