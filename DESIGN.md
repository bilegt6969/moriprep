# Mori Prep design

Where the look comes from, and the rules that keep every page the same.

## Inspiration

We credit these openly. Mori Prep is not connected to, or endorsed by, any of them.

| Source | What we took from it | Where you see it |
| --- | --- | --- |
| [family.co](https://family.co) | Bright palette, big tight headlines, soft grey panels, thin-line lists, side menus, question-left layouts | Overview, landing page, results, sign-in, setup questions, account (`components/mp/`) |
| [Benji Taylor](https://benji.org/family-values), who designed Family | Show things only when they matter, keep what stays on screen still, give every move a direction | The phones on the landing page |
| [Apple](https://www.apple.com) | Restraint: calm motion, instant press feedback, card grids, translucent bars, headlines that end in a full stop | Whole site |
| College Board's Bluebook app | The testing layout: timer on top, passage beside the question, Mark for Review, cross-out, question list at the bottom | Practice and mock tests |
| OnePrep | Skill lists with counts, and the "jump in" tiles | Practice setup, Overview |
| Duolingo | The path through a lesson, and the feedback bar that springs up | Lessons |

`/replica` is a layout study of family.co. It is a reference for us, not a product page.

What is our own: the "mori" wordmark, the horse and the hand-drawn characters, and the words.

## The two reference screens

When a new page looks off, compare it with these.

1. **Overview and the first screen of the landing page** set the general look.
2. **Reading and Writing practice (`/question-rush/rw`)** sets the look of every question screen.

## Patterns from Family

We follow family.co, the **website**. Its phone app gives us ideas, not layouts: Mori Prep is a website, so no app tabs, icon tiles or grouped menus. Family's drawings, logo and font stay theirs.

- **Content is up to 1,024px wide**, with lots of white space and thin lines between sections.
- **Question left, answers right** on a wide screen. Stacked on a phone.
- **Pages with sections** (like Account) use a plain text menu on the left.
- **Lists are rows with thin lines**: label, value, then a text link such as "Edit".
- **Corners are 12px** on fields, answers and panels in these pages. Only buttons are pills.
- **Fields are filled grey, with no border.** Focus adds a blue ring. An error turns the field red and says how to fix it.
- **A picked answer** gets a blue tint, a ring and a check.
- **Editing one thing opens a small dialog** in the middle of the screen.
- **Messages are a small white pill** at the top of the screen.
- **Red is only for deleting**, and deleting always asks first.

## Colour

| Name | Main | Tint | Use |
| --- | --- | --- | --- |
| Ink | `#121212` | `#f5f5f7` | Text, main buttons, panels |
| Muted | `#6e6e76` | | Supporting text |
| Blue | `#3784f4` | `#eaf2ff` | Links, focus, Math |
| Green | `#2fbf71` | `#e6f8ee` | Right answers, Reading and Writing |
| Orange | `#ff6a1f` | `#fff0e6` | Missed answers in summaries, warnings |
| Yellow | `#ffb21e` | `#fff5dc` | Highlights |
| Pink | `#f45ca2` | `#fdebf4` | Accent |
| Purple | `#8b5cf6` | `#f1ebff` | Accent |
| Teal | `#14b8c4` | `#e2f7f8` | Accent |

Question screens use a stronger green and red for right and wrong, and sky blue for the picked answer.
Colour never carries meaning alone: add an icon or a word.

## Type

- **Geist** for the interface. Headlines are weight 600 with tight spacing (`-0.045em` at the largest size).
- **A serif** for passages, questions and answers, so reading feels like the test.
- **EB Garamond** only on the landing page's first screen, to match the serif "mori".

## Shape and motion

- Main button: black pill. Second button: grey pill. One black button per view.
- Cards on Overview and results: grey panel, 28px corners, no border.
- A press shrinks a button to 97%. Springs do not bounce.
- Respect reduced motion, reduced transparency and higher contrast settings.

## Words

Short, plain sentences. Say what happened and what to do next.

## Where the code lives

| Need | Use |
| --- | --- |
| Page header, cards, rings, bars, buttons | `components/mp/kit.tsx`, `components/mp/mp.css` |
| A dialog | `components/mp/dialog.tsx` |
| Fields, answers, thin-line lists, setup layout, message pill | `.mp-field`, `.mp-choice`, `.mp-list`, `.mp-split`, `.mp-toast` in `components/mp/mp.css` |
| Sign-in header, Google button, error | `components/auth/auth-ui.tsx` |
| A question screen | `components/dsat/question-rush/SessionFrame.tsx` |
| Answer choices | `components/dsat/question-rush/AnswerChoices.tsx` |
| Landing sections | `.lp-*` styles in `app/globals.css` |
| Landing rows with a phone | `app/components/landing/Showcases.tsx`, `ShowcaseVisuals.tsx`, `showcase.css` |
| Articles and papers | `app/blog`, `app/research` (papers are listed in `lib/research-papers.ts`) |

## Not on this system yet

Resources, vocabulary study, the math question bank and practice setup.
