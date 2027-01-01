# Website Generator Project Plan

Section 10 sets which version each feature ships in. The other sections describe the full product.

Studio ships Blank and the 25 editable starters in catalog categories 1–5. Categories 6–10 are reference designs for the shared library. The 212 named library variants can be added from Blank, reused in templates, and saved in combinations. See the [reUseMe Design Catalog](reUseMe%20Design%20Catalog.md) for acceptance criteria. The release sections describe milestones and later options.

## 1. Product scope

Build a browser-based editor that turns a user's template, content, assets, and design choices into an independently runnable website source ZIP. The platform is a static web app. All editing, preview, validation, and packaging happen in the browser without AI, a backend, a database, or automatic data persistence.

Users can export static websites, React projects, or source for websites served by Flask or FastAPI. Those Python servers run on the user's machine or infrastructure after export. Both Python adapters work without a database and include an optional form handler that validates each request and discards its data after responding.

Edits, files, undo history, and custom templates live in the current tab's memory. Refreshing, closing the tab, or starting a new project clears that state. To protect their work, users can **save a project file** to their own device and open it later. Before a user resets or leaves a session with unsaved edits, show a warning where the browser permits it. The generator provides no website hosting or deployment.

### Who it is for

| User | Need | How the product serves it |
| --- | --- | --- |
| Beginner (student, shop owner, job seeker) | A working site without writing code | Guided setup, templates, visual editing |
| Freelancer or designer | Fast client drafts with custom branding | Theme presets, reusable sections, project files |
| Developer | A clean starting codebase | Stack choice, source editor, readable exports |

### Core promises

- Anything added by a template can be edited, hidden, or removed.
- Changing the design never loses content without a preview and an undo.
- Exported code runs without the generator and is readable enough to maintain by hand.

## 2. User workflow

1. Start a new project, or open a saved project file.
2. Choose a sector and starter template or start blank. In v2, users can also create a template. Choose single-page or multipage.
3. Select an export stack and see why it is recommended. Content and design carry over when switching stacks; manual code edits that need attention are listed first.
4. Fill in **Site details** once: name, logo, photos, headline, about text, contacts, social links, and color scheme. Matching fields stay linked until overridden. Reset any override to the shared value.
5. Customize in the visual editor: add, remove, and rearrange items, change styles, and add animations and interactions.
6. Check desktop, tablet, and mobile widths. Optionally inspect or edit the generated code.
7. Resolve blocking errors, acknowledge warnings, and download the ZIP.
8. Follow the README to install, run, and build the site locally.

## 3. Technology stack

| Layer | Planned technology |
| --- | --- |
| Generator app | React, TypeScript, Vite, CSS modules, and CSS custom properties |
| Session state | Zustand in memory, with typed commands for undo and redo |
| Model and validation | TypeScript and Zod schemas for project, template, asset, and configuration data |
| Editor controls | React Aria primitives where useful, dnd-kit with keyboard controls, and CodeMirror 6 |
| Preview | Sandboxed iframe, typed message protocol, and native CSS media queries |
| Image processing | File API, image decoding, Canvas, and typed arrays |
| Export | TypeScript adapters that construct source files, and JSZip for packaging |
| Responsiveness and interactions | Native CSS, Web APIs, and JavaScript; Web Workers for expensive processing |
| Quality checks | ESLint, Prettier, Vitest, Testing Library, Playwright, and axe-core |
| Toolchain and release | Node.js 24 LTS or newer (the same major version locally and in CI), npm lockfile, CI for tests and sample exports, static build of the generator |

Lock compatible dependency versions when implementation begins. The generator toolchain is independent of the export stack.

### Export stack matrix

