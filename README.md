# reUseMe Studio

reUseMe is a browser-based website generator. Start with **Blank site** or choose one of the **25 editable starters** in Portfolio and personal, Business and services, Store and commerce, Technology and apps, or Food and hospitality. Edit the design in Studio and download independently runnable source as a ZIP. Both single-page and multipage sites are supported. The [design catalog](reUseMe%20Design%20Catalog.md) documents the shared library and reference compositions. The [project plan](PROJECT_PLAN.md) records the roadmap.

**Résumé / CV (1.2)** includes a profile sidebar, summary, experience, skills, credentials, projects, optional sample references, and contact. Select it in **Templates** and choose a single-page or multipage layout. In **Elements**, select the profile to edit contact details, the portrait, download settings, or reference visibility. Select a section or entry to edit its content. The element picker also lets you insert independent copies of the profile sidebar, download, timeline, project grid, quote cards, stacked form, and footer. The default download is a self-contained printable HTML résumé. The exported site has a **Print / save PDF** button.

**Photography Studio (1.3)** offers single-page and multipage layouts and an empty canvas for building from the same reusable elements. In **Elements**, select a slide button or booking field to edit it independently. Select the booking section to add, remove, and reorder its fields. Gallery filters, the keyboard and touch lightbox, and the carousel run in the exported site and expose their own motion settings in Studio. Booking can send an enquiry to a configured HTTPS endpoint.

**Developer Portfolio (1.4)** provides single-page, multipage, and empty-canvas layouts. The multipage layout includes individual project detail pages and articles. In **Elements**, change the terminal’s typing, pause, and delete timings, choose tablet and phone navigation modes, and adjust how project screenshots and article covers fit their frames. Use **Destination page** on a link to select an internal page by name. The contact form requires an HTTPS endpoint to receive messages.

**Creator Link Page (1.5)** provides single-page, multipage, and empty-canvas layouts. Start with the Sunset or Mint theme in **Pages**, then edit the profile, liquid link buttons, video lightbox, multi-card carousel, newsletter fields, and share options in **Elements**. Posts open in lightboxes on the single-page layout and have individual pages in the multipage layout. A configured HTTPS endpoint enables newsletter delivery in the export.

The five personal starters support element fonts, image appearance, solid and gradient backgrounds, decorative uploaded images, and device-specific sibling order. **Pages** includes theme contrast feedback and scroll reveal settings. Projects and posts open in local details, and long collections provide progressive loading or numbered pagination. Use **Add missing project detail pages** in an older multipage Portfolio or Résumé draft to create routes for existing items.

**Corporate Business (2.1)** is under **Templates → Business and services**. Use its single-page layout or add separate Services, About, and Contact pages. Its announcement bar, mega menu, checklist, process, team cards, testimonials, and footer can also be added from Blank site. The included figures, client wordmarks, and people are fictional examples. Form delivery requires a configured HTTPS endpoint.

**Blank site** is available from the picker’s first screen. Use **Place on canvas** to drop a new shared element or move a selected one. **Import CSV** adds products, menu items, or team cards after a review. Session snapshots stay in memory. Use **Ctrl or Command + K** to find Studio commands. The inspector applies changes immediately and the canvas refreshes two seconds after the last edit.

Run `npm run test:catalog` with `BROWSER_PATH` set to your Chromium browser to check the five personal templates. Set `REUSEME_CATALOG_ACCEPTANCE=1` and run `npm test -- tests/catalog-acceptance.test.ts` to test all 25 Blank-built starters across both site layouts, three theme settings, and 360, 768, and 1280 px. Set `REUSEME_CATALOG_ROUTES=1` to include secondary pages, `REUSEME_CATALOG_STRESS=1` to add content edge cases, and `REUSEME_CATALOG_FILTER` to select starters by ID or name. Install Playwright Firefox or WebKit and set `REUSEME_CATALOG_BROWSER=firefox` or `webkit` to run the same checks on that engine.

## Run locally

Use Node.js 24 LTS or Node.js 26 and npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Select **Open Studio** to enter the editor at `/studio/`. Run `npm test` for the automated checks and `npm run build` to build both static pages into `dist/`.

## Publish the generator on GitHub Pages

In the repository’s Pages settings, set the publishing source to **GitHub Actions**. The Pages workflow builds and publishes `dist/` on pushes to `main`. It publishes the landing page and Studio. Websites created in Studio are downloaded as separate ZIP files.

## Studio workflow

