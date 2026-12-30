# Mori Prep design

Where the look comes from, and the rules that keep every page the same.

## Inspiration

We credit these openly. Mori Prep is not connected to, or endorsed by, any of them.

| Source | What we took from it | Where you see it |
| --- | --- | --- |
| [family.co](https://family.co) | Bright palette, big tight headlines, soft grey panels | Overview, landing page, results (`components/mp/`) |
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
- Cards: grey panel, 28px corners, no border.
- A press shrinks a button to 97%. Springs do not bounce.
- Respect reduced motion, reduced transparency and higher contrast settings.

## Words

Short, plain sentences. Say what happened and what to do next.

## Where the code lives

| Need | Use |
| --- | --- |
| Page header, cards, rings, bars, buttons | `components/mp/kit.tsx`, `components/mp/mp.css` |
| A question screen | `components/dsat/question-rush/SessionFrame.tsx` |
| Answer choices | `components/dsat/question-rush/AnswerChoices.tsx` |
| Landing sections | `.lp-*` styles in `app/globals.css` |
| Articles and papers | `app/blog`, `app/research` (papers are listed in `lib/research-papers.ts`) |

## Not on this system yet

Account, resources, sign-in, vocabulary study, the math question bank and practice setup.