| Release | Export option | Local workflow |
| --- | --- | --- |
| v1 | HTML, CSS, and JavaScript | Serve with a local static server; command in README |
| v1 | React with Vite (JavaScript or TypeScript) | Install, start Vite, build a static output directory |
| v2 | Flask with Jinja | Virtual environment, pinned requirements, `python -m flask --app app run --debug` |
| v2 | FastAPI with Jinja and Uvicorn | Virtual environment, pinned requirements, `python -m uvicorn app:app --reload` |
| v3 | Vue and Svelte with Vite | Framework-native components and static build |
| v3 | Next.js static export and Angular browser-only build | Documented static-mode constraints |
| v3 | Tailwind CSS and Bootstrap | Styling options on explicitly tested base stacks |

All v1 and v2 adapters support both site structures. A capability matrix filters stack, styling, and form options. Recommend static HTML for simple sites, React for component-driven layouts, Flask for Python-rendered sites, and FastAPI when typed request handling or an API extension point is needed. Target Python 3.14 for both Python adapters and test pinned dependencies against it. Express, Django, PHP, and separate frontend/backend bundles are outside the current plan.

### Export engineering rules

- All adapters read one shared, versioned site description, so a new component is defined once and rendered per stack.
- The browser cannot run npm or pip. Generate and test lockfiles and pinned requirements in CI for each supported combination, and ship them with the adapter. Block combinations that have no tested set.
- For multipage React exports, include a build script that prerenders each route, and test direct page loads.
- READMEs state that `--debug` and `--reload` are for development only, and give a production start command.

## 4. Templates and component editing

### Template lifecycle

- In v1, built-in templates open as fully editable projects. In v2, users can also open them as reusable in-memory template drafts and edit their name, category, defaults, content fields, sections, layout, assets, design tokens, and recommended stack.
- In v2, users can create a template from scratch or from the current project. Duplicate, rename, preview, and reuse session templates, with clear labels showing template or project mode.
- Starting a project copies the template into an independent project. Applying another template shows what will be replaced and can be undone.
- Add library sections, edit fields and layout, reorder by drag and drop or keyboard, duplicate, hide, lock, rename, and remove. Convert sections into reusable components.
- Provide a designed blank template. Keep definitions data-driven, with tested defaults, licensed assets, and editable placeholders.

### Template catalog

| Design catalog | Available starters |
| --- | --- |
| Blank | Start with an empty canvas and add elements or combinations |
| 1. Portfolio and personal | Personal Portfolio, Résumé / CV, Photography Studio, Developer Portfolio, Creator Link Page |
| 2. Business and services | Corporate Business, Creative Agency, Consultant / Coach, Construction and Home Services, Law and Accounting Firm |
| 3. Store and commerce | Online Store, Digital Downloads, Fashion Boutique, Electronics and Gadgets, Grocery and Organic |
| 4. Technology and apps | SaaS Landing, Product Launch, Mobile App, Developer Tool and Docs, Waitlist / Coming Soon |
| 5. Food and hospitality | Restaurant / Café, Bakery, Fine Dining, Hotel and Resort, Food Truck / Cloud Kitchen |

Each starter has three coordinated theme variants. Categories 6–10 are reference compositions for shared elements. The library includes directory elements and disabled sign-in and signup mockups labeled “Demo only.” Accounts, payments, and shared data require services the site owner configures.

### Single-page and multipage

- Every starter supports both layouts.
- Single-page: anchor navigation, stable section IDs, and offsets for sticky headers.
- Multipage: add, duplicate, rename, reorder, and remove pages; set home page, slugs, per-page SEO, navigation visibility, and shared header and footer.
- Convert in either direction with a preview of moved sections and changed links, collision handling, and undo.
- HTML exports use relative links; React exports prerendered pages; Flask and FastAPI use Jinja templates with explicit routes. Validate links, anchors, asset paths, and missing-page behavior.

### Component library

- **Core (v1 and v2, see section 10):** navigation, hero, about, service cards, feature and product grids, gallery, carousel, testimonials, pricing tables, FAQ accordion, forms, pagination, search and filters, team cards, call-to-action banner, social links, footer, cart interface.
- **Additional in v2:** blog cards, static stats, timeline, data table, tabs, and configurable video or map embeds.
- **Additional in v3:** animated counters, modal, breadcrumbs, cookie consent layout, progress bars, announcement bar, before/after image slider, download button, floating chat or WhatsApp link, back-to-top button, countdown, and expanded login, checkout, and dashboard layouts.
- Each component defines typed fields, defaults, layout variants, accessibility expectations, and renderers. Exports include only the components and assets used.