1. Start with Blank site and choose a single-page or multipage layout. Edit the site name, description, logo, page titles, URLs, navigation, and SEO metadata. Under **Pages**, convert projects built with the shared library by splitting sections into pages or combining pages into the home page.
2. Check the result at desktop, tablet, or mobile widths. Use **Code** to browse and edit generated files. The HTML source preview runs in a sandbox. Use **Review diff** to try a three-way merge of independent changes or resolve overlapping edits yourself. Studio can apply changes to HTML titles, descriptions, and directly editable shared-library headings and paragraphs.
3. Use **Save project** to download an editable `.siteproject` file and **Open** to resume. Project state and undo history live in the current tab. You can save your own page layouts as reusable templates. Older project files from before the catalog reset require the Studio version that created them.
4. Select an export stack and choose **Export ZIP**. Review page-specific route, anchor, image, heading, label, and palette warnings, then extract the ZIP and follow its README.

Open **Crop and resize** on an uploaded artwork field to select a crop, set an output width, or rotate it. Eligible artwork fields can reference an external HTTPS image when the host blocks Studio from downloading it. The export review marks external images. Add a favicon and shared content in **Site details**. Use **Link to Site details** on eligible elements to keep matching values linked.

Use the language selector to switch Studio navigation, session tools, and common editor controls between English and Spanish. Specialized template labels and help currently use English. Under **Pages**, use **Import or export colors and theme** to extract a palette from an image, import a saved theme, or download the current theme.

### Build from Blank site

Open **Elements → Add element** to browse component cards by category or search by name. Choose a card, select its placement, and add it. Use **Use a combination** to insert a section such as a hero, gallery, contact form, or catalog with a cart. The 25 site combinations can add a single-page structure or create their supporting pages. Each component remains editable.

Click an element in the preview to edit it. Use **Place element** for a new element or **Move to another location** for an existing one. Choose **Show on all pages** on top-level elements to reuse items such as navigation and footers across the site. Save any selected element and its children as a combination to insert it again. Combination definitions stay with the current project and are included when you download an editable project file.

Use **Pages** for the page palette and scrolling. Select an element to open **Content**, **Layout**, **Style**, **Animation**, or **Actions**. The Animation tab includes a sample preview. Hover effects and click behavior are under Actions. Form submissions require a configured endpoint. Exported carts keep quantities in the current browser tab and include a labeled demo checkout.

Run `npm run test:builder` with `BROWSER_PATH` set to your Chromium browser after building Studio to verify the blank authoring and export workflow.

### Edit the Personal Portfolio

Click an element in the preview or choose it under **Elements**. Use **Add element** to browse the library and place a new element on the current page or inside the selected section. Changes are undoable.

Use **Place element** to insert to the left, right, above, or below the selection, or inside a container. The shared navbar has selectable **Navbar links** and **Navbar actions** groups, and additions there appear on every page.

Use **Layout** to place a group or item horizontally and vertically, adjust its spacing, or arrange its children in rows, stacks, and grids. Use **Style** for typography, borders, and colors. Open **Actions** for hover effects and click behavior.

Select the navbar and open **Responsive navbar** to set tablet and phone behavior independently. The portfolio defaults to a tablet dropdown and a phone sidebar. Expanded navigation is available on either device.

Under **Position & sizing**, **Use the same position and sizing on all devices** is checked for new elements. Turn it off to set positions and sizes independently for Desktop, Tablet, and Phone. The tab also switches the preview device. Blank fields inherit the shared settings. Linking again applies the desktop settings to all devices and keeps the separate settings available if you unlink again.

Open **Pages** to choose a palette preset, adjust its colors, or change that page’s fonts, spacing, motion, and anchor scrolling. Anchor links use smooth scrolling by default and honor the visitor’s reduced-motion preference.

| Export | Local workflow |
| --- | --- |
| HTML, CSS & JavaScript | Open the extracted `index.html`. |
| React / Vite (JavaScript or TypeScript) | Install with `npm ci`, serve with `npm run dev`, and prerender static pages with `npm run build`. |
| Flask | Create a Python virtual environment, install the included dependencies, and run the Flask command documented in the export. |
| FastAPI | Create a Python virtual environment, install the included dependencies, and run the Uvicorn command documented in the export. |

Flask and FastAPI can include local validation-only form handlers and server-side pagination for supported collections. Collections with search, sorting or filter controls use browser pagination over the full collection. Select **Use the exported Python form handler** on supported forms. Available password inputs are for the Python validation demo. The exported README covers environment setup and local execution.

## Source layout

```text
index.html          Landing page entry
studio/index.html   Studio entry
src/
  landing/          Public page styles and images
  studio/           Editor, responsive preview, and source workspace
  catalog/builder/ Blank site model, combinations, components, and rendering
  project/          Project model, assets, and project files
  exports/          Export adapters, styles, and framework templates
tests/              Model and export tests
scripts/            Browser and exported-project smoke tests
```
