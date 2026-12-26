# Changelog

All notable changes to Cyrvane UI are recorded in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html). While the version is 0.x, a minor version may include breaking changes; they are marked as such.

## [Unreleased]

## [0.6.0] - 2026-12-26

### Added

- Theming: `--destructive-solid` and `--destructive-foreground` set the filled destructive buttons and badges. Without them the fill follows `--destructive`; in dark mode it is darkened when it is too light for white text, instead of being a fixed red.
- Documentation site: a [theme editor](https://ui.cyrvane.com/theme) for the colors, the type, the shape and the shadows of the components, in light and dark. It shows the changes on the components, on texts and on whole screens, checks the contrast of every pair of colors (WCAG AA) and corrects it, generates themes from a brand color, and has ready-made themes and a searchable font catalog. A theme can be saved in the browser, shared with a link, imported from its CSS and copied as CSS to paste in an app.
- Image editor: `cropChange` gives the crop frame each time it moves or changes size, and null when it is applied or cancelled, to show what is inside it elsewhere, such as a live preview.
- Overlay: `cyrLinkOverlay` and `cyrOverlayContains` say which panel was opened from inside another, and `cyrNextLayer` gives the next `z-index`, one sequence for every floating panel of the library.
- PDF viewer: the engine gets an `AbortSignal` as the second argument of `load`, to stop reading a document that is no longer needed. Existing engines keep working.
- Spreadsheet: formulas read whole columns and rows (`B:B`, `$1:3`) and sheet names with accents without quotes (`Nómina!B2`).
- Spreadsheet: `imported` in a cell of the data marks a formula of an XLSX file that the component cannot calculate, so a saved workbook keeps it.

### Changed

- Theming: the components follow the standard variables, so a theme with them can be pasted as it is: `--spacing` (paddings, gaps and heights), `--shadow-2xs` to `--shadow-2xl`, `--font-sans` and `--tracking-normal`, besides the colors and `--radius`. The `--ui-*` variables are still there and still win. An app that already changes one of these will see it in the components; `--font-sans` is now Inter unless the app sets it, and a colored shadow such as `shadow-lg shadow-red-500/20` needs its own value (`shadow-[0_10px_15px_-3px]`).
- Shadows: fields, checkboxes, radio buttons, toggles, the menu bar, outlined buttons and the slider thumb follow the shadows of the theme (`--shadow-xs` and `--shadow-sm`). Without a theme that sets them they are flat, as before.
- Charts: the series take their colors from `--chart-1` to `--chart-8`, as the theming guide said; before they only read `--ui-chart-*`, which still wins. The first series is now `--primary` by default, so the charts go with the theme; set `--chart-1` to give it another color. The other default values are the colors the charts already had, instead of grays. An app that defines `--chart-*` will see its charts, and its `bg-chart-*` utilities, with those colors.
- Key filter: its output `ngModelChange` is now `onFilteredInput`. With the old name it took the place of the output of `ngModel`: a number arrived as text, `updateOn` was ignored and, with strict templates, `[(ngModel)]` next to `cyrKeyFilter` did not compile. **Breaking:** an app that listened to `(ngModelChange)` on a field without `ngModel` has to use the new name.
- Confirm dialog and confirm popup: every `confirm()` gets one answer, given after it has closed. One that is replaced, closed with `close()` or `visible`, or destroyed calls `reject` with `CANCEL`; before, it never answered.
- Dialog, drawer, confirm dialog, command menu and popover: they do not close with an Escape that their content already used (`preventDefault`), such as the one that cancels the edit of a cell. Only the one on top closes.
- Toast: while a modal dialog is open the toasts show inside it, where their action can be pressed.
- Autocomplete: the text of the field follows the value, also with `[(value)]` and when the options arrive later. With `forceSelection`, a typed text that is the name of an option chooses it, in any case.
- Date picker: with `showTime`, a date typed without its time reaches the value when the field is left or with Enter. Months and years are chosen as a whole, and the arrows of the time go round inside the day.
- Input mask: the value ends at the last typed character; the empty positions of the mask are only shown.
- Input number: the number being edited uses the decimal sign of its language (`1,23`), also with `[format]="false"`.
- Input OTP: with an empty box in the middle, the value holds only the typed characters.
- Calendar: on touch screens a tap chooses a slot or opens an event, a long press drags, and a swipe scrolls. Timed events longer than a day show in each of their days, and those outside `startHour` and `endHour` are left out of the time grid.
- Table and tree table: empty cells and values that cannot be ordered go last in both directions. Accepting a cell or a row without changes emits nothing.
- Tree table and tree select: nodes with `selectable: false` are never selected through their parent, and disabled ones stay as they were.
- Virtual scroller: `rangeChange` is not repeated for the same range, and `endReached` fires again for another list of the same length.
- File upload: with `customUpload` each file is handed over once; the Upload button or `upload()` hands them over again to retry. In a plain HTML form the native input holds the queued files.
- PDF viewer: a `blob:` address is read and given an address of its own (a page with a content security policy needs `connect-src blob:`), and another document opens at page 1 unless `page` was set.
- Table of contents: the links hold the path and the query of the page, not only `#id`.
- Carousel: `padding.start` and `padding.end` follow the reading direction.
- Charts: the entries hidden in the legend stay hidden after new data, texts with only a date (`2026-01-05`) are local days, notes outside the plot are not drawn, and heatmap, radar and polar scales end at the largest value instead of at 1 or more.
- Spreadsheet: `filters` in `dataChange` holds the values without format (`10`, not `$10.00`), so a saved filter works in any language and currency; the ones saved by 0.5.0 are converted when they load. Pasted cells keep the allowed values and the read-only mark of where they land, and the ones that break a rule are skipped. Sorting, merging and deleting rows are refused when they would change read-only cells.
- Blocks: the point of sale, the checkout, the returns, the contract, the chat, the settings and the spreadsheets were corrected (see Fixed). Copy again the ones you use.
- Date picker: without `dataType`, a field that starts as `null`, `undefined` or `[]` gives dates, as its documentation says; before, it gave text. A field that is emptied goes on with the kind of value it had. **Breaking:** an app that expected text from a field that starts as `null` has to set `dataType="string"`.
- Input number: without `locale`, it uses the locale of the app (`provideCyrvaneUi`) before the one of the browser.
- Table and tree table: a click on a button, a link or a field inside a row does not select the row, and in the table it does not emit `rowClick`.
- Select and multi select: with `loading`, the panel stays open while the filter is being written in, without options to choose until they arrive.
- Cascade select: long lists scroll, and the submenus stay inside the window.
- Text editor: it keeps its own undo history, which starts again when a new value arrives from outside, and each tool emits one change. After an undo, the Redo of the menu of the browser can be disabled; the keys and the toolbar work.
- 3D viewer: the inspector shows long lists in parts, and the textures past a memory limit are left out.
- Spreadsheet: a command that changes the sheets, the rows, the order or the data confirms the open edit first; when its cell does not accept it, the command does not run and the editor stays open. Undo while typing takes back only what was typed.
- Spreadsheet: a merged cell counts as one for the keyboard, the clipboard, the fill handle and the formulas, and `setCell` on a cell it covers writes the merged one. A click on a column header selects that column alone, also under a merged title.
- Spreadsheet: XLSX files over 128 MB once inflated, or with more than about 2.4 million cells, are refused, and `toCsv()` throws past 50 million fields.

### Security

- Text editor: HTML made to hide part of itself (a form with fields named as the members of an element) went through the cleaning and could run a script when it was loaded as the value or pasted, and stayed in the value. **If you copied this component with the CLI, copy it again.**
- PDF viewer: a file that was not a PDF, such as an HTML page with the name of one, could run in the origin of the app with `native` or through "Open in a new tab". Every file is now opened as a PDF, whatever type it claims. **If you copied this component with the CLI, copy it again.**
- Spreadsheet: a small XLSX file or a saved workbook with extreme numbers, a pattern with many wildcards or a very long or nested formula could freeze the page or break the workbook. The numbers of a file have limits, patterns are matched in one pass, and a formula over 8,192 characters or 256 levels gives `#ERROR!`.
- Spreadsheet: the colors and the alignment of a cell are applied as single properties, so a saved workbook cannot add styles or make requests to another server.
- 3D viewer: a model whose nodes form a loop, point to missing ones or claim impossible sizes shows the error state or loads what is valid, instead of freezing the page.
- Table and spreadsheet: exporting a CSV with a long text of spaces after a sign took seconds.
- Text editor: undoing and redoing a drop brought back what the cleaning had removed (form fields, remote images, fixed positions), and it stayed in the value. **If you copied this component with the CLI, copy it again.**
- PDF viewer: a small file that claims millions of pages froze the page. A document of more than 20,000 pages shows the error state.
- 3D viewer: a small model could ask for any amount of memory for its images, or freeze the page with its inspector. Each image is decoded once, a few at a time and up to a limit.
- Calendar, charts and diagram: a color of the data could make the browser ask another server for a picture. Only colors are applied.
- Stack trace: a very long error text froze the page.
- Spreadsheet: small XLSX files made for it (nested texts, thousands of sums over whole columns, millions of empty cells, very long number formats) froze the page. The work of a calculation has one limit for all its formulas (`#NUM!` past it), and ranges cost only the cells in use.

### Fixed

- Date picker: the days fill the calendar, which left an empty strip at the right when it was `inline` in a wide container, and keep their shape when `--spacing` or the control heights change. Two months stack on narrow screens.
- Toggle switch: the thumb stays inside its track when `--spacing` changes.
- Chat: the message box has the height of its button and follows `--spacing`, as the other fields do. Auto resize: where the browser does not size the field by itself, it is measured again when its width or its padding changes.
- Floating panels: closing one just before its page went away could throw an error when its animation ended.
- Every field: when the `FormControl` or the form group is replaced (another record is loaded), the fields show the errors and the required mark of the new one.
- Input number: in languages with a decimal comma, typing in a field with decimals multiplied the number by a thousand (1.23, then 5, gave 1235). `1e5`, the typographic minus and repeated group signs are read as written.
- Date picker: deleting a digit in the middle of a date moved the others and gave another date; a typed time was lost; pasting `2026-12-25` gave another year; `timeSeparator` was not read back; and a disabled inline calendar could be changed.
- Autocomplete: leaving the field without typing, with `forceSelection` and no suggestions, emptied the value. A delayed search no longer opens the panel after leaving the field.
- Select with `editable`: a text that is the value of another option can be typed, and leaving the field does not change a numeric value.
- Select, multi select, tree select, cascade select and date picker: leaving the field from its panel marks it as touched. The arrow closes an open panel. Tab from the filter goes on to the next field.
- Cascade select: it could be emptied while disabled. Input tags: pasting added tags while read-only. Radio button and checkbox: loose ones that share a control stay in step.
- Floating panels: they open in the right place in a dialog with any `position`; a menu, a select or a confirmation opened from a popover works; and a panel opens over the one it was opened from.
- Dialog, drawer and confirm dialog: cancelling the file picker of a field inside them closed them; `closeGuard` and `closeOnEscape` hold when Escape is repeated; one opened right after another closed stays open; and the focus goes back when they are removed from the page.
- Escape with an open list, calendar, menu, gallery or image preview closes that one, not the dialog that holds it. Enter and Escape are left to the input method in more fields.
- Confirm dialog: `confirm()` called from `accept` or `reject` shows the second confirmation.
- Menubar and mega menu: they open with a tap and go on with the keyboard after the mouse. Focus trap: two active ones no longer call each other forever. Hotkeys: they work with Cyrillic, Arabic and French keyboards.
- Toast: in Safari, closing one with the keyboard stopped the timers of the others.
- Spreadsheet: copying one formula to several cells (Ctrl+D, Ctrl+R, paste, Ctrl+Enter) gave the same reference in all of them. Amounts such as 361733.09 no longer show extra decimals. Opening and accepting a cell never changes it, in any language. A cut follows the rows inserted meanwhile, and the rows hidden by a filter are left alone. `readonly` stops sorting, undo and redo. A pending `dataChange` is sent when the component is destroyed.
- Spreadsheet: `VLOOKUP`, `MATCH`, `XLOOKUP`, `INDEX`, `IFERROR`, `WEEKDAY` and `SUBSTITUTE` give the result of other spreadsheet programs in more cases; the references follow inserted rows and renamed sheets; and only the formulas that depend on a change are computed (2,000 lookups: from 6 seconds for each edit to a few milliseconds).
- Spreadsheet, XLSX files: dates with a language mark, files that count from 1904, functions with a prefix and cells without an address are read; sheet names stay unique and match the formulas when saving.
- Table: a virtual table scrolled down showed "No results" for seconds after filtering; a table inside an expanded row broke the fixed columns and the keyboard of the outer one; the keyboard skips collapsed groups; and a broken saved state no longer leaves it empty.
- Tree table: after expanding a row, the keyboard acted on another one. Sortable list: the arrow keys move the item.
- Sortable list, kanban, order list and pick list: when the data changes during a drag, the item that was picked moves, or none.
- Order list: moving thousands of selected items is fast. Tree: a disabled node cannot be dragged, and the fields inside a node receive the keys.
- Charts: one invalid number or date no longer breaks the whole chart. A donut with one slice of almost everything keeps its hole. The area of the right axis is filled from its own base.
- Diagram: drawing and moving a diagram of 70 nodes that are not aligned went from seconds to milliseconds. Arranging twice, or deleting a node while it moves, keeps the undo history right. A second finger no longer blocks it.
- 3D viewer and 3D charts: changing `src` while a model loads shows the last one, mirrored parts are drawn, and the WebGL context is given back when they are removed.
- Calendar: dragging an event that ends at midnight or the next day keeps its length, and every day can be reached with the keyboard.
- Table of contents: a click changed the address to the home page. Carousel, tabs and resizable panels follow right-to-left pages.
- Image editor and color picker: they can be dragged on touch screens; a new image starts without the crop of the one before; and the keyboard keeps the proportion.
- Video: it goes on after changing `src`, and live streams and the sound of the native controls are right. Gallery and carousel: they no longer go blank when the list gets shorter. PDF viewer: files that fail to load give back their worker.
- File upload: `required` no longer blocks a plain HTML form with files queued. Signature pad: it no longer shows a signature that the value does not have. Stack trace: the message is kept when it holds an `@`.
- Point of sale block: a sale is charged once whatever is done while the payment runs. Checkout block: an order needs a valid address and is charged the total that was shown. Order tracking block: a refund counts the quantity, the discount and the tax.
- Spreadsheet blocks: prices and hours stay with their record after sorting or deleting rows. Contract block: suggestions that overlap are accepted and rejected without breaking the text. Chat block: changing the chat while it answers, and stopping the dictation, work.
- Blocks with destructive actions (delete an appointment or a card, refund, remove a passkey or the text messages) ask first, as the others do.
- CLI: on Windows the packages are installed with their version range, and a name that does not exist is always reported as such. MCP server: `list_blocks` with a category counts the blocks it lists.
- Every field: its error follows the changes made with `emitEvent: false`.
- Input number: a field entered with Tab stays selected, so what is typed replaces the number instead of being added to it ($95.00, then 50, gave $9,550.00).
- Autocomplete: while the suggestions of the typed text have not arrived, Enter, Tab and the arrows do not choose one of the search before.
- Menu, tiered menu and context menu: declared outside the dialog that opens them, the presses went through them to the dialog.
- Accordion, collapsible, panel and fieldset: the list or the calendar of a field inside them is no longer cut.
- Table and tree table: in Safari, decimals can be typed in a number filter.
- Charts: the first click or tap gives the value that was pressed, not the first one.
- Diagram: the fields and buttons inside a node can be used, with their keys; Backspace in a field deleted the node.
- Text editor: undoing a list deleted its text, and what was typed after making one went to its start.
- Calendar: in right-to-left pages, a click, a drag and the arrow keys act on the day they point at.
- Spreadsheet, XLSX files: a formula that cannot be calculated here shows the value of the file, and goes back to the file as it came. Before, common files opened with `#ERROR!`.
- Spreadsheet: adding, copying or deleting a sheet, inserting rows or sorting while a cell was being edited wrote its text in another cell, over other data.
- Spreadsheet: the cells covered by a merged one took values that nobody saw and formulas added up.
- Spreadsheet: the commands of the menu opened with a right click on a header act on that column or row, not on the one of the active cell.
- Spreadsheet: in right-to-left pages the grid went blank when it was scrolled, and the rows had no numbers.

## [0.5.0] - 2026-12-21

### Added

- Spreadsheet component (`cyr-spreadsheet`): cells with formulas (63 functions, references to other sheets, circular references caught), several sheets, formats for numbers, currency, percent and dates, borders, merged cells, frozen rows and columns, sorting, filters, conditional formats, allowed values and read-only cells. It copies and pastes with other spreadsheets, fills series with its handle, undoes every change, opens and downloads XLSX and CSV files, and draws only the cells in view, so 100,000 rows stay smooth. `dataChange` and `cellsChange` give the content to save.
- Spreadsheet blocks: a budget by category with what is left and the categories over budget, a sales forecast whose chart follows its assumptions, a weekly timesheet per person and project that checks the hours before it is sent, and a bulk price editor with a review of the changes before saving.
- Translations of the components' texts in nine more languages, each in its own entry point so an app only loads the ones it uses: `@cyrvane/ui/locales/de`, `fr`, `it`, `pt-br`, `es-es`, `ru`, `tr`, `zh-cn` and `ar`. Use them with `inject(CyrI18n).use(CYR_TEXTS_DE, 'de')` or `provideCyrvaneUi({ texts: CYR_TEXTS_DE, locale: 'de' })`.
- Avatar: `size="2xl"` (128 px), for pages where the photo is the subject, such as a profile.
- Toast: `CyrToastService.update(id, changes)` changes a toast on screen in place, such as "Saving…" that turns into "Saved", and restarts its time to close; and `action` adds a button such as "Retry" or "Undo".
- Notification center: `unreadCount` shows the unread notifications in all when the list holds only the latest ones, `closeOnItemClick` closes the panel when one is opened, and `markedRead` and `markedAllRead` tell when they are marked as read, to save it.
- Table: `fixedLayout` keeps the columns at the widths of `width` instead of following their content, so changing the rows or the page does not move them.
- Global size of the controls: `provideCyrvaneUi({ size: 'sm' })` (or `CyrConfig.configure({ size })` at runtime) gives `sm`, `md` or `lg` to every control without a `size` of its own: buttons, split buttons, text, number, password, OTP and tag fields, textareas, selects, multi selects, cascade and tree selects, autocomplete, date pickers, checkboxes, radio buttons, switches, toggle and select buttons, and the buttons of the confirm dialog. `md` by default, as before.
- Dialog: `closeGuard`, asked before the dialog closes from inside (Escape, its close button, a click outside); `false`, or a promise of `false`, keeps it open, so a form can confirm before losing unsaved changes.
- Popover: `showAt(x, y, event)` opens it with its corner at a point, as a context menu from a right click, turned to the side where it fits and without the arrow.

### Changed

- Table: a body wider than its box (it scrolls sideways) can be focused to scroll with the keyboard, as one with `scrollHeight` already could; with a `caption` it is a region named by it.
- Table and tree table: the search of the toolbar has the size of the controls (`md` by default, 40 px) instead of a fixed 32 px, so it lines up with the fields and buttons next to it.
- File upload: the default Spanish drop text is neutral Spanish instead of the Rioplatense form.
- Password: the default Spanish prompt uses the same formal address as the other texts.
- Table and tree table: fixed columns no longer draw a line of their own. Like the other columns, they have lines only with `gridlines`.
- Dialog: the footer no longer adds its own space above the buttons; the gap that separates it from the content is the same as between the header and the content.
- Table and spreadsheet: `toCsv` and `exportCsv` write an apostrophe before a text that a spreadsheet program would run as a formula (see Security). `escapeFormulas: false` gives the text as before.
- Spreadsheet: a typed number is read with the separators of its language only where they are well placed. In Spanish or German, `3.14` is 3.14 (before, 314) and `25.12.2026` is a date; in English, `1,5` stays a text (before, 15).
- Country flag: the flags are SVG files of the package, read from the `flags` folder of the app (`flags/ar.svg`), instead of images of an outside server, so no request leaves the site. The CLI copies them to `public/flags` with the directive or with a field that shows flags; with the package installed from npm, add `{ "glob": "*.svg", "input": "node_modules/@cyrvane/ui/flags", "output": "flags" }` to the `assets` of `angular.json`. **Breaking:** an app that showed flags without these files has to add them, or point `CYR_COUNTRY_FLAG_SRC` to its own source.
- Dialog and confirm dialog: the page scroll is blocked on the `html` element, with the lock they now share with the drawer, instead of on `body`.
- Paginator: when `page` points after the last page (the total dropped after a filter or a deleted row), it shows the last page instead of a range that does not exist; `page` itself is not changed.

### Fixed

- Select, autocomplete, multi select, date picker and the other fields with a panel: inside a modal dialog their open panel no longer stretches the dialog's content (a scrollbar appeared when opening the list or the calendar). It floats over the dialog, next to its field, and still works inside it. `cyrFloatInModal` and `cyrModalOf` do the same for panels of an app.
- Tooltip: it turns to the other side when it does not fit, moves along the edge to stay inside the window, and its arrow keeps pointing at the element; before, near an edge it was cut and the arrow pointed beside it.
- Popover, select and the other floating panels: they are placed again when their content changes size after opening, so a panel whose content renders late no longer opens on the side where it does not fit. When a panel fits on neither side of its element, it goes on the side with more room and is pushed inside the window; a popover then hides its arrow.
- Right-to-left languages: the fields keep their icons and buttons at the end of the text, as the language reads. The password toggle, the clear button, the arrow of selects, the icons of text fields and their room, the steppers of number fields, the button of the date picker and the dropdown of autocomplete use the logical sides (start and end), and the options of selects, multi selects, autocomplete, listbox and tree select align to the start.
- Sidebar nav: submenus can hold submenus of their own, at any depth. The parents of the current page open with it and show as current while closed.
- Tree: with drag and drop, the middle of a row where nothing can go inside (`canDrop` refuses it) drops before or after it, by the half, instead of dropping nowhere.
- Sidebar nav: a submenu opened by itself only when the items changed, not when the current page changed to one of its items (a link elsewhere on the page, the browser's back); it opens then too. While it is closed or the sidebar shows only icons, its parent shows as current.
- Color picker: when the app kept the picked color written another way (without the alpha, in upper case), dragging over dark colors moved the hue on its own; the hue now stays while it is the same color.
- Date picker: with `showOnFocus` (the default), closing the panel with Escape or after picking a date put the focus back on the field and opened the panel again; it stays closed now.
- Date picker: the month title capitalized every word ("Diciembre De 2026"); only the first letter is now.
- Tooltip: after a click on its element (such as an item of a collapsed sidebar), the tooltip stayed on screen once the pointer left, because the click had focused the element. Only focus reached with the keyboard keeps it open now.
- Table: the empty message of a table wider than its space was centred on the whole width and could be out of view; it now stays centred in the visible part while scrolling sideways.
- Dialog and confirm dialog: a click on the padding of the dialog closed it as if it were the dimmed area; only a click outside the dialog closes it now.
- File upload: in `basic` mode, a file of another type or over `maxFileSize` was refused without a word; it now shows the same message as the `advanced` mode.
- Spreadsheet: a formula without the values its function needs, such as `=INT()` or `=LEFT()`, gives `#VALUE!`; before, it broke the whole sheet, and a saved workbook with one could not be opened.
- Spreadsheet: `EDATE` from the 31st gives the last day of the month it lands on (it skipped to the next one); comparing texts tells accents apart (`"María"` is not `"Maria"`); `MIN` and `MAX` take any number of values; a reference past the last row or column (`XFE1`) is no longer read as another cell, and a range over five million cells gives `#NUM!` instead of freezing the page.
- Spreadsheet: editing a text that looks like a number or a formula (`00123`, `=1+1`) and pressing Enter keeps it a text; cutting a range no longer empties its read-only cells, nor the cells whose destination is read-only; pasting an empty clipboard no longer clears the cell; a pasted or imported table larger than the sheet is cut at its last row and column.
- Dialog, confirm dialog, drawer and command menu: a press that starts inside (selecting text with the mouse) and ends on the dimmed area no longer closes them; both the press and the release must be outside.
- Dialog and confirm dialog: Escape in a dialog inside another closes only the inner one. With several open, the page scroll comes back when the last one closes, in any order (it could stay blocked, or come back too early).
- Drawer: removed from the page while open (its `@if` turns false, the route changes), it left the page without scroll.
- Popover, confirm popup, split button, notification center, tooltip and the fields with `appendTo="body"`: inside a modal dialog their panel was drawn under the dialog and could not be used, because it went to the body, which is inert and behind while a modal is open. It now goes into the dialog of its element, next to it.
- Hover card: opened from the app with `[(open)]`, it was not placed next to its element and did not follow it on scroll.
- Text, password, OTP, tag, color and number fields, textarea, select, autocomplete, date picker, slider, knob and file upload: a form control without a value (`undefined`) is an empty field; before, some showed "undefined" or failed.
- Date picker: a typed date before `minDate`, after `maxDate` or on a disabled day is no longer taken as the value; `yy` in `dateFormat` writes the year with two digits, the same it reads; Page Up and Page Down from the 31st go to the last day of the shorter month instead of skipping it.
- Color picker: a hex text that is not a color (`#zzz`) is refused instead of becoming white, `#rgba` is read, and `rgb()` values over 255 are capped.
- Tag field: `remove()` does nothing while the field is disabled or read-only.
- Select, multi select, autocomplete, tag field, mention, listbox, tree select and command menu: while an input method composes a character (Chinese, Japanese, Korean), Enter, Escape and the arrows confirm the character instead of picking an option or closing the list.
- Command menu: the shortcut no longer fires with Alt or Shift also pressed, which on some keyboards types a character.
- Math expression: a name that every object has, such as `constructor` or `toString`, is an unknown name instead of an error that stopped the page. The same in the terminal, where a command that fails now prints its error.
- Avatar: after an image that failed to load, a new `src` is tried; before, it kept the initials.
- Image editor and PDF viewer: when `src` changes before the last one loads, the one that arrives late no longer replaces the new one; a document still loading when the viewer is removed is closed.
- Charts: a value that is not a number (`NaN`, `Infinity`) is a gap, like `null`; before, one of them set the scale of the whole chart to 0–1. An axis of time or of numbers without valid values no longer breaks, and the ticks of an axis always end, also with very large numbers (the page could freeze).
- Slider, knob and image editor: a drag the browser cancels (a scroll on a touch screen, a call coming in) ends there instead of staying stuck to the pointer.
- File upload: a request that runs out of time or is aborted no longer leaves the component uploading forever, and the thumbnails of the files a form removes are released.
- Table: a saved state (`stateKey`) that is broken or from another version is ignored part by part instead of leaving the table empty on every visit; a Shift click selects from the row clicked before, also after sorting or changing the page.
- Dialog and confirm dialog: Tab also reaches editable content, summaries and media inside them.
- Split button: Escape closes the menu when the focus is still on its button.
- Mega menu: the arrow keys skip a disabled entry instead of stopping on it.
- Shortcuts: a combination with Alt on a Mac, or with Shift and a digit, matches the key that was pressed, whatever character it types.
- Number field: a pasted or typed number is read with the separators of its `locale` (`1.234,56` in Spanish, `1,234.56` in English); with both signs, the last one is the decimal sign.
- OTP field: the code the browser fills in from a message goes to all the boxes; only its first character was kept.
- Countdown: a moment that is not a date shows zeros and does not emit `finished`.
- CLI: `init` and `add` add the `@ui` alias to a `tsconfig.json` written with any spacing or with empty `paths` (they could finish without adding it), accept the Tailwind import with options, and check the files they will change before installing or copying anything, so a failure no longer leaves the project half changed.

### Security

- Table and spreadsheet: in the CSV they export, a text that starts with `=`, `+`, `-` or `@` gets an apostrophe before it, so a value typed by a user cannot run as a formula in the program that opens the file. Numbers are left as they are.
- Spreadsheet: opening an XLSX file unpacks only the parts it reads and stops at 256 MB, so a small file made to unpack into gigabytes cannot take the memory of the page.
- Diagram and signature pad: colors and the address of the background image are escaped in the SVG they export; a value with a quote could add markup to the file.
- Command menu: an item whose `url` would run a script is ignored.
- Text editor: content dragged into the editor is cleaned like pasted content.
- 3D viewer: the options of `cyrLoadGltf` (credentials, headers) go only to the server of the model, not to other servers the file names. A model or an HDR image with sizes that make no sense is refused instead of asking for all the memory.
- Map: the embedded map receives the origin of the page instead of its whole address.
- CLI: `path`, `blocksPath` and `style` of `cyrvane-ui.json` must be inside the project.
- Spreadsheet: a very long text typed or pasted in a cell (thousands of digits or spaces) is read in one pass; the patterns that looked for a number or an amount of money could keep the page busy.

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

[Unreleased]: https://github.com/Cyrvane/Cyrvane-ui/compare/v0.6.0...HEAD
[0.6.0]: https://github.com/Cyrvane/Cyrvane-ui/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/Cyrvane/Cyrvane-ui/compare/v0.4.1...v0.5.0
[0.4.1]: https://github.com/Cyrvane/Cyrvane-ui/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/Cyrvane/Cyrvane-ui/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/Cyrvane/Cyrvane-ui/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/Cyrvane/Cyrvane-ui/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/Cyrvane/Cyrvane-ui/releases/tag/v0.1.0