## 5. Editor features

### Editing items on the page

- **Add:** an "Add" panel with searchable, previewed sections and elements; drag onto the page or insert between sections.
- **Select:** click any item to open a toolbar with edit, duplicate, move, hide, lock, animate, and delete.
- **Layers panel:** a tree of pages, sections, and elements for reaching hidden or overlapping items.
- **Remove safely:** delete any section or individual element (button, image, card, menu link). Warn when other links point to it, and allow undo.
- **Copy style:** apply one item's styling or animation to others.

### Capabilities

| Area | Planned capabilities |
| --- | --- |
| Content | Site name, logo, favicon, photos, products and prices, galleries, headings, body text, buttons and links, navigation, contact details, social links, testimonials, FAQ, team, services, plans, blog entries, map details, copyright, SEO metadata. Reorder repeatable items. Currency, date, and number formats. CSV import for products, menu items, and team lists |
| Assets | Device upload, external image URLs, placeholders, crop, resize, rotate, focal point, basic filters, compression, alt text. If a URL cannot be imported because of browser restrictions, offer upload or an external reference with a warning |
| Color and typography | Ready-made color schemes and custom ones for primary, secondary, accent, background, text, border, button, hover, and gradient colors. Light and dark themes, palette extraction from an uploaded image, contrast feedback, export and import of a theme. Fonts, sizes, weights, line height, spacing, alignment, case, breakpoint overrides |
| Layout | Container widths, spacing, grid and flex presets, columns, radius, borders, shadows, background images and overlays, sticky navigation, per-device order and visibility |
| Component styling | Project defaults with page, section, and element overrides; variants; hover, focus, active, and disabled states; reset to inherited |
| Preview | Desktop, tablet, mobile, and custom sizes; full screen, zoom, rotation, state preview, side-by-side code |
| Session | Undo, redo, in-memory snapshots, reset with confirmation, unsaved-changes indicator |
| Usability | Guided setup, contextual help, command search, keyboard shortcuts and section management, visible focus, translatable interface strings |

### Animations

- Presets: fade, slide, zoom in v1; rotate, bounce, flip, parallax, typing, count-up, stagger, page transitions, and optional Lottie in v3.
- v1 triggers: page load, scroll into view, and hover with a matching keyboard focus effect. Controls cover direction, duration, delay, and easing.
- v2 adds click triggers, repeat, scroll offset, sequencing, and per-device settings. Additional planned controls include distance and copying animations between items.
- Add, edit, disable, or remove animations per item. Preview one item or the whole page. v2 sequencing adds ordering controls.
- Every animation has a reduced-motion fallback. Warn when heavy or repeated motion may hurt performance.

### Saving project files

- Export one `.siteproject` archive containing the versioned project model, assets, session templates, and source overrides.
- Opening it validates schema, version, paths, file types, and sizes before replacing the current session. Older versions are migrated; unknown versions are refused with a message.
- Nothing is stored automatically or uploaded. The user decides when and where to save.

### Source editor and synchronization

- File tree, tabs, syntax highlighting, completion, search and replace, and diagnostics for HTML, CSS, JavaScript, JSX, TypeScript, TSX, JSON, Python, and Jinja. Copy or download single files.
- The visual model drives generated source.
- **v1:** code is view-only, with copy and download.
- **v2:** editing a file marks it as overridden. Later visual changes to that file show a diff, and the user keeps their version or regenerates it.
- **v3:** three-way merge, and mapping supported code edits back into the visual model.
- Template replacement and stack changes follow the same rules.
- The design preview follows the visual model. v2 also offers a sandboxed HTML/CSS source preview with bundled images. Run exported projects locally to verify scripts, forms, React, Flask, and FastAPI source changes.

