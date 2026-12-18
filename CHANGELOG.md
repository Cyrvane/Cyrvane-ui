# Changelog

All notable changes to Cyrvane UI are recorded in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html). While the version is 0.x, a minor version may include breaking changes; they are marked as such.

## [Unreleased]

### Added

- Spreadsheet component (`cyr-spreadsheet`): cells with formulas (63 functions, references to other sheets, circular references caught), several sheets, formats for numbers, currency, percent and dates, borders, merged cells, frozen rows and columns, sorting, filters, conditional formats, allowed values and read-only cells. It copies and pastes with other spreadsheets, fills series with its handle, undoes every change, opens and downloads XLSX and CSV files, and draws only the cells in view, so 100,000 rows stay smooth. `dataChange` and `cellsChange` give the content to save.
- Spreadsheet blocks: a budget by category with what is left and the categories over budget, a sales forecast whose chart follows its assumptions, a weekly timesheet per person and project that checks the hours before it is sent, and a bulk price editor with a review of the changes before saving.
- Translations of the components' texts in nine more languages, each in its own entry point so an app only loads the ones it uses: `@cyrvane/ui/locales/de`, `fr`, `it`, `pt-br`, `es-es`, `ru`, `tr`, `zh-cn` and `ar`. Use them with `inject(CyrI18n).use(CYR_TEXTS_DE, 'de')` or `provideCyrvaneUi({ texts: CYR_TEXTS_DE, locale: 'de' })`.

### Changed

- File upload: the default Spanish drop text is neutral Spanish instead of the Rioplatense form.
- Password: the default Spanish prompt uses the same formal address as the other texts.
- Dialog: the footer no longer adds its own space above the buttons; the gap that separates it from the content is the same as between the header and the content.

### Fixed

- Dialog and confirm dialog: a click on the padding of the dialog closed it as if it were the dimmed area; only a click outside the dialog closes it now.

## [0.4.1] - 2026-12-17

### Fixed

- Dialog: when the content is taller than the screen, only the content scrolls; the header and the footer stay in view.

## [0.4.0] - 2026-12-16

### Added

- Industry screens: the home of a store's admin with tasks that clear in one click, the latest orders and stock to reorder, and the front desk of a clinic where each visit checks in, goes in and checks out, copays are collected and new visits go into free slots, both in an app layout with a drawer on phones.
- AI blocks: a complete assistant app with chats grouped by date, a model picker, temporary chats, answers with code, tables, reasoning and cited web search, versions of a question and of its answer, feedback, read aloud and dictation; an agent workspace with its plan, notes sent while it works, an approval before an email, the report, its tool calls and files; and an answer engine for a help center with follow-ups in a thread, source cards and a hand-off to the team.
- Landing section blocks: a centered and a split hero, pricing cards with the team size and a comparison table, testimonials, customer logos, a searchable FAQ, a footer with a newsletter and a contact page that routes each message to the right team.
- App state blocks: a missing page, a server error that retries and a planned maintenance; empty states inside a real page (first visit, no results, no access and offline); an audit log with filters and the changes of each entry; a notifications page in step with the bell; and an onboarding checklist with a guided tour.
- Scheduling blocks: the week of a clinic with a column per practitioner in the day view, quick booking on free time and a full editor with repetition and reminders; a booking flow for customers with the times that fit the service; and working hours with several ranges per day, exceptions and public holidays.
- Calendar component (`cyr-calendar`): events by day, week, seven days, month or year, or as an agenda, with a column per person or room in the day view, business hours, a line at the current time and weekends that can be hidden. Free time is chosen by clicking, dragging or with Enter (`slotSelect`), and editable events move and resize with the pointer or with Alt and the arrows (`eventChange`), leaving the events to the page.
- Back office blocks: invoices with ageing, a history per invoice and an editor with a printable preview and an email to send it; a point of sale with drink options, loyalty stamps and split payments; a product editor with variants and stock per warehouse; a CRM contact; a support inbox; approvals by levels with the budget; and a CSV import that matches columns and fixes errors per row.
- Settings blocks: profile with a photo to crop, security with sessions and passkeys, notifications by channel, billing with plans and invoices, team with invitations and roles, and API keys with webhooks.
- Storefront blocks: a product list with facets and infinite scroll or a sidebar and pages, a product page with sizes, delivery, a size guide and reviews with photos, a cart in a drawer or a page, a one-page checkout and the tracking of an order with returns.
- `showFileLabel` input in `cyr-file-upload`: `false` hides the name of the chosen file next to the button in basic mode, for an avatar or another preview that already shows it.
- Dashboard blocks: sales with a period selector, revenue by day and channel and the best sellers; fulfillment with the on-time rate, delivery times, returns by reason, deliveries by region and late orders; a subscription product with recurring revenue, retention by signup cohort and the signup funnel; and finances with income and expenses, spending by category, cash balance and overdue invoices. Each chart has a text summary for screen readers.
- Data table blocks: the orders of a store with filters, bulk shipping and cancelling and a details drawer; an inventory with price and stock edited in the cells and stock adjustments; the members of an account with roles, invitations and suspensions; and payments, refunds and payouts with totals, expandable rows and refunds.
- Rich text editor blocks: a document with live counts and a shortcuts popover, a wiki page with a block menu after `/`, mentions after `@` and a format bubble, a contract with suggested changes to accept or reject, a spec with comments and presence, and a writing assistant whose suggestions are reviewed one by one.
- `cyr-text-editor`: `taskList` and `codeBlock` tools (Ctrl+Enter checks a task), and methods to build on the editor: `setBlock`, `insertHtml`, `insertText`, `textBeforeCaret`, `replaceTextBeforeCaret`, `selectedText`, `selectionRect`, `wrapSelection`, `toggleTask`, `contentElement` and `syncContent`. The value keeps `data-*` attributes and `ins` elements.
- `ariaHaspopup`, `ariaExpanded`, `ariaPressed` and `ariaControls` inputs in `cyr-button`, for buttons that open menus and for toggles.
- Kanban blocks: a task board, a delivery workflow, a sales pipeline, a support queue and a hiring pipeline, each with column menus, forms that need their fields and the details of each card in a dialog.
- Kanban component (`cyr-kanban`): a board of columns whose cards move by dragging or with the keyboard, across columns too. Columns can collapse to a rail and warn above a card limit, and every step of a move is announced. A click or Enter on a card emits `itemOpen`, and templates add actions to each column (`cyrKanbanColumnActions`) and content after the last one (`cyrKanbanBoardEnd`).
- App shell blocks: a page with six layouts of an application, ready to copy with `npx @cyrvane/ui add <block>`: a sidebar that collapses to icons, a floating sidebar with a command menu, an inset layout, a rail with a second panel, a header across the top, and tabs in a top bar.
- `cyrSidebarNavIcon` template in `cyr-sidebar-nav`: draws the icon of each item, for example with an icon library, in place of the built-in icons.

