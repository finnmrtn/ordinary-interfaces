# App patterns

Which navigation an app gets depends on three things: what the app is, how many main
places it has, and what else has to stay in reach. Answer them in this order. The first
row that fits wins.

## 1. The kind of app can decide alone

| The app | Pattern | Not when |
|---|---|---|
| Chat or assistant, people come to write | No bar. The field sits at the bottom, places and history live in a drawer | The other places are used as often as the chat. Then a bar, with the chat as one place |
| Map | The map fills the screen. Places live in a sheet that can be pulled up, actions are round buttons at the top right | The list matters more than where things are. Then a list first, the map as a button |
| Paying, signing up, setting up | No navigation. Back at the top left, one button at the bottom that says what happens | People have to look something up in between |

## 2. Everything else: places times action

| Places | Nothing more | Create all the time | Create in one place | Create now and then | Search | Something running |
|---|---|---|---|---|---|---|
| 2 | switch at the top, no bar | plus between the two, in a bar | switch, floating button in that place | switch, action in the header | switch, search in the header | switch, strip at the bottom edge |
| 3 | floating bar | floating bar, plus beside it | bar, named button floats above | bar, action in the header | floating bar, search beside it | strip on top of the bar |
| 4 | floating bar | plus in the middle | bar, named button floats above | bar, action in the header | floating bar, search beside it | strip on top of the bar |
| 5 | plain bar | account moves to the header, plus in the middle of four | bar, named button floats above | bar, action in the header | bar, field at the top of the page | strip on top of the bar |
| 6 or more | four most used, and More | three most used, plus, and More | four and More, action in the header | the same | four and More, search in the header | strip on top of the bar |

## 3. Rules for each part

**Plus in the middle.** Only with an even number of places around it. It is a button:
it never looks chosen, has no `aria-current`, and opens a sheet over the screen people
are on. Closing it returns there. The colour is the accent, the places stay neutral.

**Floating button above the bar.** It belongs to one place and leaves with it. Give it
a word, "Task" or "Write", and shrink it to the icon while scrolling down. Leave space
under the list as high as the button, so the last row can be reached.

**Header.** The hardest spot for a thumb. Right for anything done less than daily.

**Beside a floating bar.** One round button, for an action or for search, never both.
Four places and a button is the limit at 320px. Drop the names before the button.

**More.** Opens a list with names and icons. More is marked while one of its places is
open. If people open it daily, the four in the bar are the wrong four.

**Strip above the bar.** For something that runs on: sound, a workout, an order on its
way. It stays when the place changes, one tap opens it, the list ends above it. A thing
that ends in seconds is a message, not a strip.

**Floating bar.** Hide the names while scrolling down, bring them back on the first
move up. Content fades out behind it. Do not float a bar over a screen with its own
controls at the bottom.

**Selecting several things.** The bar is replaced by the actions for the selection, in
the same place and height. Done brings the bar back.

## 4. Wide screens

| Pattern | When | Not when |
|---|---|---|
| Sidebar with names and groups | Tools and admin, six or more places. Settings at the bottom, the action on the page it belongs to | Three places. It would be mostly empty |
| Narrow rail, list, content | Mail, chat, files: people stay in one place and need the width. Names on hover and on focus | People switch often or are new |
| Row at the top | Shops, magazines, product pages: up to seven short names, search and bag at the right | A tool that stays open all day |

A phone app that grows keeps the order and the names: the bar turns into the rail or
the sidebar, the plus turns into a named button at its top.

## When two rows fit

Take the one with fewer things on the screen, and write down in the report what would
have to change for the other one, such as "if creating becomes daily, move it into the bar".