## 6. Functional features across exports

| Feature | Behavior |
| --- | --- |
| Search, filters, sorting, FAQ | Work on bundled content, with editable labels and empty states |
| Pagination and load more | Numbered, previous/next, or load-more; items per page and optional URL state; works with search and sorting. Server-side pagination for Python exports in v3 |
| Lazy loading | v1 uses native lazy loading with set dimensions for below-the-fold images and iframes, and loads above-the-fold images immediately. v2 adds placeholders, responsive image sizes, and deferred rendering |
| Carousels | Add, edit, reorder slides; slides per device, controls, indicators, transition, swipe, loop, autoplay, captions; keyboard, pause, and reduced-motion support |
| Shopping cart | Quantity and removal controls. Exported stores keep product IDs and quantities in sessionStorage so the cart survives page navigation in the same tab. The generator and its preview use memory only. Checkout is a labeled layout with setup guidance |
| Forms | Accessible labels and local validation; delivery, subscriptions, bookings, and uploads need an integration set up by the site owner |
| Auth, payments, comments, reviews | Interface components with example content; real behavior needs external services |
| Downloads, links, media, maps | Bundled assets and configured URLs; setup-needed state for missing targets |

### Form builder and submission

- In v1, add, remove, and reorder text, email, phone, number, date, time, textarea, dropdown, radio, and checkbox fields. Edit labels, placeholders, help text, and options, and set required fields and basic limits.
- In v2, add conditional fields, multistep forms, file fields, and password fields. Keep password collection out of v1 forms that can submit to a configured endpoint. The disabled signup mockup is display-only.
- Planned presets include contact, newsletter, booking, appointment, feedback, and registration. Support field messages, loading, success, and failure states, focus on errors, and keyboard navigation.
- Static exports validate locally or submit to a user-configured endpoint. Flask and FastAPI can add a POST route with matching server validation. The built-in handler does not store, email, or forward submissions.
- File fields validate locally in preview and with a blank endpoint. Every export stack can submit files by multipart POST to a user-configured HTTPS endpoint, with HTTP allowed for loopback testing. The configured service owns file verification and storage. The bundled Python form handlers accept ordinary form fields.
- Python handlers enforce request size limits, CSRF protection, a honeypot field, and escaped output. Password routes also enforce rate limiting and the destination, transport, and data-handling rules in section 10.
- The preview simulates success and error states.

Integrations have a documented configuration hook. Browser-visible configuration holds public values only; private keys never appear in client code.

## 7. Architecture and data flow

```mermaid
flowchart LR
    Catalog[Template catalog] --> Model[In-memory project model]
    Editor[Visual editor] <--> Model
    Assets[Image assets] --> Model
    ProjectFile[Project file on user device] <--> Model
    Model --> Preview[Sandboxed design preview]
    Model --> Adapter[Export adapter]
    Adapter --> Files[Virtual project files]
    Code[Source overrides] --> Files
    Files --> Checks[Browser validation]
    Checks --> Zip[ZIP download]
```

- Version the model: site structure, routes, shared layouts, sections, props, form schemas, style tokens, animations, assets, and SEO. Use stable IDs. Model shared Site details and per-field overrides from step 1 so fields can be reset to the shared value.
- Keep templates, rendering, file generation, validation, and packaging independently testable. Share design tokens and behavior across preview and adapters.
- Render from validated data with normal escaping. Never execute input templates. Isolate source preview from the app origin and validate messages. No package installation or build commands in the browser.
- No local storage, session storage, IndexedDB, service-worker storage, cookies for project data, analytics, or upload endpoints. Revoke object URLs when discarded. External images may contact their host.
- Validate image bytes; limit formats, file size, dimensions, and total size; handle SVG only under a constrained policy. Reject path traversal, duplicate or unsafe file names, unsafe URL schemes, and invalid CSS values.

## 8. Export contents and README

