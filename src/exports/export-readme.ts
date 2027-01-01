import { isPythonStack, stackNames } from './export-stacks'
import { pageFile } from '../project/layout'
import type { Project } from '../project/project'
import { articlePageDetails } from '../catalog/builder/article-page'

export function exportReadme(project: Project) {
  const python = isPythonStack(project.stack)
  const react = !python && project.stack !== 'html'
  const flask = project.stack === 'flask'
  return [
    `# ${project.title.replace(/[\r\n]/g, ' ')}`, '', project.description, '',
    `Stack: ${stackNames[project.stack]}`, '', '## Run locally', '',
    ...(python ? [
      'Use Python 3.14 and pip. Create and activate a virtual environment before installing dependencies.', '',
      '```sh', 'python -m venv .venv', '```', '',
      'Activate with `./.venv/Scripts/Activate.ps1` in PowerShell or `source .venv/bin/activate` in bash.', '',
      '```sh', 'python -m pip install -r requirements.txt',
      flask ? 'python -m flask --app app run --debug' : 'python -m uvicorn app:app --reload', '```', '',
      `Open ${flask ? 'http://127.0.0.1:5000' : 'http://127.0.0.1:8000'}. No compile step is required.`, '',
      '`app.py` registers routes, `templates/` contains Jinja pages, and `static/` contains styles and assets.',
      'Set `SITE_ALLOWED_HOSTS` to a comma-separated list of hostnames when serving the site publicly.',
      ...(project.builder && Object.values(project.builder.content).some((value) => value.localForm) ? [
        '', '## Local demo forms', '',
        'Set `SITE_FORM_SECRET` in the server environment to a secret generated with `python -c "import secrets; print(secrets.token_urlsafe(32))"`. For public HTTPS traffic, set `SITE_PUBLIC_ORIGIN` to the exact HTTPS origin. Configure your server or trusted reverse proxy to report HTTPS to the app.',
        'The bundled handler validates ordinary form fields, discards their values, limits request size, and rate-limits requests per server process. For a multi-worker deployment, also apply a shared rate limit at your edge. Files and conditional fields use a separately configured endpoint.',
        'A password demonstration field is available only in a local Python form. The handler never creates an account or signs anyone in. Use synthetic input when trying it.',
      ] : []),
      ...(project.builder && Object.values(project.builder.content).some((value) => value.serverPagination) ? [
        '', 'Server pagination slices bundled collection items for each requested page. It applies to collections using built-in pagination with search and filters off.',
      ] : []),
    ] : react ? [
      'Use Node.js 24 LTS or Node.js 26 and npm.', '',
      '```sh', 'npm ci', 'npm run dev', '```', '',
      'Open the local URL shown by Vite.', '', '## Build', '',
      '```sh', 'npm run build', 'npm run preview', '```', '',
      'The build prerenders the pages into `dist/`. Source pages live in `src/pages/` and shared components in `src/components/`.',
    ] : [
      'Open `index.html` in a browser. To serve the folder locally with Python 3, use:', '',
      '```sh', 'python -m http.server 8000', '```', '',
      'Visit http://localhost:8000. No dependency installation or build is required. Edit the HTML pages and `styles/site.css`.',
    ]), '', '## Pages', '',
    ...project.layout.pages.map((page) => `- \`${pageFile(project.layout, page)}\` opens ${articlePageDetails(project.builder, page).title.replace(/[\r\n]/g, ' ')}.`),
    '', '## Customization', '',
    'Edit these files directly or reopen your editable project file in Studio to generate a new ZIP.',
    'Use only assets you have permission to distribute.', '',
    ...(project.builder ? [
      '## Visual builder export', '',
      'The ZIP includes the page layouts, local images, styles, and browser interactions. Replace sample copy, prices, and media before publishing.',
      'For forms that send submissions, set an HTTPS endpoint you control in Studio and export again. It must validate the fields and allow your website origin through CORS. Standard forms send URL-encoded POST requests. Studio forms stay in preview.',
      ...(project.builder.insertedElements.some(({ kind }) => ['PRC4','PRC7','FORM9'].includes(kind)) ? [
        'Usage and quote estimates are calculated in the browser for display. Recalculate prices from trusted values in your service before charging or confirming an order.',
      ] : []),
      ...(project.builder.insertedElements.some(({ kind }) => kind === 'PRC10') ? [
        'The donation button adds `amount` and `currency` to the HTTPS destination you set. Your service must support those fields, validate the amount and currency, and collect payment.',
      ] : []),
      ...(project.builder.insertedElements.some(({ kind }) => kind === 'OVR8') ? [
        'The consent banner stores preferences for the current browser tab and emits a `reuseme:consent` event on the document. If you add optional services, connect them to these preferences before enabling their scripts.',
      ] : []),
      ...(project.builder.insertedElements.some(({ kind, id }) => kind === 'FORM4' && project.builder?.content[id]?.photoLabel?.trim()) ? [
        'A multistep form with photo selection sends multipart POST requests. The optional image field is named `project_photo`. Validate file formats, file contents, request sizes, and all fields on your endpoint. Configure rate limiting and decide how submissions and photos will be handled before publishing.',
      ] : []),
      ...(project.builder.insertedElements.some(({ id }) => project.builder?.content[id]?.fields?.some(({ attachment }) => !!attachment)) ? [
        'Forms with attachment fields send multipart POST requests. Your HTTPS endpoint must validate uploaded bytes, file types, sizes, and form values before accepting them. The browser checks are for user feedback.',
      ] : []),
      ...(project.builder.insertedElements.some(({ id }) => project.builder?.content[id]?.responsiveImage) ? [
        'Responsive images use the bundled original plus smaller WebP files when useful. Keep the generated image variants beside their originals when moving assets.',
      ] : []),
      ...(project.builder.insertedElements.some(({ kind }) => kind === 'AUDIO') ? [
        'Audio players use the HTTPS media URLs configured in Studio. Keep these files accessible to visitors. Episode playback ends when visitors navigate to another page.',
      ] : []),
      ...(project.builder.insertedElements.some(({ kind, id }) => kind === 'UTL7' && project.builder?.content[id]?.variantTarget) ? [
        'The locations overview and route use coordinates from the visible listing cards. The overview is schematic. The interactive map opens the selected location on OpenStreetMap after a visitor chooses to load it.',
      ] : []),
      ...(project.builder.template === 'construction' ? [
        'Replace the fictional business details, contact number, hours, project images, example reviews, and map coordinates before publishing. Barlow and Barlow Condensed are included under the SIL Open Font License. The interactive map contacts OpenStreetMap only when a visitor chooses to load it.',
      ] : []),
      ...(project.builder.template === 'firm' ? [
        'Replace the fictional firm, profiles, example articles, phone number, hours, and map location before publishing. Libre Baskerville and Libre Franklin are bundled under the SIL Open Font License.',
        'The consultation form starts with submissions disabled. Set an HTTPS endpoint you control to receive requests, and keep the confidentiality note and consent field aligned with how you handle enquiries. The sample site is designed for general contact details, not documents or sensitive records.',
      ] : []),
      ...(project.builder.template === 'store' ? [
        'Replace the generated sample photography, product descriptions, offers, ratings, policies, and prices before publishing. Plus Jakarta Sans is included under the SIL Open Font License.',
        'Product checkout and the account example are demonstrations. The wishlist stores only product IDs in the current browser tab. Product search keeps up to five recent terms in the same tab, and visitors can clear them in the search menu. Both features fall back to memory when tab storage is unavailable. The newsletter uses the form endpoint setup above.',
      ] : []),
      ...(project.builder.template === 'downloads' ? [
        'Replace the sample pack artwork, metadata, prices, and example license terms before publishing. Sora and Inter are bundled under the SIL Open Font License.',
        'The included Field Notes text worksheet is a public sample. The catalog images are previews. Checkout is a demo and does not process payments or deliver paid files.',
        'Keep paid files outside the public asset directory. Connect a commerce service that validates orders and license selections on its server and issues authorized, time-limited download links. Cart totals and quantities in the browser are for display and must be recalculated by that service.',
      ] : []),
      ...(project.builder.template === 'fashion' ? [
        'Replace the fictional boutique name, editorial images, sample prices, fit notes, and policies before publishing. Playfair Display and Figtree are bundled under the SIL Open Font License.',
        'The bundled campaign is a silent video assembled from original sample imagery. You can use another HTTPS video and upload a replacement poster in Studio. With reduced motion or data saving, the site shows the poster.',
        'The customer gallery contains editorial placeholders. Use customer images only with permission. The newsletter uses the form endpoint setup above.',
      ] : []),
      ...(project.builder.template === 'electronics' ? [
        'Replace the fictional products, illustrations, specifications, offer copy and warranty terms before publishing. Outfit and Inter are bundled under the SIL Open Font License.',
        'Set the countdown end time in Studio using UTC. The timer uses the visitor’s device clock, and reaching the end date shows the configured message. Any pricing eligibility rules belong in your commerce service.',
        'The product comparison reads prices and specifications from the bundled catalog. The export keeps up to three selected product IDs in the current browser tab. Clear selection removes them.',
      ] : []),
      ...(project.builder.template === 'grocery' ? [
        'Replace the fictional products, pack prices, photography, grower profiles, and delivery copy before publishing. Quicksand and Nunito are bundled under the SIL Open Font License.',
        'The delivery checker compares the first text field with editable sample postcode prefixes in the browser. It does not send or save the postcode or check real service availability.',
        'The weekly box switch displays two example pricing periods. It does not create a subscription. For real delivery or subscriptions, connect a service that verifies addresses, availability, stock, and prices.',
      ] : []),
      ...(project.builder.template === 'saas' ? [
        'Relayboard is a sample product. Replace the dashboard artwork, example metrics, testimonials, plan labels, prices and feature claims before publishing.',
        'Start free and plan buttons open a local walkthrough. They do not create accounts, collect credentials, or start subscriptions. Contact submissions stay disabled until you configure your own HTTPS endpoint.',
        'Inter Tight and Inter are bundled under the SIL Open Font License.',
      ] : []),
      ...(project.builder.template === 'launch' ? [
        'Stillwave One is a fictional speaker. Replace the sample price, product claims, specifications, finish images, reviews and policies before publishing.',
        'The Buy links lead to a sample offer and purchase walkthrough. For real sales, set the Single offer button to the HTTPS URL of a commerce service that can validate and process orders.',
        'The package includes a silent product film, its descriptive captions, and the Urbanist typeface under the SIL Open Font License.',
      ] : []),
      ...(project.builder.insertedElements.some(({ id }) => project.builder?.content[id]?.appStore) ? [
        'Add your HTTPS App Store and Google Play listing URLs in Site details to enable the download links. Each button also accepts an individual URL override.',
      ] : []),
      ...(project.builder.template === 'mobile-app' ? [
        'Swayday screens, comments, and prices are editable examples. The site does not install an app, create accounts, subscribe customers, or take payments.',
        'The Mobile App theme includes the Lexend typeface under the SIL Open Font License.',
      ] : []),
      ...(project.builder.template === 'developer-tool' ? [
        'Kiteframe is a fictional CLI. The local tarball in the installation example is not included. Replace the commands, version history, and configuration examples with your own tool documentation.',
        'Search runs locally over the generated page links and editable search actions. Geist and Geist Mono are bundled under the SIL Open Font License.',
      ] : []),
      ...(project.builder.template === 'waitlist' ? [
        'Replace the sample launch date and Lumenfold artwork with your own. The countdown uses a fixed launch timestamp and does not restart when visitors reload.',
        'Configure an HTTPS signup endpoint before publishing. The browser posts URL-encoded form fields, including email, and displays success only on a 2xx response. If the endpoint is on a different origin, configure it to allow requests from your site. The template does not save subscriber details. Supply your own subscription service or handler.',
        'Syne and Inter are bundled under the SIL Open Font License.',
      ] : []),
      ...(project.builder.template === 'restaurant' ? [
        'Linden Table is fictional. Replace the example menu, dietary labels, images, hours, phone number, address, map coordinates, and time choices before publishing.',
        'The reservation form sends an inquiry only after you configure an HTTPS endpoint. Provide your own service for live availability, confirmation, and record keeping. The sample time options do not track table inventory.',
        'The OpenStreetMap embed loads only when a visitor requests it on the exported site. DM Serif Display and DM Sans are bundled under the SIL Open Font License.',
      ] : []),
      ...(project.builder.template === 'bakery' ? [
        'Honey & Crumb is fictional. Replace the sample products, prices, bake times, testimonials, photographs, and contact details with your own.',
        'Product links can fill a text field in a pickup form on the same page. Visitors can change the suggested item and enter the quantities before submitting.',
        'Configure an HTTPS endpoint for each form before taking pickup or custom cake requests. The cake summary is a review of the submitted choices. Confirm availability and final pricing through your own workflow.',
        'Pacifico and Nunito are bundled under the SIL Open Font License.',
      ] : []),
      ...(project.builder.template === 'fine-dining' ? [
        'Vesper House is fictional. Replace the example menu, pairing notes, chef, photographs, address, phone number, dress note and hours before publishing.',
        'The reservation form is an inquiry. Configure an HTTPS endpoint in Studio and export again. Confirm availability and seating directly with each guest.',
        'The candlelit WebM and its poster are bundled locally. The video respects reduced-motion and data-saving preferences. Raleway and Cormorant Garamond are bundled with their license notices.',
      ] : []),
      ...(project.builder.template === 'resort' ? [
        'Driftwood Cove Resort is fictional. Replace the sample rooms, rates, reviews, photographs, map pin and distances before publishing.',
        'The stay planner is a browser-only demo until you add an HTTPS booking provider in Studio. Export again after configuring it. The exported planner opens that provider with check-in and check-out dates in YYYY-MM-DD format and a guests count as URL parameters. Configure the provider to accept check-in, check-out and guests, and confirm rates and availability there.',
        'The map loads only after a visitor requests it. Marcellus and Mulish are bundled under the SIL Open Font License.',
      ] : []),
      ...(project.builder.template === 'food-truck' ? [
        'Griddle Riot is fictional. Replace the sample menu, prices, combos, photographs and weekly stops before publishing.',
        'Set your delivery service and WhatsApp HTTPS links on the ordering buttons in Studio, then export again. The order list is a browser-tab estimate and does not send items to an ordering provider.',
        'The schedule highlights the current day in the configured time zone. Bungee and Rubik are bundled with their SIL Open Font License notices.',
      ] : []),
      ...(project.builder.template !== 'food-truck' && project.builder.insertedElements.some(({ id, kind }) => kind === 'SIDE7' ||
        (kind === 'CARD5' && !project.builder?.content[id]?.requestOnly)) ? [
        'The cart keeps product IDs and quantities in the current browser tab. Checkout is a demo. To take payments or record orders, connect your own commerce service and validate prices on that service.',
      ] : []), '',
    ] : []),
    ...(project.portfolio ? [
      '## Personal Portfolio', '',
      'The template includes fictional example case studies and sample testimonials. Replace these, the example portrait, and the sample contact information before publishing.',
      'The Inter and Fraunces font licenses are included in `licenses/`.',
      'When no custom CV link is set, the CV download is a text file generated from the timeline and skills.',
      'The contact form starts in demo mode. To enable delivery, set an HTTPS endpoint you control in Studio and export again. It must accept URL-encoded POST requests, return a successful HTTP status, and permit your published site origin through CORS. Configure validation, spam protection, and data handling on that service. Studio does not submit form entries.', '',
    ] : []),
    ...(project.developer ? [
      '## Developer Portfolio', '',
      'Project screenshots are illustrative. Replace the sample identity, work, statistics, links, and notes with your own. Add HTTPS URLs to enable the Code profile, Code, and Live demo links. The multipage layout includes local project detail pages and articles.',
      'The terminal displays an editable transcript. It does not execute commands. The JetBrains Mono and IBM Plex Sans license notices are included in `licenses/`.',
      'To receive contact messages, configure an HTTPS endpoint you control in Studio. The endpoint must accept URL-encoded POST requests, validate input, and allow your site origin through CORS.', '',
    ] : []),
    ...(project.creator ? [
      '## Creator Link Page', '',
      'Replace the sample profile, artwork, video, posts, and footer copy with your own. Set HTTPS destinations for social, tip, and collaboration links to enable them. External payments use the destination you choose.',
      'The video lightbox loads the bundled sample or a direct HTTPS video file on demand. Provide a transcript in Studio and captions for any spoken video you publish.',
      'Set a public site URL for sharing and SEO metadata. Poppins is bundled under the SIL Open Font License in `licenses/`.',
      'To receive newsletter submissions, configure an HTTPS endpoint you control and export again. The endpoint must validate fields, accept URL-encoded POST requests, and allow your site origin through CORS. Configure your mailing-list provider and any consent or confirmation workflow on that service.', '',
    ] : []),
    ...(project.photography ? [
      '## Photography Studio', '',
      'Sample photographs are bundled locally. Replace them and the sample studio identity, contact information, prices, and testimonials before publishing.',
      'The Cormorant Garamond and Jost licenses are included in `licenses/`.',
      'The gallery, carousel, and lightbox run in the browser. The booking form collects enquiries and does not reserve or sync time slots.',
      'To enable the booking form, set an HTTPS endpoint you control and export again. It must accept URL-encoded POST requests, return a successful HTTP status, and allow your site origin through CORS. Configure server-side validation and rate limits on that endpoint.', '',
    ] : []),
    ...(project.resume ? [
      '## Résumé / CV', '',
      'Replace the fictional example experience, references, and contact information before publishing.',
      'The Source Serif 4 and Source Sans 3 font licenses are included in `licenses/`.',
      'The default Download résumé link saves a standalone HTML résumé containing the full document across all pages. Open it and use the browser print command to print or save it as a PDF. Replace the download link in Studio to distribute your own file.',
      'The contact form starts in demo mode. Configure an HTTPS endpoint you control to enable delivery. It must accept URL-encoded POST requests and allow your published site origin through CORS.', '',
    ] : []),
    'If a local port is in use, pick a different port. Run development commands from the extracted project directory.', '',
  ].join('\n')
}