### Changed

- Panels that open inside their field (`appendTo="self"`) in `cyr-select`, `cyr-multi-select`, `cyr-autocomplete`, `cyr-cascade-select`, `cyr-tree-select`, `cyr-input-tags`, `cyr-input-color` and `cyr-split-button` open above the field when they do not fit below and there is more room above, as the floating panels do.
- `cyr-text-editor`: the toolbar uses the library controls: the block style is a `cyr-select` and the text and highlight colors open a `cyr-input-color` (the color is applied when the picker closes), and the placeholder hides as soon as the content shows a list, a quote, a heading or a code block, even without text.
- `cyr-sidebar`: collapsing to icons no longer moves the icons. The labels, badges and group titles fade out in place, and the default `collapsedWidth` is now `calc(var(--spacing-ui-2) * 4 + 1rem)` (3rem at the default density), the width that keeps each icon where it is in the open sidebar.

### Fixed

- `cyr-checkbox`: a page rendered on the server announced an indeterminate checkbox as mixed before it hydrated, while the input was not indeterminate yet; `aria-checked` now appears once the input is in step with the state.
- Blocks: contrast and labels in states that open later. The cart, product, checkout, invoice list and data import use darker green, amber and red on tinted backgrounds; the plan you cannot switch to in billing is no longer dimmed; the days of the booking flow are named by their visible text.
- Blocks that create API keys, webhook secrets, recovery codes, invite links and share links use the browser's cryptographic random source instead of `Math.random()`, which can be predicted.
- `cyr-timeline`: the last event kept the minimum height and the bottom padding that separate it from the next one, leaving empty space under the timeline. The current event's halo was drawn outside the marker and got cut off inside containers that clip their content, such as an accordion; it is now drawn within the marker.

## [0.3.0] - 2026-12-10

### Added

- Sixteen authentication blocks, ready to copy with `npx @cyrvane/ui add <block>`: sign in (centered and split), single sign-on, choose account, sign up, forgot password, reset password, two-factor, two-factor setup, passkey setup, session lock, magic link, verify email, accept invite, workspace picker and onboarding. Their forms validate with Signal Forms.
- `animate` input in `cyr-message`: `false` shows and hides the message at once, without the entrance and exit animations, for a notice that is part of the page.

### Changed

- The MCP server links each block to its page, where the variants of one screen share a page (for example `/blocks/sign-in#split`).

## [0.2.0] - 2026-12-09

### Added

- Video component (`cyr-video`): a player with its own controls for the timeline, volume, picture in picture, theater mode and full screen, a settings menu for ambient mode (bias lighting), playback speed and captions, and 360° videos, all usable with the keyboard.
- 360° images in `cyr-image` with `projection="equirectangular"`, inline and in the full-screen view.
- Controlled mode (`controlled`) in `cyr-checkbox`, `cyr-toggle-switch` and `cyr-radio-group`: a change only emits `onChange`, and the value follows what the consumer passes in, so a handler can decline it.
- `onChange` output in `cyr-radio-group`, with `RadioGroupChangeEvent`.

### Changed

- The package's `homepage` points to the documentation site, https://ui.cyrvane.com.

### Fixed

- `cyr-checkbox`: after a click on an indeterminate checkbox, the native input's `checked` property could disagree with the drawn state and with `aria-checked`.

## [0.1.0] - 2026-12-09

First public version.

### Added

- Full component catalog for Angular 22.2 and later, styled with Tailwind CSS 4.
- Eight style presets and light and dark themes.
- English and Spanish texts, with support for other languages and right-to-left layouts.
- CLI (`init`, `add`, `list`) to copy components into a project.
- MCP server and `llms.txt` with the documentation for AI assistants.

[Unreleased]: https://github.com/Cyrvane/Cyrvane-ui/compare/v0.4.1...HEAD
[0.4.1]: https://github.com/Cyrvane/Cyrvane-ui/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/Cyrvane/Cyrvane-ui/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/Cyrvane/Cyrvane-ui/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/Cyrvane/Cyrvane-ui/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/Cyrvane/Cyrvane-ui/releases/tag/v0.1.0