Every ZIP includes a project root with source, reusable components, styles, assets, public directory, README, `.gitignore`, license notices, and example environment settings where needed. Add manifests, lockfiles, build scripts, language configuration, and basic tests where the adapter calls for them. Python ZIPs include the app entry point, pinned requirements, Jinja templates, static assets, routes, and selected form handlers.

Provide title, description, Open Graph, Twitter card, and language metadata, robots rules, sitemap, and relevant structured data. Ask for the public URL or list canonical and sitemap setup in the checklist; keep example URLs out of active metadata.

Each README covers description, stack, requirements, installation, environment, development, build and production commands, folder structure, customization, integrations, limitations, troubleshooting, license, and how to update the source. A downloaded project runs without contacting the generator. Regenerating needs the live session or a saved project file.

## 9. Validation, quality, and release checks

| Check | Browser export gate | Development verification |
| --- | --- | --- |
| Structure | Required inputs, supported combinations, unique slugs and IDs, navigation targets, form definitions, references, assets | Unit-test rules; validate every template in both structures |
| Files and source | Safe paths and URLs, required files, valid manifests, resolvable imports, configuration keys, syntax | Install locked dependencies and build each adapter and variant |
| SEO and accessibility | Title, description, headings, alt text, labels, language, contrast, links, motion | Automated, keyboard, and responsive checks |
| Documentation and ZIP | README sections, nonempty required files, archive contents | Extract and follow the README in clean environments |
| Parity | Preview and export use the same model version | Screenshot comparison across adapters at three widths |
| Project files | Schema and size checks on open | Save and reopen round-trip and migration tests |

- Errors block download; warnings need acknowledgement. Both link to the relevant control or file.
- Separate static validation from framework builds, and report which checks ran. For overridden files, flag unresolved dependencies and explain local checks.
- Use semantic markup, heading order, keyboard access, focus indicators, ARIA where needed, skip links, and reduced motion. Test limits, malformed images, missing assets, conflicts, large exports, and session reset.

### Initial targets (adjust after testing)

- A first-time user can download a customized template within 15 minutes.
- Inspector inputs respond immediately. The canvas applies ordinary edits two seconds after the last change.
- Sample exports score at least 90 for Lighthouse performance and accessibility on mobile.
- Support the latest two versions of Chrome, Edge, Firefox, and Safari. Visual editing is designed for desktop and tablet; phones support preview and light edits.

## 10. Release roadmap

### v1 decisions (these override conflicting text elsewhere)

1. **Template editing:** All project content is editable in v1. Editing
   built-in templates as reusable drafts, and creating templates, ship in v2.

2. **Form builder:** v1 supports adding, removing and reordering fields,
   editing labels, placeholders, help text and options, and setting required
   fields and basic limits. Field types: text, email, phone, number, date,
   time, textarea, dropdown, radio and checkbox. Conditional fields,
   multistep forms, file fields and password fields ship in v2.

3. **Cart:** The exported store keeps the cart in sessionStorage so it
   survives page navigation in the same tab. Store only product IDs and
   quantities, and read names and prices from the bundled catalog. Ignore
   invalid entries, and fall back to memory if storage is unavailable.
   The generator and its preview use memory only.

4. **Online platform reference:** The shared library supports a browsable directory,
   search and filters, and disabled sign-in and signup mockups labeled "Demo only".
   The Online Platform design is a reference for assembling a site from Blank.

### v1 feature limits

- **Linked Site details (v1):** Matching fields stay linked until overridden,
  and each override can be reset to the shared value. Include this in the
  project model from step 1.
- **Lazy loading (v1):** Native lazy loading with set dimensions for
  below-the-fold images and iframes. Above-the-fold images load immediately.
  Placeholders, responsive image sizes and deferred rendering ship in v2.
- **Animation triggers (v1):** Page load, scroll into view, and hover with a
  matching keyboard focus effect. Controls cover direction, duration, delay
  and easing. Click triggers, repeat, scroll offset, sequencing and
  per-device settings ship in v2.

### Password fields (v2)

- **Destination:** Only the exported site's own Flask or FastAPI route.
  Not available for static or React exports, or for third-party endpoints.
- **Transport:** POST only, over HTTPS outside localhost. Never in URLs.
- **Handling:** Never log, store, echo back or prefill passwords. Keep them
  out of error reports and project files.
- **Protection:** CSRF protection, request size limits and rate limiting.
  Secret keys come from environment variables.
- **Preview:** The generator never transmits entered passwords.
- **Limit:** These fields do not create accounts or sign anyone in. Label
  them that way until real authentication is designed.

### v1: build and download a real website

| Area | Included |
| --- | --- |
| Export | HTML/CSS/JavaScript and React, single-page and multipage, ZIP with README |
| Templates | Blank and the 25 catalog starters across categories 1–5 |
| Details | Linked name, logo, photos, headlines, text, contacts, and social links with resettable overrides. Ready-made and custom colors, fonts |
| Editing | Edit all project content. Add, remove, hide, duplicate, reorder, undo and redo, desktop/tablet/mobile preview |
| Items | Navigation, hero, about, cards, grids, gallery, carousel, testimonials, pricing, FAQ, team, forms, footer, cart interface |
| Animations | Fade, slide, and zoom with the v1 triggers and controls above. Reduced-motion fallback |
| Loading | Native lazy loading for below-the-fold images and iframes with set dimensions |
| Forms | Editable fields and options, local validation, and a user-configured endpoint. See the v1 decisions for field types |
| Safety and quality | Save and open project files, leave warning, export checks, view-only code |

### v2: Python and developer features

- Flask and FastAPI exports with server-side form handling.
- Source code editor with whole-file overrides and diffs.
- User-created templates and reusable built-in template drafts, layers panel, and copy style.
- Conditional and multistep forms, file fields, and password fields.
- Lazy-loading placeholders, responsive image sizes, and deferred rendering.
- Pagination, search, filters, sorting, and CSV import.
- Reusable components, animations and triggers across all catalog reference designs.

### v3: wider choice and advanced control

- Vue, Svelte, Next.js, Angular, Tailwind CSS, and Bootstrap.
- Three-way merge and syncing supported code edits to the visual editor.
- Optional Lottie support and full editor translation. The design catalog defines the 25 starter templates and the shared-library scope.

### Current implementation and verification

- The library supplies 25 editable starters and their Blank-site combinations. All 25 passed the Chromium route sweep across home and secondary pages in both layouts at 360, 768, and 1280 px across three themes. An earlier sweep found a mobile overflow in Hotel and Resort, which the follow-up checks verified after the CSS fix. Portfolio in Firefox and Online Store in WebKit passed representative checks. Content stress fixtures passed for Portfolio, Corporate Business, Online Store, SaaS Landing, and Hotel and Resort. Five reference builds from categories 6–10 generate sources for all current stacks in both layouts.
- Studio supports drop and keyboard placement for shared elements and movable personal-template elements, reference checks, undoable layout conversion, and CSV import for products, menus and teams. Site details can supply shared text, contact fields, a social URL, and artwork to eligible elements.
- Image controls include crop, resize, rotation and focal point. Pages can extract an image palette and import or export a page theme file. Site details supports a favicon, which is bundled with the ZIP.
- Studio keeps named snapshots in memory and refreshes the canvas two seconds after the last visual edit. English and Spanish cover navigation, session tools and common editor controls. Specialized inspector labels and help still need translation.
- Export review checks generated pages and final overridden file references. Adding a public URL enables structured data for the site, pages, and linked article or product details. Three-way merging accepts independent source changes. Plain HTML page metadata, shared-library headings and paragraphs can be synced back when they are directly editable.
- Flask and FastAPI ZIPs include opt-in validation-only forms and server pagination for compatible bundled collections. Collections with search, sorting or filter controls use the complete client-side catalog. The Python-only password demonstration discards entries and stays inactive in Studio. The generator runs entirely in the browser.
- Mobile Lighthouse measured performance and accessibility at 92 and 100 for a React Personal Portfolio export, 100 and 100 for a React TypeScript Photography export, and 67 and 100 for Studio. Serving sample videos as separate files reduced Studio's measured initial transfer from 16.55 MiB to 15.26 MiB. The large initial transfer and chunk warnings remain open.
- Full cross-stack coverage for every element, animation trigger, data edge case, and secondary page remains open. Remaining editor work includes repositioning fixed template regions and supporting wider reverse source synchronization.

### Further ideas (not committed)

Project comparison, DOM inspector, design system export, deployment and Docker files, right-to-left output, and importing existing sites.

### v1 build order

| Step | Work | Done when |
| --- | --- | --- |
| 1 | Project model with linked Site details and resettable field overrides, undo, editor shell, portfolio template, HTML export | A user edits text and images and downloads a working site. Model tests cover shared updates, local overrides, and resetting to the shared value |
| 2 | Add/remove/reorder, site details, themes, pages, project save/open | A site can be customized, saved, and reopened |
| 3 | Responsive styles, carousel, forms, v1 lazy loading and animation controls | A complete site works at three widths |
| 4 | React export | It builds and matches the preview |
| 5 | Remaining templates, export checks, accessibility audit | All v1 acceptance criteria pass |

### Main risks

| Risk | Response |
| --- | --- |
| Scope is too large for one release | Ship by version; finish each step before the next |
| Adapters drift from the preview | Shared description and parity tests |
| Code edits conflict with visual edits | Whole-file overrides first, merging later |
| Lost work | Unsaved indicator, leave warning, project files |
| Large images exhaust browser memory | Limits, compression, workers |
| Dependencies age | Scheduled update and rebuild of every sample export |

## 11. Scope decisions and future options

- No accounts, dashboards, cloud drafts, share links, collaboration, billing, or admin tooling.
- No AI generation or recommendations. Stack suggestions, palette extraction, and checks are rule-based.
- Real authentication would require a separate feature plan covering password hashing, sessions, account recovery, and a database. It is outside the current scope.
- Possible later: project comparison, DOM inspector, design system export, static deployment configuration, Docker files, localized and right-to-left output. Importing existing websites or design files needs its own format and validation plan. Repository publishing, marketplaces, and database-backed app generation are excluded.

## 12. Acceptance criteria

### v1

- A beginner can pick a template, enter details once, change content, colors, and layout, and download without writing code.
- Updating a shared Site detail updates linked fields. An overridden field keeps its local value until reset to the shared value.
- Users can add, remove, and reorder items, add a carousel, and add, change, or remove animations, with undo.
- A saved project file reopens in a new tab with the same content, design, and assets.
- Both site structures export for HTML and React, with working links, forms, and keyboard and reduced-motion support.
- In an exported multipage store with sessionStorage available, add items to the cart, navigate to another page in the same tab, and verify that the quantities and total remain correct.
- The ZIP includes referenced assets and a README that works on a clean machine, with no generator dependency or private credentials.
- A fresh tab starts clean, sends no project data to a server, and stores nothing unless the user saves a file.

### v2

- Flask and FastAPI exports start locally in both site structures, with documented routes and validated form handlers.
- Password fields are available only for the exported site's own Python POST route. Verify HTTPS enforcement outside localhost, request protections, and the absence of passwords in preview requests, saved files, logs, and responses.
- Developers can edit files, see conflicts before regeneration, and export their chosen code.
- The static source preview displays edited HTML and CSS while keeping scripts, form submission, and external resources out of the preview.
- A user-created template can be reused without changes to it affecting existing projects.
- Pagination, search, and filters behave the same in preview and export.
- The 25 catalog starters support both layouts and their components remain editable in Studio and in the downloaded source. Tabs support keyboard navigation and tables have column headers.

### v3

- Each new framework and styling option passes the same build, parity, and accessibility checks.
