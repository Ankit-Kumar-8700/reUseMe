# reUseMe Design Catalog

Design specification for templates, elements, animations and customization · December 2026

## How to use this catalog

The template picker includes the 25 templates in categories **1–5** and **Blank site**. Categories **6–10** are reference designs for the shared library and are out of scope as ready-made templates. Keep their design briefs, page layouts, and palettes as examples for building custom sites from Blank.

The full catalog remains in scope for reusable elements and variants, animations, responsive layouts, customization controls, and supported interactions. Element IDs such as HERO3 or CARD5 refer to one shared library. Build each capability once and make it available in Blank and every template through the element picker. The labels **R** and **N** identify the original design as a redesign or a new concept.

This scope supersedes earlier template counts and rollout lists. The release plan in `PROJECT_PLAN.md` guides the timing of shared capabilities.

## Global design rules

- **Grid:** 12 columns, 1200px content width, 24px gutters. Tablet (below 1024px) uses 8 columns; mobile (below 640px) uses 4 with 16px side padding.
- **Spacing:** steps of 4, 8, 12, 16, 24, 32, 48, 64, 96, 128px. Sections have 96px vertical padding on desktop and 56px on mobile.
- **Type:** body 16–18px at 1.6 line height; H1 40–72px fluid; H2 32–44px; H3 20–24px; reading width up to 70 characters.
- **Color tokens:** background, surface, text, muted, primary, on-primary, accent, border, success, warning, error. Each template lists background / text / primary / accent, and needs light and dark variants plus a third color theme.
- **Depth:** three shadow levels; radius set per template (sharp 0, soft 8, round 16, pill).
- **States:** every interactive item has default, hover, focus, active, disabled, loading, empty and error states where they apply.
- **Mobile:** multi-column layouts stack, tables scroll or become cards, sidebars become drawers, hover content is always visible or tappable, touch targets are at least 44px.
- **Honest content:** ratings, client logos, figures and testimonials are clearly marked placeholders. Accounts, payments and bookings are labeled demos until a service is connected.
- **Assets:** bundle only licensed fonts and images with the export.

## Premium quality standard

Every element and page must feel rich, responsive and complete. These rules apply to all elements below.

- **Ambience:** one background preset (BG1–BG10) per page, behind the content, never reducing text contrast.
- **Surfaces:** translucent card at 70–90% opacity, 12–16px blur, 1px border at about 12% of the text color, radius 24px for cards and 99px for pills.
- **Glow:** rest shadow 0 8px 30px -8px primary; hover 0 20px 60px -20px primary with a primary-colored border; pointer spotlight 260px wide at about 19% white.
- **Buttons:** 14px by 28px padding, two-color gradient that slides on hover, 3px lift, press to 96% scale, click ripple for 600ms.
- **Cards:** tilt up to 4 degrees toward the pointer, image zoom 112%, inner mock-up lifts 14px.
- **Carousels:** auto-advance every 5 seconds, 800ms eased slide, visible progress bar, pause button, pause on hover and focus, swipe and arrow keys.
- **Timing:** hover 200–350ms, entrances 500–800ms, ambient loops 18–30s, stagger 80ms.
- **Completeness:** each page has navigation, a designed hero, at least six content sections, a closing call to action and a full footer.
- **Comfort:** reduced motion stops autoplay and loops; touch screens never depend on hover; keyboard focus is a clear 3px outline.

## Element library

Unless an entry says otherwise, elements use the theme tokens and quality rules above, have hover, press and keyboard focus states, and stack to one column on mobile.

### Navigation bars

- **NAV1 Classic glass:** 72px bar with logo left, links center-right and a gradient button. Transparent at the top; after 40px of scroll it blurs, gains a border and shrinks to 60px. Mobile: menu button with drawer.
- **NAV2 Centered brand:** logo in the middle with two link groups either side and a thin accent hairline below. Underlines grow from the center. Suits studios and restaurants.
- **NAV3 Floating pill:** capsule 12px from the top, narrower than the page, with a soft shadow. The active link sits in a glowing filled pill.
- **NAV4 Mega menu:** hovering or clicking a parent opens a full-width panel with 3 columns, icon and description per link, and a promo image tile. It fades down in 250ms and closes on Escape. Mobile: nested accordion.
- **NAV5 Full-screen:** only logo and menu button show. The menu expands as a circle from the button; large links rise one after another, with contacts at the bottom.
- **NAV6 Commerce:** two rows with logo, wide search, account, wishlist and cart, then categories. The cart badge pops when its count changes. The category row hides on scroll.
- **NAV7 Mobile dock:** fixed bottom bar with 4 or 5 icons and labels. A highlight slides to the active tab and respects the phone’s safe area.
- **NAV8 Sliding indicator:** one soft pill follows the pointer across links and returns to the current page on leave.
- **NAV9 Smart hide:** slides away while scrolling down and returns on the first upward scroll or keyboard focus.
- **NAV10 Side rail:** vertical dots at the right edge. The current section’s dot stretches; names appear on hover. Becomes a top progress line on mobile.

### Heroes

- **HERO1 Split glow:** headline, two lines and two buttons left; portrait or product right with a blurred color halo and 2 or 3 floating info chips.
- **HERO2 Full-bleed:** screen-height photo with a bottom gradient veil, centered headline and buttons, slow 20s zoom and a scroll cue.
- **HERO3 Product stage:** centered headline above a wide screenshot tilted 12 degrees that flattens as you scroll, with a glow beneath.
- **HERO4 Editorial:** headline filling the width, an image overlapping its lines and a short note in one corner. Lines reveal from behind a mask.
- **HERO5 Video:** muted looping video with poster, dark veil, headline at lower left and a visible pause button. Poster only on reduced motion or data saving.
- **HERO6 Slider:** 3 to 5 full slides, each with image, headline and button; segmented progress bars show timing. Text re-enters on each slide.
- **HERO7 Search:** headline over a soft background with a 64px search capsule, location or category selector, glowing focus and popular chips below.
- **HERO8 Collage:** 4 to 6 tilted photos around a centered headline, drifting gently and moving slightly with the pointer.
- **HERO9 Lead form:** promise, 3 checkmarks and trust line left; glass form card with glowing border right. Form moves below text on mobile.
- **HERO10 Countdown:** event name, date and place, four large flipping digit tiles and a sign-up button over moving color.

### Headings and text

- **HEAD1 Label lead-in:** small label in the accent color with a short line, then the title rising 24px.
- **HEAD2 Brush underline:** a hand-drawn stroke draws under the title once when it enters view.
- **HEAD3 Split:** large title left, 2 or 3 lines of summary and a link right, bottom-aligned.
- **HEAD4 Gradient sweep:** the whole title filled with a 3-color gradient that drifts across in 8s.
- **HEAD5 Numbered:** large outlined number beside the title, filled as the section arrives. For real sequences only.
- **TEXT1 Lead:** 20 to 22px paragraph, 60 characters wide, in muted color.
- **TEXT2 Pull quote:** large serif or display quote with a gradient side bar, oversized quote mark and author line.
- **TEXT3 Checklist:** circular tick icons that draw one by one, one benefit per row.
- **TEXT4 Columns:** two-column article with drop cap, subheads and an inset image. One column on mobile.
- **TEXT5 Typing line:** types a phrase, pauses 1.8s, deletes and types the next, with a blinking caret. Screen readers get one fixed sentence.

### Buttons

- **BTN1 Gradient glow:** pill with two-color gradient and colored shadow. Gradient slides, button lifts 3px and glow widens on hover; ripple on click.
- **BTN2 Outline trace:** thin outline; on hover a bright line travels around the border and the fill tints.
- **BTN3 Ghost glass:** blurred translucent fill with a faint border that brightens on hover.
- **BTN4 Arrow link:** text link whose underline grows while the arrow moves 6px.
- **BTN5 Icon:** 44px circle, halo and tooltip on hover, filled state when toggled.
- **BTN6 Split:** main action joined to an arrow that opens a small menu.
- **BTN7 Floating action:** fixed circle that widens to show its label on hover or first view.
- **BTN8 Magnetic:** button and label lean up to 8px toward a nearby pointer and spring back.
- **BTN9 Liquid fill:** a wave of color rises from the bottom and the text color inverts.
- **BTN10 Status:** label becomes a spinner, then a drawn tick or an error shake, keeping the same width.

### Cards

- **CARD1 Image:** 4:3 image, title, two lines and link. Image zooms to 112% and the border takes the accent color.
- **CARD2 Feature:** gradient icon tile with glow, title and text. The tile tilts and a spotlight follows the pointer.
- **CARD3 Overlay:** full-image card with bottom gradient; title slides up and description and button appear on hover or tap.
- **CARD4 Horizontal:** image left 40%, details and price right. An accent wipe crosses the image and the arrow moves.
- **CARD5 Product:** square image swapping to a second view, badge, wishlist heart, swatches, price with old price, and quick-add sliding up.
- **CARD6 Profile:** portrait with rotating gradient ring, name, role and social icons rising in one by one.
- **CARD7 Pricing:** plan name, large price, ticked features and button. The featured plan is raised with a moving gradient border.
- **CARD8 Stat:** large count-up number, label, change indicator and a sparkline that draws.
- **CARD9 Article:** image with category chip, title to 2 lines, excerpt, author avatar, date and reading time. Image pans on hover.
- **CARD10 Listing:** mini photo slider, price tag, location, three fact icons and a save heart.
- **CARD11 Flip:** front shows image and title, back shows details and action; turns in 3D on click or Enter.
- **CARD12 Spotlight glass:** frosted panel whose border and surface light up under the pointer.

### Image boxes

- **IMG1 Rounded:** 24px corners, soft shadow and hover zoom inside the frame.
- **IMG2 Circle:** round portrait with a slowly spinning gradient ring and optional status dot.
- **IMG3 Arch:** tall arched top with a thin offset outline; the photo rises into the mask.
- **IMG4 Blob:** organic shape that morphs over 12s above a color glow.
- **IMG5 Offset frame:** image over a colored block that shifts 12px the opposite way on hover.
- **IMG6 Caption:** glass caption bar slides up on hover; always visible on touch.
- **IMG7 Compare:** before and after with a draggable, keyboard-operable handle and labels.
- **IMG8 Lightbox:** magnifier cue, then enlarges from its position with arrows, caption and counter.
- **IMG9 Device:** phone, laptop or browser frame with a screen that scrolls on hover.
- **IMG10 Hotspots:** pulsing numbered points that open small detail cards.
- **AUDIO Episode player:** editable audio URL, title, duration label, and transcript. Use it inside a hero, article, or episode card.

### Grids and galleries

- **GRID1 Equal:** 2 to 4 even columns with 24px gaps and 80ms staggered entrance.
- **GRID2 Masonry:** varied heights in 3 columns, hover caption and lightbox.
- **GRID3 Bento:** glass tiles spanning 1 or 2 cells, mixing image, stat, quote and action.
- **GRID4 Zigzag:** alternating image and text rows, each sliding in from its own side.
- **GRID5 Filterable:** chips above; items shrink out, reorder smoothly and fade in, with an empty message.
- **GRID6 Justified:** photo rows of equal height and full width without cropping heavily.
- **GRID7 Mosaic:** one large tile with four small and a “view all” overlay on the last.
- **GRID8 Expanding columns:** 4 tall strips; the hovered or focused one widens and reveals text.
- **GRID9 Horizontal scroll:** section pins while items travel sideways. Normal stack on mobile.
- **GRID10 Stacked sticky:** large cards stick and pile up, earlier ones scaling back slightly.

### Carousels

All support swipe, arrow keys, pause on hover and focus, and a visible pause button when moving automatically.

- **CAR1 Single slide:** one wide slide, round arrows, stretching dots and a 5s progress bar.
- **CAR2 Multi-card:** 3 cards on desktop, 1.2 on mobile, snapping, with the next card peeking.
- **CAR3 Center focus:** middle card full size and glowing; sides at 85% and dimmed.
- **CAR4 Thumbnails:** large image with a strip below; the active thumbnail has a ring and scrolls into view.
- **CAR5 Fade zoom:** slides dissolve while the image slowly zooms.
- **CAR6 Marquee:** continuous logos or words with faded edges; a second row may run the other way.
- **CAR7 Coverflow:** side items angled in 3D with reflections; click brings one forward.
- **CAR8 Vertical ticker:** notices roll upward one line at a time.
- **CAR9 Card deck:** stacked cards; drag the top one away to reveal the next.
- **CAR10 Story bars:** segmented bars fill per slide; tap left or right to move, hold to pause.

### Pagination

- **PAGE1 Numbered pills:** round numbers with glowing current page and ellipses for long ranges.
- **PAGE2 Previous and next:** two wide cards showing the neighboring page titles and thumbnails.
- **PAGE3 Load more:** button showing a spinner, then new items stagger in and the count updates.
- **PAGE4 Infinite:** loads near the bottom with skeletons and a stop button so the footer stays reachable.
- **PAGE5 Dots:** active dot stretches into a bar.
- **PAGE6 A–Z:** letter row, empty letters dimmed, jumping to each group.
- **PAGE7 Progress:** “24 of 60” with a filling bar above the load button.
- **PAGE8 Slider:** drag a handle to scrub pages with a number bubble.
- **PAGE9 Arrow circles:** two round buttons with a ring showing position.
- **PAGE10 Calendar stepping:** month or date strip with arrows and a sliding selected state.

### Search and filters

- **BROWSE1 Search suggestions:** results drop below as you type, matches highlighted, recent terms and arrow-key selection.
- **BROWSE2 Filter chips:** scrollable pills with counts; selected chips fill and glow.
- **BROWSE3 Filter sidebar:** collapsible groups of checkboxes with counts and a clear button. Drawer on mobile.
- **BROWSE4 Sort menu:** compact dropdown with a tick on the current choice.
- **BROWSE5 Price range:** two handles with live values and a small distribution chart.
- **BROWSE6 Grid or list:** two icons; items rearrange smoothly.
- **BROWSE7 Command palette:** Ctrl+K dialog searching pages and actions.
- **BROWSE8 Swatches:** color circles and size tiles with selected ring and crossed-out unavailable state.
- **BROWSE9 Active filters:** removable chips above results with “clear all”.
- **BROWSE10 Date and guest bar:** capsule with calendar, guest stepper and search button.

### Loaders

- **LOAD1 Gradient ring:** spinning ring fading into a glowing tip.
- **LOAD2 Bouncing dots:** three dots rising in turn.
- **LOAD3 Top line:** thin gradient bar across the top during page changes.
- **LOAD4 Percent circle:** ring filling around a real percentage.
- **LOAD5 Skeleton cards:** gray shapes matching the final layout.
- **LOAD6 Shimmer:** light band sweeping across skeletons.
- **LOAD7 Logo pulse:** logo breathing with a soft halo.
- **LOAD8 Button spinner:** small spinner replacing the label.
- **LOAD9 Morphing blob:** color shape changing form.
- **LOAD10 Step checklist:** named steps tick off during longer work.

### Forms

Every form has visible labels, focus glow, inline errors with a gentle shake, a sending state and an animated success tick.

- **FORM1 Stacked glass:** single column of large rounded fields in a glass card with a full-width gradient button.
- **FORM2 Two-column:** paired short fields, full-width message and consent line. One column on mobile.
- **FORM3 Floating labels:** label sits inside the field and moves up on focus, with an accent line growing beneath.
- **FORM4 Multistep:** step circles joined by a filling line, one group per step, back and next, then a review screen. Values are kept between steps.
- **FORM5 One question:** a large question per screen, Enter to continue, progress bar at top and vertical slide between questions.
- **FORM6 Newsletter capsule:** email field and button in one pill that stacks on small screens.
- **FORM7 Booking slots:** service cards, calendar, time chips, then details; unavailable slots are crossed out.
- **FORM8 Modal form:** short form in a glowing dialog that keeps entries if closed.
- **FORM9 Quote builder:** options as selectable cards with a sticky summary that updates an estimate.
- **FORM10 Feedback:** star or emoji rating that bounces on selection, then an optional comment.

### Sidebars

- **SIDE1 Fixed profile:** photo, name, section links with active bar, socials and download. Becomes a header on mobile.
- **SIDE2 Icon rail:** 72px icons expanding to 260px with labels.
- **SIDE3 Glass drawer:** slides from the edge over a blurred page with staggered links.
- **SIDE4 Filters:** sticky grouped controls with counts and an apply bar on mobile.
- **SIDE5 Contents:** article headings with a marker that glides to the current one.
- **SIDE6 Blog widgets:** search, author, popular posts, tags and newsletter.
- **SIDE7 Cart drawer:** item images, quantity steppers, remove with collapse, running total and checkout demo button.
- **SIDE8 Sticky summary:** price, selections and action following the reader; bottom bar on mobile.
- **SIDE9 Nested tree:** expandable documentation levels with connector lines.
- **SIDE10 Action stack:** floating column of share, save and top buttons with tooltips.

### Overlays

- **OVR1 Glow modal:** centered card scaling from 92%, blurred backdrop and accent halo.
- **OVR2 Bottom sheet:** rises from below with a grab handle and drag to close.
- **OVR3 Full-screen menu:** color layer wipes in with large staggered links.
- **OVR4 Lightbox:** dark stage, swipe, counter, captions and thumbnails.
- **OVR5 Toast:** slides into a corner with icon, undo and shrinking timer line; pauses on hover.
- **OVR6 Tooltip:** small label with arrow after 300ms, also on focus.
- **OVR7 Popover:** anchored card with rich content, closes on outside click.
- **OVR8 Cookie banner:** bottom card with equal accept and reject buttons and preferences.
- **OVR9 Announcement:** slim gradient strip with message, link and close.
- **OVR10 One-time offer:** image and offer shown once per visit after real interaction, easy to dismiss.

### Testimonials

- **TST1 Quote cards:** 3 glass cards with stars, quote, photo and role, the middle one raised.
- **TST2 Auto carousel:** one large quote with portrait, advancing every 6s with progress.
- **TST3 Scrolling wall:** 3 columns drifting at different speeds with faded ends and pause.
- **TST4 Giant quote:** full-width statement revealing word by word.
- **TST5 Video card:** poster with pulsing play button, opening in a lightbox with captions.
- **TST6 Avatar picker:** row of faces; choosing one swaps the quote and rings the face.
- **TST7 Chat bubbles:** messages popping in like a conversation.
- **TST8 Deck:** swipeable stack of quote cards.
- **TST9 Case result:** challenge, action and result with one highlighted figure.
- **TST10 Rating summary:** average, star bars that fill and recent comments.

Sample quotes and ratings are always marked as placeholders.

### Pricing

- **PRC1 Three tiers:** equal cards with the middle plan raised, badged and glowing.
- **PRC2 Comparison table:** sticky plan header, grouped features, ticks and highlighted column.
- **PRC3 Period switch:** sliding toggle; prices roll to new values and savings badge appears.
- **PRC4 Usage slider:** drag quantity and watch plan and price update.
- **PRC5 Single offer:** one wide card with price left and inclusions right.
- **PRC6 Price list:** names and prices joined by dotted leaders, grouped by heading.
- **PRC7 Add-on builder:** base plan plus toggles with a live total.
- **PRC8 Ticket stubs:** perforated pass cards with availability label.
- **PRC9 Expandable rows:** compact plans opening to full details.
- **PRC10 Donation amounts:** amount tiles, custom value and impact line.

### FAQ and tabs

- **INFO1 Accordion:** separated rows, rotating plus icon and smooth height change.
- **INFO2 Sliding tabs:** a filled pill glides between tabs while content fades across.
- **INFO9 Two-column FAQ:** heading and contact note left, accordion right.
- **INFO10 Searchable FAQ:** search field filtering and highlighting matches.
- **INFO11 Category FAQ:** category chips above grouped questions.
- **INFO12 Vertical tabs:** list left and rich panel right; accordion on mobile.
- **INFO13 Image accordion:** opening an item swaps the image beside it.
- **INFO14 Auto tabs:** advances with a progress line, stops on interaction.
- **INFO15 Chat answers:** choosing a question shows typing dots, then the reply.
- **INFO16 Numbered accordion:** large step numbers for ordered explanations.

### Stats, timelines and tables

- **INFO3 Count-up row:** 3 or 4 large figures counting once when visible.
- **INFO4 Timeline:** center line drawing on scroll with dots lighting and cards alternating.
- **INFO5 Process steps:** numbered tiles joined by an animated connector.
- **INFO6 Data table:** sticky header, sortable columns, row highlight and card view on mobile.
- **INFO7 Progress bars:** labeled gradient bars filling once with values.
- **INFO8 Countdown:** days to seconds tiles with flip and an ended message.
- **INFO17 Ring meters:** circular gauges drawing to their value.
- **INFO18 Roadmap:** horizontal phases with status colors and drag scroll.
- **INFO19 Schedule board:** day tabs, time column and colored session blocks.
- **INFO20 Chart card:** bars or line drawing in with tooltips and a text summary.

### Footers

- **FOOT1 Columns:** brand and blurb, 3 link columns, socials and legal row.
- **FOOT2 Centered:** logo, one link row and icons with a thin glow divider.
- **FOOT3 Call to action:** large gradient panel with headline and button above the links.
- **FOOT4 Oversized brand:** giant name across the width that fills with color.
- **FOOT5 Newsletter:** subscription capsule beside link columns.
- **FOOT6 Map and hours:** click-to-load map, hours with today highlighted and contacts.
- **FOOT7 Wave:** layered moving waves leading into a solid footer.
- **FOOT8 Gallery strip:** scrolling row of photos above links.
- **FOOT9 Reveal:** footer uncovered as the page scrolls past it.
- **FOOT10 App download:** store buttons, device image and links.

### Utilities

- **UTL1 Breadcrumbs:** path with chevrons, collapsing in the middle on mobile.
- **UTL2 Back to top:** circle whose ring shows scroll progress.
- **UTL3 Chat link:** floating button with greeting bubble opening a configured chat or WhatsApp number.
- **UTL4 Share:** buttons fanning out, with copy link and confirmation.
- **UTL5 Badges:** pills for new, sale or status, with optional pulsing dot.
- **UTL6 Avatar stack:** overlapping faces with a count.
- **UTL7 Map:** styled preview that loads the live map on click.
- **UTL8 Download button:** file name, size and arrow that drops into a tick.
- **UTL9 Theme switcher:** sun and moon morph plus color swatches.
- **UTL10 Scroll progress:** 3px gradient line at the top.

### Ambient backgrounds

- **BG1 Aurora:** 3 large blurred color orbs drifting over 18 to 30s.
- **BG2 Gradient mesh:** soft multi-point gradient slowly shifting.
- **BG3 Dot grid:** fine dots or lines fading toward the edges.
- **BG4 Particles:** sparse glowing points, fewer on mobile.
- **BG5 Soft waves:** layered curves moving between sections.
- **BG6 Film grain:** faint static texture for editorial warmth.
- **BG7 Pointer glow:** wide soft light following the cursor.
- **BG8 Floating shapes:** circles and organic forms bobbing gently.
- **BG9 Light beams:** angled soft rays from the top.
- **BG10 Photo parallax:** layered imagery moving at different scroll speeds.

## Animation library

Defaults are 600ms, ease-out curve cubic-bezier(.2,.8,.2,1), played once. Each animation has editable duration, delay, easing, intensity and repeat, and a still or simple fade version for reduced motion.

### Entrance

| Name | How it moves | Best for |
| --- | --- | --- |
| Fade | Opacity 0 to 1 | Anything |
| Rise | Moves up 32px while fading in | Sections, cards |
| Drop | Comes from 32px above | Menus, badges |
| Slide left or right | Travels 48px from the side | Zigzag rows |
| Zoom in | Grows from 90% | Cards, images |
| Zoom out | Settles from 110% | Hero photos |
| Blur in | Sharpens from 12px blur | Headlines |
| Rotate in | Turns 8 degrees into place | Stickers, photos |
| Flip X or Y | 3D quarter turn, 700ms | Stat and feature cards |
| Bounce in | Overshoots and settles twice | Playful badges |
| Elastic pop | Scales past 105% with spring | Icons, buttons |
| Clip reveal | Mask opens from one edge, 800ms | Images, headings |
| Curtain | Color panel sweeps off the content | Editorial images |
| Stagger | Children follow 80ms apart | Grids, lists |
| Draw on | Strokes trace their path, 1.2s | Icons, lines, signatures |

### Exit

| Name | How it moves | Best for |
| --- | --- | --- |
| Fade out | Opacity to 0 in 200ms | Toasts, dialogs |
| Slide away | Leaves toward its origin edge | Drawers, sheets |
| Shrink out | Scales to 85% and fades | Filtered cards |
| Collapse | Height closes to zero | Removed rows |
| Swipe off | Follows the drag and leaves | Card decks |

### Attention

| Name | How it moves | Use |
| --- | --- | --- |
| Pulse | Scales to 105% and back | Play or live indicator |
| Glow breathe | Shadow expands over 2s | Main action |
| Shake | 4 quick side moves | Form errors |
| Wobble | Tilts side to side | Stickers |
| Tada | Small grow and twist | Success |
| Heartbeat | Two quick beats | Save heart |
| Float | Bobs 8px over 4s | Hero chips |
| Swing | Pivots from the top | Signs, tags |

### Hover and click

| Element | Effects |
| --- | --- |
| Buttons | Fill sweep, gradient slide, lift, press to 96%, ripple, border trace, magnetic pull, arrow nudge, loading to tick |
| Links and navigation | Underline grow, sliding pill, letter roll, color fade, menu icon morph into a close mark |
| Cards | Lift, 3D tilt, flip, border glow, spotlight, expand details, sibling dimming |
| Images | Zoom, pan, grayscale to color, duotone shift, second-image swap, magnifier |
| Icons | Draw, rotate, bounce, fill, morph |
| Fields | Label float, focus ring grow, underline expand, check draw |
| Click feedback | Ripple, confetti on success, add-to-cart flight, heart burst, copy tick |

### Text only

| Name | How it moves |
| --- | --- |
| Typing and deleting | Characters appear at 95ms and delete at 50ms with a caret |
| Word rise | Words emerge from behind a mask, 60ms apart |
| Letter stagger | Letters fade up, 25ms apart |
| Rotating word | One word swaps vertically every 2.5s |
| Gradient sweep | Color travels across the letters |
| Highlighter | Marker stroke paints behind a phrase |
| Outline to fill | Hollow letters fill on scroll |
| Scramble | Random characters resolve into the text |
| Count-up | Numbers climb over 1.2s |
| Scroll read | Words brighten as the reader scrolls |

### Scroll and background

| Name | How it moves |
| --- | --- |
| Scroll progress | Bar fills with page position |
| Parallax | Layers travel at 0.3 to 0.8 of scroll speed |
| Sticky stack | Sections pile over each other |
| Horizontal travel | Vertical scroll moves a gallery sideways |
| Scroll scale | Media grows from 80% to full width |
| Timeline growth | Line draws to the current position |
| Page transition | Fade, slide or color wipe between pages |
| Ambient loops | Gradient drift, floating shapes, particles, waves, grain |

### Safety rules

Respect reduced motion. Animate transform and opacity where possible. Never flash more than three times a second. Moving or looping content can be paused. Animated text remains readable to screen readers. Nothing essential depends on a pointer. Limit each screen to one strong effect plus quiet supporting motion.

## Customization per element

**Every element:** width, height, alignment, margin, padding, background (color, gradient, image), border, radius, shadow, opacity, layer order, visibility and order per device, hover style, animation, anchor ID, lock.

| Element | Extra settings |
| --- | --- |
| Text | Font, size, weight, line height, letter spacing, case, color, gradient, max width |
| Button | Variant, size, shape, icon, label, link, full width on mobile |
| Image | Source, crop, focal point, fit, ratio, mask, filter, overlay, alt text, lightbox |
| Card and grid | Variant, columns per device, gap, image ratio, equal height, shown fields |
| Carousel | Variant, slides per device, autoplay, interval, loop, arrows, dots, transition |
| Form | Layout, fields, labels, validation messages, steps, endpoint, success message |
| Navigation and sidebar | Variant, position, sticky, transparent, breakpoint, items |
| Overlay | Trigger, size, position, backdrop, close behavior, frequency |
| Section | Layout variant, container width, divider shape, background video or pattern |

**Site-wide:** color theme, light/dark switch, font pair, type scale, radius style, shadow style, spacing density, button style, icon set, motion level (none, subtle, expressive).

## 1. Portfolio and personal

### 1.1 Personal Portfolio (R)

**Look:** warm paper #FAF7F2, ink #1C1B1A, primary #E4572E, accent #17BEBB. Fraunces headings, Inter body. Friendly and editorial.

1. **Navigation** (NAV3): name as logo, Work, About, Contact and a “Hire me” button.
2. **Hero** (HERO1, TEXT5): 7/5 split. “Hi, I’m \[Name\]” with rotating roles, two-line pitch, “See my work” and “Download CV”. Portrait in an arch with two floating chips for availability and experience.
3. **Skills strip** (CAR6): large skill words separated by star marks, pausing on hover.
4. **Selected work** (GRID3, CARD3): one wide and four smaller tiles with project name, type and year. Each opens problem, process, result and gallery.
5. **About** (IMG5, INFO4): photo left, short story and interests right, then a four-step experience timeline.
6. **Praise** (TST1): three quote cards marked as samples.
7. **Contact** (FORM3): invitation and email with copy button left, form right.
8. **Footer** (FOOT4): oversized name, socials, back to top.

**Motion:** word rise, arch image reveal, staggered tiles, timeline draw. **Mobile:** portrait above text; tiles in one column.

### 1.2 Résumé / CV (R)

**Look:** #FFFFFF, #1F2937, primary #1D4ED8, accent #F59E0B. Source Serif 4 and Source Sans 3. Precise and printable.

1. **Profile sidebar** (SIDE1, IMG2): 300px column with photo, name, title, contacts, section links and “Download résumé” (UTL8).
2. **Summary** (TEXT1): four lines with three headline facts beneath.
3. **Experience** (INFO4): role, company, dates and three result bullets; older roles collapse.
4. **Skills** (BADGE chips using UTL5, INFO7): grouped as tools, strengths and languages.
5. **Education and certificates** (CARD4): compact rows with year and verification link.
6. **Projects** (GRID1, CARD1): two columns with tags.
7. **References** (TST1): two entries, hidden by default.
8. **Contact** (FORM1) and slim footer (FOOT2).

**Motion:** timeline draw and bars filling once. **Mobile:** sidebar becomes a header with horizontal section chips. **Print:** white, one column, no navigation or motion.

### 1.3 Photography Studio (R)

**Look:** #0E0E0E, #F2F0EB, primary #F2F0EB, accent #C9A227. Cormorant Garamond and Jost. Quiet gallery.

1. **Navigation** (NAV5): thin logo and menu over the image.
2. **Hero** (HERO6, CAR5): full-screen fading photographs, studio name at lower left, category and location captions.
3. **Introduction** (TEXT1): one centered sentence with wide space around it.
4. **Galleries** (GRID5, GRID2, IMG8): Weddings, Portraits, Travel and Editorial chips; masonry with lightbox.
5. **Featured story** (GRID4): large image, paired details, short narrative.
6. **Packages** (PRC1): three fine-bordered cards with hours, photo count and price placeholder.
7. **About** (IMG5): portrait and first-person note.
8. **Client words** (TST4): one large quote.
9. **Booking** (FORM7): session type, date, message.
10. **Footer** (FOOT8): photo strip and socials.

**Motion:** slow zoom, clip reveals, caption fade. **Mobile:** two-column masonry; swipe lightbox.

### 1.4 Developer Portfolio (N)

**Look:** #0B1020, #E6EDF3, primary #3DDC97, accent #7C9CFF. JetBrains Mono headings, IBM Plex Sans body.

1. **Navigation** (NAV1): handle as logo, section links, code profile button.
2. **Hero** (HERO1, TEXT5): introduction left; terminal window right that types a short profile and commands.
3. **Tech stack** (GRID1, OVR6): icon tiles grouped by front end, back end and tools.
4. **Projects** (GRID5, CARD12): screenshot, description, tags, code and live buttons.
5. **Open work** (INFO3): repositories, contributions and articles as editable figures.
6. **Experience** (INFO4): commit-log style with short codes and dates.
7. **Notes** (CARD9): three latest articles with reading time.
8. **Contact** (FORM1): console-styled fields, copy email button.
9. **Footer** (FOOT2).

**Motion:** typing, spotlight, scrambled headings, dot grid behind. **Mobile:** terminal below text; code scrolls inside its box.

### 1.5 Creator Link Page (N)

**Look:** gradient #FF8A65 to #7E57C2, white text and primary, accent #FFD54F. Poppins. Bright and phone-first.

1. **Profile** (IMG2): 112px avatar with ring, name, one-line bio, social icons.
2. **Highlight** (TST5 video card): latest video, loading on click.
3. **Links** (BTN9): 5 to 8 full-width pills with icon and title; one marked featured.
4. **Latest** (CAR2): product or post cards.
5. **Support** (CARD2): tip or collaboration buttons using configured links.
6. **Newsletter** (FORM6).
7. **Share and footer** (UTL4, FOOT2).

**Motion:** drifting gradient, staggered buttons, lift on hover. **Mobile:** 480px single column, which desktop centers.

## 2. Business and services

### 2.1 Corporate Business (R)

**Look:** #FFFFFF, #0F1E33, primary #1E5EFF, accent #00B4A0. Manrope. Calm and trustworthy.

1. **Announcement and navigation** (OVR9, NAV4): services grouped in a mega menu, “Talk to us” button.
2. **Hero** (HERO1): value headline, two lines, two buttons; team photo with floating result card.
3. **Clients** (CAR6): six placeholder logos.
4. **Services** (CARD2): three cards with icon tiles and links.
5. **Why us** (GRID4, TEXT3): two alternating rows with checklists.
6. **Numbers** (INFO3): four figures on a navy band.
7. **Process** (INFO5): Discover, Plan, Deliver, Support.
8. **Team** (CARD6): four people.
9. **Testimonials** (TST2).
10. **Closing band and footer** (FOOT3, FOOT1).

**Motion:** rise and stagger, count-up, mesh glow in the hero. **Mobile:** drawer menu; figures 2 by 2.

### 2.2 Creative Agency (R)

**Look:** #F4F1EA, #111111, primary #FF4D00, accent #C6F432. Space Grotesk and DM Sans. Bold and oversized.

1. **Navigation** (NAV5): wordmark and menu circle.
2. **Hero** (HERO4): three huge lines with a small looping image set inside one line, location note below.
3. **Service marquee** (CAR6): two rows running opposite ways.
4. **Selected work** (GRID1, CARD3): offset two columns with client, discipline and a “View” cursor label.
5. **Services** (INFO13): large rows that reveal an image as they open.
6. **Process** (GRID10): four colored cards stacking on scroll.
7. **Studio** (GRID9): horizontal photos of people and space.
8. **Client quote** (TST4).
9. **Project enquiry** (FORM5): name, need, budget range, timeline.
10. **Footer** (FOOT3): “Start a project” in giant type.

**Motion:** letter stagger, sticky stack, magnetic buttons, color wipe between pages. **Mobile:** single column; horizontal gallery stacks.

### 2.3 Consultant / Coach (N)

**Look:** #FBF9F4, #23302B, primary #2F6B4F, accent #D9A441. Lora and Nunito Sans. Personal and reassuring.

1. **Navigation** (NAV1): name, links, “Book a call”.
2. **Hero** (HERO9): portrait, clear promise and three-field enquiry form.
3. **Is this you?** (TEXT3): four common struggles.
4. **Ways to work** (CARD7): single session, programme, team workshop.
5. **Method** (INFO5): four numbered steps.
6. **Stories** (TST9): starting point, approach and change, marked as samples.
7. **About** (IMG3): story and credentials.
8. **Free guide** (CARD4, UTL8): cover image and download.
9. **FAQ** (INFO9).
10. **Booking and footer** (FORM7, FOOT1).

**Motion:** soft rise, connector draw, gentle waves. **Mobile:** form below promise; sticky booking button.

### 2.4 Construction and Home Services (N)

**Look:** #FFFFFF, #20242A, primary #F2A900, accent #2B4C7E. Barlow Condensed and Barlow. Sturdy, square corners.

1. **Contact bar and navigation** (NAV1): phone, hours, “Get a quote”.
2. **Hero** (HERO2): site photograph, service area and two buttons.
3. **Promises** (CARD2): licensed, on schedule, clear pricing, each editable.
4. **Services** (CARD1): six photo cards.
5. **Before and after** (IMG7): large comparison with project note.
6. **Projects** (GRID5): home, commercial and repair filters.
7. **How a job runs** (INFO5).
8. **Reviews** (TST1).
9. **Service area** (UTL7) with town list.
10. **Quote** (FORM4): job type, photo selection, location, contact.
11. **Footer** (FOOT6).

**Motion:** slide from sides, handle hint, count-up. **Mobile:** fixed call and quote buttons.

### 2.5 Law and Accounting Firm (N)

**Look:** #F8F6F1, #141A2A, primary #1F2A4D, accent #A8854A. Libre Baskerville and Libre Franklin. Formal and spacious.

1. **Navigation** (NAV2): centered firm name.
2. **Hero** (HERO4): restrained headline, architectural photo, “Request a consultation”.
3. **Practice areas** (GRID1): bordered two-column list with one-line summaries.
4. **Firm** (GRID4, INFO3): history and four figures.
5. **People** (CARD6): monochrome portraits gaining color on hover.
6. **Approach** (INFO16).
7. **Insights** (CARD9): three articles with dates.
8. **Questions** (INFO1).
9. **Consultation** (FORM2): matter type and confidentiality note to edit.
10. **Offices and footer** (FOOT6).

**Motion:** fades and fine line draws only. **Mobile:** one column, tappable phone numbers.

## 3. Store and commerce

All stores use a same-tab cart drawer (SIDE7), product pages with a thumbnail gallery (CAR4), option swatches, quantity stepper, toast confirmation and a labeled demo checkout.

### 3.1 Online Store (R)

**Look:** #FFFFFF, #16181D, primary #2540D9, accent #FF6B35. Plus Jakarta Sans. Clean retail.

1. **Offer bar and navigation** (OVR9, NAV6).
2. **Hero** (HERO6): three promotions with product cut-outs.
3. **Categories** (IMG2): six circles, scrollable on phones.
4. **Bestsellers** (CAR2, CARD5).
5. **Promo tiles** (GRID7).
6. **New arrivals** (GRID1, CARD5): four columns with load more.
7. **Benefits** (CARD2): delivery, returns, support, editable.
8. **Reviews** (TST10).
9. **Newsletter and footer** (FOOT5).

**Shop page:** filter sidebar, sort, active filter chips, numbered pages. **Motion:** image swap, fly to cart, badge pop, skeletons. **Mobile:** two-column products, filter sheet, bottom dock.

### 3.2 Digital Downloads (R)

**Look:** #0F0F14, #F5F5F7, primary #8B5CF6, accent #22D3EE. Sora and Inter.

1. **Navigation** (NAV6).
2. **Hero** (HERO7): search with format chips.
3. **Featured pack** (GRID3): large preview with contents, size and formats.
4. **Library** (GRID5, CARD12): badge, preview and add buttons.
5. **Preview** (OVR1): image carousel or audio sample.
6. **Licenses** (PRC2): personal, commercial, team.
7. **How it works** (INFO5).
8. **FAQ** (INFO10) and footer (FOOT1).

Paid files need a protected delivery service. **Motion:** glow borders, preview scale-in, light beams. **Mobile:** one-column library, preview as bottom sheet.

### 3.3 Fashion Boutique (N)

**Look:** #F6F2EE, #191716, primary #191716, accent #A4533B. Playfair Display and Figtree. Sharp-edged lookbook.

1. **Navigation** (NAV2): transparent over video.
2. **Campaign** (HERO5): season title and “Shop the collection”.
3. **Two collections** (GRID8): tall panels that widen.
4. **New pieces** (CAR3).
5. **Shop the look** (IMG10): hotspots with price and add button.
6. **Lookbook** (GRID9).
7. **Brand story** (GRID4).
8. **Styled by customers** (GRID6): placeholder gallery.
9. **Newsletter and footer** (FORM6, FOOT4).

**Motion:** curtain reveals, slow zoom, image swap. **Mobile:** swipe collections; full-width lookbook.

### 3.4 Electronics and Gadgets (N)

**Look:** #0A0C10, #EDEFF3, primary #0A84FF, accent #30D158. Outfit and Inter.

1. **Navigation** (NAV4).
2. **Hero** (HERO3): floating product render with price and buy button.
3. **Feature tiles** (GRID3): camera, battery, sound and display.
4. **Deals** (INFO8, CAR2): countdown tied to a real end date.
5. **Catalog** (CARD5): spec chips and compare checkbox.
6. **Compare** (PRC2 layout): up to three products.
7. **Inside** (IMG10).
8. **Warranty, FAQ and footer** (CARD2, INFO1, FOOT1).

**Motion:** float, scroll scale, spec count-up. **Mobile:** comparison scrolls sideways with a fixed label column.

### 3.5 Grocery and Organic (N)

**Look:** #FDFCF7, #1E2B1F, primary #3A7D44, accent #F4A259. Quicksand and Nunito. Fresh and rounded.

1. **Navigation** (NAV6).
2. **Hero** (HERO8): produce collage and delivery message.
3. **Aisles** (CARD1): eight category tiles.
4. **Today’s picks** (CARD5): weight selector and stepper.
5. **Offers** (CAR1).
6. **Weekly box** (PRC3): three demo subscription sizes.
7. **Our farms** (CARD4).
8. **Delivery check** (FORM6): postcode field labeled demo.
9. **Footer** (FOOT7).

**Motion:** bouncy add button, floating shapes, badge pop. **Mobile:** two columns, sticky cart total, bottom dock (NAV7).

## 4. Technology and apps

### 4.1 SaaS Landing (R)

**Look:** #FFFFFF, #101828, primary #5B5BF7, accent #12B981. Inter Tight and Inter. Light and airy.

1. **Navigation** (NAV3): logo, Features, Pricing, Contact, “Start free” demo button.
2. **Hero** (HERO3, HEAD4): outcome headline, two buttons, tilted dashboard in a browser frame over a gradient mesh.
3. **Trust strip** (CAR6): placeholder logos.
4. **Feature bento** (GRID3): six tiles, two with small animated charts.
5. **Workflows** (INFO14): Plan, Build and Report tabs, each with screenshot and three points.
6. **Detail rows** (GRID4, TEXT3): integrations, teamwork and security.
7. **Figures** (INFO3).
8. **Pricing** (PRC3, PRC1).
9. **Praise** (TST3).
10. **FAQ** (INFO9).
11. **Closing panel and footer** (FOOT3).

**Motion:** screenshot flattening, staggered tiles, rolling prices. **Mobile:** tabs become accordion; plans stack with featured first.

### 4.2 Product Launch (R)

**Look:** #000000, #F5F5F7, primary #2997FF, accent #FF9F0A. Urbanist. Cinematic, one product.

1. **Slim navigation** (NAV1): product name, anchors, sticky “Buy”.
2. **Reveal** (HERO2): product emerging under light beams with name and price.
3. **Story** (GRID10): product stays pinned while three feature messages change.
4. **Highlights** (GRID3): four large claims to be edited with real facts.
5. **Colors** (BROWSE8): swatches that crossfade the product image.
6. **Parts** (IMG10): labeled hotspots.
7. **Film** (TST5 video card).
8. **Specifications** (INFO6).
9. **Reviews and FAQ** (TST1, INFO1).
10. **Buy panel and footer** (PRC5, FOOT2).

**Motion:** scroll scale, pinned story, blur-in headings. **Mobile:** static stacked story, fixed buy bar.

### 4.3 Mobile App (N)

**Look:** #F5F3FF, #1E1B39, primary #6D4AFF, accent #FF7AA2. Lexend. Rounded and playful.

1. **Navigation** (NAV3).
2. **Hero** (HERO1, IMG9): benefit headline, store buttons using configured links, two overlapping phones.
3. **Benefits** (CARD2): three cards.
4. **Screens** (CAR3): phone screens with captions.
5. **Feature explorer** (INFO13): opening an item changes the phone screen.
6. **Getting started** (INFO5): three steps.
7. **Plans** (PRC1).
8. **Comments** (TST7).
9. **FAQ** (INFO1).
10. **Download footer** (FOOT10).

**Motion:** floating phones, morphing blobs, bubble pop-ins. **Mobile:** one phone, swipeable screens.

### 4.4 Developer Tool and Docs (N)

**Look:** #FFFFFF, #0F172A, primary #0D9488, accent #6366F1. Geist and Geist Mono.

1. **Navigation** (NAV1, BROWSE7): docs, changelog, search shortcut.
2. **Hero** (HERO3): one-line value and copyable install command.
3. **Code examples** (INFO2): language tabs with copy button.
4. **Features** (CARD2): six cards in three columns.
5. **Quick start** (INFO16).
6. **Docs layout** (SIDE9, SIDE5): tree left, article center, contents right, callouts.
7. **Page links** (PAGE2).
8. **Changelog** (INFO4): versions with type badges.
9. **Footer** (FOOT1).

**Motion:** typed command, copy tick, gliding contents marker. **Mobile:** tree in drawer, contents in dropdown.

### 4.5 Waitlist / Coming Soon (N)

**Look:** #07070A, #FFFFFF, primary #E879F9, accent #38BDF8. Syne and Inter.

1. **Header:** centered logo and socials.
2. **Hero** (HERO10, FORM6): promise, launch date, countdown and email capsule over aurora.
3. **Teasers** (CARD12): three blurred previews with short hints.
4. **Why join** (TEXT3).
5. **Roadmap** (INFO18).
6. **FAQ** (INFO1).
7. **Footer** (FOOT2).

Sign-ups need a configured endpoint. **Motion:** aurora, digit flips, success confetti. **Mobile:** 2 by 2 countdown tiles.

## 5. Food and hospitality

### 5.1 Restaurant / Café (R)

**Look:** #FFF8EF, #2A1A12, primary #B4442C, accent #6B8F47. DM Serif Display and DM Sans. Warm and textured.

1. **Navigation** (NAV2): Menu, Story, name, Gallery, Visit and “Reserve”.
2. **Hero** (HERO2): signature dish, open hours badge, menu and reserve buttons.
3. **Story** (GRID4): two overlapping photos and short history.
4. **Menu** (INFO2, PRC6): Starters, Mains, Desserts and Drinks with diet tags.
5. **Specials** (CAR2).
6. **Atmosphere** (GRID7, IMG8).
7. **Guest words** (TST2).
8. **Reservation** (FORM7): date, time, guests, request.
9. **Visit** (FOOT6): map, hours with today highlighted, phone.

**Motion:** slow zoom, menu rows rising, grain texture. **Mobile:** sticky call and reserve bar; scrollable menu tabs.

### 5.2 Bakery (N)

**Look:** #FFF3F0, #4A2C2A, primary #D96C75, accent #F2B950. Pacifico logo with Nunito. Soft and round.

1. **Navigation** (NAV2).
2. **Hero** (HERO8): tilted bread and cake photos with “Order for pickup”.
3. **Fresh today** (CAR2): items with baked-time badges.
4. **Shop** (BROWSE2, CARD5): bread, pastry and cake chips.
5. **Custom cake** (FORM4): occasion, size, flavor, date, note and summary.
6. **Celebrations** (GRID2).
7. **Our process** (INFO5): mix, rest, bake, share.
8. **Reviews** (TST1).
9. **Visit and footer** (FOOT6).

**Motion:** wobbling stickers, pop-in cards, step transitions. **Mobile:** two-column products, full-width order steps.

### 5.3 Fine Dining (N)

**Look:** #12100E, #EDE6D8, primary #B89B5E, accent #6E2C2C. Cormorant and Raleway. Quiet luxury.

1. **Navigation** (NAV5).
2. **Hero** (HERO5): candlelit loop and restaurant name.
3. **Philosophy** (TEXT1): one centered paragraph.
4. **Tasting menu** (PRC6): numbered courses with pairing note and price placeholder.
5. **Chef** (IMG3, TEXT2).
6. **Room** (CAR5): slow interior photos.
7. **Private dining** (CARD4).
8. **Reservation** (FORM5): guests, date, seating, contact.
9. **Footer** (FOOT2): address, hours, dress note.

**Motion:** long fades and drawing gold lines. **Mobile:** centered single column and a reserve button.

### 5.4 Hotel and Resort (N)

**Look:** #FAF6EE, #12343B, primary #12343B, accent #C98F5A. Marcellus and Mulish.

1. **Navigation** (NAV1): transparent, “Book a stay”.
2. **Hero** (HERO6, BROWSE10): scenery slides with check-in, check-out and guests.
3. **Welcome** (HEAD3).
4. **Rooms** (CARD4, CAR1): photos, size, beds and rate placeholder.
5. **Amenities** (GRID1): icon tiles.
6. **Experiences** (GRID8).
7. **Gallery** (GRID6).
8. **Guests** (TST10).
9. **Location** (UTL7) with travel distances.
10. **Booking band and footer** (FOOT3).

Availability is a demo until connected. **Motion:** crossfade, photo parallax. **Mobile:** booking bar opens a bottom sheet.

### 5.5 Food Truck / Cloud Kitchen (N)

**Look:** #FFD23F, #1A1A1A, primary #EE4266, accent #0EAD69. Bungee and Rubik. Loud sticker style.

1. **Navigation** (NAV1).
2. **Hero** (HERO1): huge slogan, tilted food cut-out, spinning offer badge.
3. **Offer ticker** (CAR6).
4. **Menu** (BROWSE2, CARD5): burgers, wraps, sides and drinks with spice marks.
5. **Combos** (PRC1).
6. **Where we are** (INFO19): weekly locations with today marked.
7. **Photos** (GRID2).
8. **Order** (BTN9): configured delivery or WhatsApp links.
9. **Footer** (FOOT4).

**Motion:** bounce, spinning badge, tada on add. **Mobile:** bottom dock (NAV7) with Menu, Find and Order.

## Reference designs for the shared library

Categories 6–10 provide composition examples and requirements for reusable capabilities. Use these examples to verify the library can support the described sections and interactions in Blank and existing projects. The template picker scope remains categories 1–5 and Blank site.

## 6. Health and wellness (reference)

Health templates avoid outcome promises, include an editable disclaimer and collect only basic enquiry details.

### 6.1 Healthcare / Medical Center (R)

**Look:** #FFFFFF, #132A3E, primary #0B7FAB, accent #2EC4A6. Figtree. Clear, high contrast, large text.

1. **Emergency bar and navigation** (OVR9, NAV4): editable emergency number and “Book appointment”.
2. **Hero** (HERO1): reassuring headline, two buttons, care-team photo.
3. **Quick actions** (CARD2): find a doctor, book, visit information.
4. **Departments** (GRID1): eight icon cards with short descriptions.
5. **Doctors** (BROWSE2, CARD6): specialty filter, qualifications placeholder and visit days.
6. **Your visit** (INFO5): book, arrive, consult, follow up.
7. **Facilities** (CAR4).
8. **FAQ** (INFO10).
9. **Map and hours** (FOOT6).

**Motion:** short fades and soft waves only. **Mobile:** fixed call and book buttons.

### 6.2 Gym and Fitness (R)

**Look:** #0D0D0D, #FFFFFF, primary #D7FF1F, accent #FF3B30. Anton and Archivo. High energy, angled dividers, dark text on lime buttons.

1. **Navigation** (NAV1): “Join now”.
2. **Hero** (HERO5): training loop, three-word headline, free trial button.
3. **Marquee** (CAR6): giant outline words.
4. **Programmes** (GRID8): strength, cardio, mobility, boxing.
5. **Timetable** (INFO19): day tabs, level and coach, next class highlighted.
6. **Trainers** (CARD11).
7. **Facility** (GRID9).
8. **Member stories** (TST9): consent-required samples.
9. **Plans** (PRC1, PRC3).
10. **Trial and footer** (FORM1, FOOT4).

**Motion:** fast slides, count-up, outline to fill, light beams. **Mobile:** swipe timetable days, sticky join button.

### 6.3 Yoga Studio (N)

**Look:** #F5F0E8, #3B3A36, primary #7A8F6A, accent #C97B63. Gilda Display and Karla. Calm, arched shapes.

1. **Navigation** (NAV2).
2. **Hero** (HERO4, IMG3): quiet headline and arched photograph.
3. **Intention** (TEXT1).
4. **Class styles** (CARD1): three or four with level and duration.
5. **Week** (INFO19): schedule with booking demo.
6. **Teachers** (IMG2, TEXT1).
7. **Space** (CAR5).
8. **Passes** (PRC8).
9. **Words** (TST4).
10. **Newsletter and footer** (FORM6, FOOT7).

**Motion:** breathing circle, long fades, gentle waves. **Mobile:** schedule as day accordion.

### 6.4 Salon and Spa (N)

**Look:** #FBF4F3, #2D1F24, primary #9D4E6C, accent #D4AF7A. Italiana and Jost.

1. **Navigation** (NAV2): “Book”.
2. **Hero** (HERO6): hair, skin and spa slides.
3. **Services** (INFO1, PRC6): grouped with duration and price placeholder.
4. **Transformations** (IMG7).
5. **Stylists** (CARD6): specialty and booking link.
6. **Gallery** (GRID2, IMG8).
7. **Offer** (CARD3) with editable end date.
8. **Guests** (TST2).
9. **Booking** (FORM7).
10. **Visit and footer** (FOOT6).

**Motion:** gold shimmer, clip reveals, pointer glow. **Mobile:** sticky book and call bar.

### 6.5 Dental Clinic (N)

**Look:** #F4FBFF, #0F2D4A, primary #1496E0, accent #5ED3C6. Poppins and Open Sans. Bright and rounded.

1. **Navigation** (NAV1): phone and book button.
2. **Hero** (HERO9): friendly headline and appointment form.
3. **Treatments** (CARD2): six with plain-language descriptions.
4. **First visit** (INFO5).
5. **Comfort** (GRID4, TEXT3): what helps nervous patients.
6. **Team** (CARD6).
7. **Clinic tour** (CAR4).
8. **Fees** (PRC9): editable ranges.
9. **FAQ** (INFO15).
10. **Map and footer** (FOOT6).

**Motion:** floating icons, connector draw. **Mobile:** form follows hero text; fixed call button.

## 7. Education (reference)

### 7.1 School / College (R)

**Look:** #FFFFFF, #14213D, primary #14213D, accent #FCA311. Merriweather and Work Sans.

1. **Navigation** (NAV4): programmes, admissions and campus.
2. **Hero** (HERO6): campus slides with “Apply” and “Visit”.
3. **Notices** (CAR8).
4. **Programmes** (GRID5, CARD1): filter by level.
5. **Figures** (INFO3).
6. **Principal’s message** (IMG5, TEXT2).
7. **Admissions** (INFO4): dates and documents.
8. **Campus life** (GRID3).
9. **News and events** (CARD9, CARD4).
10. **Enquiry and footer** (FORM2, FOOT1).

**Motion:** count-up, timeline draw, rise. **Mobile:** quick links for apply, fees and contact.

### 7.2 Online Courses (R)

**Look:** #FAFAFF, #1C1D3A, primary #6246EA, accent #FF8906. Sora and Inter.

1. **Navigation** (NAV6).
2. **Hero** (HERO7): course search and popular topics.
3. **Categories** (BROWSE2).
4. **Featured courses** (CAR2, CARD1): level, length, lessons, placeholder rating.
5. **Learning path** (INFO18).
6. **Instructors** (CARD6).
7. **Outcomes** (TEXT3).
8. **Learner words** (TST1).
9. **Plans** (PRC1).
10. **FAQ and footer** (INFO1, FOOT5).

**Course page:** preview video, curriculum accordion, instructor and sticky enrol summary (SIDE8). Enrolment and protected lessons need a service. **Motion:** card lift, progress rings. **Mobile:** fixed enrol bar.

### 7.3 Coaching Institute (N)

**Look:** #FFFFFF, #101935, primary #D7263D, accent #1B98E0. Montserrat and Noto Sans. Dense but ordered.

1. **Offer bar and navigation** (OVR9, NAV1).
2. **Hero** (HERO9): demo-class form and next batch date.
3. **Exam categories** (CARD2).
4. **Upcoming batches** (INFO6): timing, mode, fees, enquire button.
5. **Method** (INFO5).
6. **Results** (CAR2): consent-required placeholders.
7. **Faculty** (CARD6).
8. **Study material** (UTL8 list).
9. **FAQ** (INFO11).
10. **Contact and footer** (FOOT6, UTL3).

**Motion:** notice ticker, count-up. **Mobile:** batch cards, sticky call and enquire.

### 7.4 Preschool (N)

**Look:** #FFFDF5, #2E2A4F, primary #FF6B6B, accent #4ECDC4. Fredoka and Nunito. Crayon shapes and blobs; dark text on coral buttons.

1. **Navigation** (NAV2).
2. **Hero** (HERO8): playful collage and “Plan a visit”.
3. **Age groups** (CARD2): four colors.
4. **A day here** (INFO4).
5. **Learning areas** (GRID3, IMG4).
6. **Safety** (TEXT3): editable checklist.
7. **Teachers** (CARD6).
8. **Activities** (GRID2): placeholder images; publish children’s photos only with consent.
9. **Parent words** (TST7).
10. **Visit form and footer** (FORM1, FOOT7).

**Motion:** float, swing, pop. **Mobile:** swipe age cards, large buttons.

### 7.5 Library / Learning Resources (N)

**Look:** #F7F5F0, #222222, primary #355C7D, accent #C06C84. Newsreader and Public Sans.

1. **Navigation** (NAV1).
2. **Hero** (HERO7): search by title or topic.
3. **Subjects** (CARD1).
4. **Browse** (SIDE4, CARD4, BROWSE6): filters with grid or list.
5. **A–Z** (PAGE6).
6. **Featured collection** (CAR3).
7. **Reading page** (SIDE5, TEXT4).
8. **Downloads** (UTL8).
9. **Visit and footer** (FOOT6).

**Motion:** smooth filtering and reading progress. **Mobile:** filters in drawer, list view by default.

## 8. Events, booking and travel (reference)

### 8.1 Conference (R)

**Look:** #0C0A1F, #FFFFFF, primary #FF3D71, accent #3DD6F5. Unbounded and Inter.

1. **Navigation** (NAV1): “Get tickets”.
2. **Hero** (HERO10): name, date, venue and countdown.
3. **Highlights** (INFO3): speakers, sessions, days.
4. **About** (HEAD3).
5. **Speakers** (CARD11): portrait front, talk on the back.
6. **Agenda** (INFO19): day tabs and track filters.
7. **Tickets** (PRC8).
8. **Sponsors** (GRID1): tiers with placeholders.
9. **Venue** (UTL7).
10. **FAQ and footer** (INFO1, FOOT3).

**Motion:** gradient waves, digit flips, card turns. **Mobile:** timeline agenda, sticky ticket button.

### 8.2 Appointment Booking (R)

**Look:** #F8FAFC, #0F172A, primary #0EA5E9, accent #F97316. Manrope. Task-first.

1. **Navigation** (NAV1).
2. **Hero** (HERO9): “Book in three steps” with service picker.
3. **Services** (CARD4): duration and price.
4. **Staff** (CARD6): or “anyone available”.
5. **Booking flow** (FORM4, FORM7, SIDE8): service, time, details, review.
6. **What to expect** (INFO5).
7. **Reviews** (TST10).
8. **Policies** (INFO1).
9. **Contact and footer** (FOOT6).

Slots are samples until a booking service is connected. **Motion:** step slides and success tick. **Mobile:** summary as bottom bar.

### 8.3 Wedding (N)

**Look:** #FDF9F5, #3D2F2F, primary #A8656B, accent #8A9A7B. Great Vibes and EB Garamond.

1. **Monogram navigation** (NAV2).
2. **Hero** (HERO2): couple photo, names, date and place.
3. **Countdown** (INFO8).
4. **Our story** (INFO4).
5. **Events** (CARD1): ceremony and reception with times and map.
6. **People** (CARD6).
7. **Gallery** (GRID2, IMG8).
8. **RSVP** (FORM1): attendance, guests, meal choice.
9. **Stay and gifts** (CARD4).
10. **Footer** (FOOT2).

**Motion:** subtle pausable petals, monogram draw-on. **Mobile:** one column with fixed RSVP button.

### 8.4 Music Festival (N)

**Look:** #1A0533, #FFFFFF, primary #FF2E93, accent #FFE600. Rubik Mono One and Rubik. Poster style.

1. **Navigation** (NAV5).
2. **Hero** (HERO5): crowd loop, giant dates.
3. **Ticker** (CAR6).
4. **Lineup** (HEAD4): names sized by billing.
5. **Artists** (CAR7, CARD3).
6. **Timetable** (INFO19): stages and clash highlighting.
7. **Passes** (PRC8).
8. **Last year** (GRID2).
9. **Plan your visit** (INFO11, UTL7).
10. **Footer** (FOOT4).

**Motion:** marquee, color shift, tilt, no strobing. **Mobile:** timetable by stage tabs.

### 8.5 Travel and Tours (R)

**Look:** #FFFFFF, #102A36, primary #0A7C86, accent #FF8552. Bricolage Grotesque and Inter.

1. **Navigation** (NAV1).
2. **Hero** (HERO7): destination, month and travelers search over scenery.
3. **Destinations** (CAR3).
4. **Trip styles** (GRID8).
5. **Packages** (CARD10): days and price.
6. **Sample itinerary** (INFO4).
7. **Why travel with us** (CARD2).
8. **Travelers** (TST2).
9. **Enquiry** (FORM4).
10. **Footer** (FOOT8).

**Trip page:** gallery, daily plan, inclusions and sticky price (SIDE8). **Motion:** layered parallax and route line draw. **Mobile:** swipe packages.

## 9. Media and community (reference)

### 9.1 Blog / News (R)

**Look:** #FFFFFF, #141414, primary #C1121F, accent #003049. Source Serif 4 and Inter. Ruled editorial grid.

1. **Masthead and categories** (NAV2).
2. **Breaking line** (CAR8).
3. **Lead stories** (GRID7): one large, two smaller.
4. **Latest** (CARD9, SIDE6): article grid with widgets.
5. **Topic bands** (CAR2).
6. **Opinion** (CARD6 with headline).
7. **More stories** (PAGE3).
8. **Newsletter** (FORM6).
9. **Footer** (FOOT1).

**Article page:** breadcrumbs, hero image, contents, share and related. **Motion:** reading progress and image pan. **Mobile:** single feed, widgets last.

### 9.2 Magazine / Lifestyle (N)

**Look:** #FFFDF8, #111111, primary #111111, accent #FF5A36. Bodoni Moda and Work Sans.

1. **Large masthead** (NAV2).
2. **Cover story** (HERO4).
3. **Features** (GRID3).
4. **Editor’s note** (TEXT2).
5. **Photo essay** (CAR5).
6. **Sections** (GRID4).
7. **Popular** (numbered CARD4 list).
8. **Subscribe** (FORM6).
9. **Footer** (FOOT4).

**Story page:** full-width images and pull quotes (TEXT4). **Motion:** mask reveals, masthead shrink. **Mobile:** full-bleed cover and vertical feed.

### 9.3 Podcast (N)

**Look:** #15121C, #F4EFFA, primary #F25F5C, accent #FFE066. Epilogue.

1. **Navigation** (NAV1).
2. **Hero** (HERO1): cover art, show pitch, latest episode player.
3. **Platforms** (BTN3).
4. **Episodes** (BROWSE1, CARD4, PAGE3): search, duration, play.
5. **Featured clip** (TST5).
6. **Hosts** (CARD6).
7. **Guests** (CAR2).
8. **Listener words** (TST7).
9. **Subscribe and footer** (FOOT5).

The player is sticky; uninterrupted playback needs the single-page layout. **Motion:** equalizer while playing. **Mobile:** compact bottom player.

### 9.4 Community (R)

**Look:** #F9F8FF, #201A3D, primary #7048E8, accent #20C997. Lexend and Inter.

1. **Navigation** (NAV3).
2. **Hero** (HERO8): member photos and “Join the community”.
3. **Members** (UTL6, INFO3).
4. **Groups** (GRID5, CARD1).
5. **Events** (CARD4).
6. **Discussions** (CARD9 list).
7. **Member stories** (TST6).
8. **Guidelines** (TEXT3).
9. **Join** (FORM4).
10. **Footer** (FOOT1).

Posting and membership are demos. **Motion:** floating avatars and aurora. **Mobile:** swipe groups.

### 9.5 Nonprofit (R)

**Look:** #FFFCF5, #1F2D24, primary #1B7F5B, accent #F4B400. Bitter and Source Sans 3.

1. **Navigation** (NAV1): “Donate”.
2. **Hero** (HERO2): respectful, consented photograph.
3. **Mission** (TEXT1).
4. **Impact** (CARD8).
5. **Programs** (CARD1).
6. **Campaign** (INFO7): raised amount, goal and date, all editable.
7. **Story** (GRID4).
8. **Give** (PRC10): configured external donation link.
9. **Volunteer** (FORM1).
10. **Footer** (FOOT7).

**Motion:** bar fill, count-up, waves. **Mobile:** sticky donate button.

## 10. Platforms and listings (reference)

These are front-end templates. Accounts, posting, messaging and payments need a backend.

### 10.1 Online Platform (R)

**Look:** #FFFFFF, #111827, primary #4F46E5, accent #06B6D4. Plus Jakarta Sans.

1. **Navigation** (NAV4).
2. **Hero** (HERO7).
3. **Categories** (CARD2).
4. **Featured** (CAR2, CARD1).
5. **How it works** (INFO5).
6. **Directory** (GRID5, BROWSE1, BROWSE6).
7. **Figures** (INFO3).
8. **Plans** (PRC1).
9. **Account demo** (FORM1): disabled and labeled “Demo only”.
10. **Footer** (FOOT1).

**Motion:** staggered results, skeletons, mesh. **Mobile:** filter sheet and bottom dock.

### 10.2 Marketplace (R)

**Look:** #FAFAF9, #1C1917, primary #EA580C, accent #0D9488. Figtree.

1. **Navigation** (NAV6).
2. **Hero** (HERO7).
3. **Categories** (CARD1).
4. **Trending** (CAR2, CARD5) with seller line.
5. **Browse** (SIDE4, BROWSE4, PAGE3).
6. **Top sellers** (CARD6).
7. **Trust** (TEXT3).
8. **Sell** (FORM4) demo.
9. **Footer** (FOOT5).

**Item page:** gallery, details, seller card. **Motion:** lift and heart burst. **Mobile:** two-column items.

### 10.3 Real Estate (R)

**Look:** #FFFFFF, #172026, primary #14532D, accent #CA8A04. Libre Caslon Text and Inter.

1. **Navigation** (NAV1).
2. **Hero** (HERO7): buy or rent, location and price.
3. **Featured** (CAR2, CARD10).
4. **Neighborhoods** (GRID8).
5. **Listings** (BROWSE3, BROWSE6, PAGE1).
6. **Loan estimate** (PRC4): labeled estimate.
7. **Agents** (CARD6).
8. **Clients** (TST1).
9. **Enquiry and footer** (FORM1, FOOT6).

**Property page:** photo mosaic, facts, floor plan, map and sticky agent box. **Motion:** image zoom and smooth filtering. **Mobile:** swipe photos, fixed contact bar.

### 10.4 Job Board (R)

**Look:** #F8FAFC, #0B1220, primary #2563EB, accent #16A34A. Inter. Compact and scannable.

1. **Navigation** (NAV1).
2. **Hero** (HERO7): role and location.
3. **Categories** (CARD2).
4. **Featured employers** (CAR6).
5. **Jobs** (CARD4, BROWSE9): logo, salary, tags, save.
6. **Filters and pages** (SIDE4, PAGE1).
7. **Career advice** (CARD9).
8. **Alerts** (FORM6).
9. **Footer** (FOOT1).

**Job page:** description, requirements, sticky apply summary and demo form. **Motion:** row highlight and drawer slide. **Mobile:** filter sheet, fixed apply button.

### 10.5 Local Directory (N)

**Look:** #FFFEFB, #23211F, primary #D9480F, accent #1971C2. Outfit and Noto Sans.

1. **Navigation** (NAV1).
2. **Hero** (HERO7): what and where.
3. **Categories** (GRID1).
4. **Popular places** (CAR2, CARD10).
5. **Explore** (CARD4, UTL7): list beside map.
6. **Collections** (CARD3).
7. **Recent reviews** (TST1): samples.
8. **Add a listing** (FORM4) demo.
9. **Footer** (FOOT1).

**Business page:** gallery, hours, contacts and reviews. **Motion:** pin drop and card highlight. **Mobile:** list and map toggle, bottom dock.

## Build order and acceptance

Keep the 25 templates in categories 1–5 and Blank site available as the library grows. Use categories 6–10 to identify remaining library work and verify that the parts work together in custom sites.

1. Implement the remaining reusable elements, variants, layout patterns, form controls, browsing tools, and interaction states from the entire catalog.
2. Implement the remaining animations, triggers, and customization controls, including per-device layout, themes, keyboard support, and reduced motion.
3. Make the capabilities available across existing and future projects through the shared library. Verify that individual elements and combinations can be assembled from Blank and added to existing templates without replacing their content.
4. Verify single-page and multipage behavior, live preview, and standalone ZIP export. Where working features require an external service, label the demo behavior and document configuration in the export.

**A library item is done when** users can add it, edit its content and applicable visual and interaction settings, combine it with other elements, and get the same supported behavior in preview and export. Check desktop, tablet, and mobile, keyboard operation, reduced motion, and relevant empty, disabled, loading, and error states.

**A template is done when:** it looks intentional with its sample content; it survives long text, missing images and zero or many items; it works at 360px, 768px and 1280px; keyboard use and reduced motion work; text contrast meets WCAG AA in all three themes (the hex values above are starting points to test and adjust); preview matches export; and every demo feature is labeled.

## Single-page and multipage behavior

| Feature | Single page | Multipage |
| --- | --- | --- |
| Navigation | Smooth scroll, active section highlighted | Links to pages, current page highlighted |
| Hero | One full hero | Full hero on Home, compact title banner elsewhere |
| Content | Short versions of every section | Home shows previews; inner pages show everything |
| Details (projects, products, articles) | Modal or drawer | Own page with breadcrumbs |
| Long lists | Load more | Numbered pagination and filters |
| Transitions | Section reveals | Page fade plus reveals |
| Footer | Once at the end | Shared on every page |
| SEO | One title and description | One per page |

## Page layouts by template

For the available templates, the single-page layout follows the numbered sections between the navigation and footer. The table gives their multipage layouts. The examples in the reference table below illustrate how to assemble other layouts from Blank.

| Template | Single-page anchors | Multipage: what goes where |
| --- | --- | --- |
| 1.1 Portfolio | Work, About, Contact | Home: hero, skills, 3 projects; Projects: all and case pages; About: story, timeline; Contact |
| 1.2 Résumé | Experience, Skills, Contact | Resume: summary to education; Projects; Contact |
| 1.3 Photography | Galleries, Packages, Book | Home: slides, highlights; Galleries: per category; About; Book: packages, form |
| 1.4 Developer | Stack, Projects, Notes, Contact | Home; Projects and details; Notes and articles; Contact |
| 1.5 Link page | Links, Latest | Links; Posts; About and newsletter |
| 2.1 Corporate | Services, About, Contact | Home: hero, logos, previews; Services and details; About: figures, team; Contact |
| 2.2 Agency | Work, Services, Process | Home; Work and cases; Studio: services, process; Contact |
| 2.3 Consultant | Services, Method, Book | Home; Services; Resources; Book: FAQ, form |
| 2.4 Construction | Services, Projects, Quote | Home; Services; Projects with compare; Quote: area map, form |
| 2.5 Law firm | Practice, People, Contact | Home; Practice areas and details; People; Insights; Contact |
| 3.1 Store | Deals, Shop, Cart drawer | Home; Shop; Product; Cart; Checkout demo |
| 3.2 Downloads | Library, Licenses | Home; Library; Item; Cart |
| 3.3 Fashion | Collections, Lookbook | Home; Collections; Product; Lookbook; Cart |
| 3.4 Electronics | Products, Deals, Compare | Home; Shop; Product; Compare; Cart |
| 3.5 Grocery | Aisles, Box, Delivery | Home; Shop; Offers; Cart |
| 4.1 SaaS | Features, Pricing, FAQ | Home; Features; Pricing and FAQ; Contact |
| 4.2 Product | Story, Specs, Buy | Overview; Specifications; Buy and support |
| 4.3 App | Features, Screens, Plans | Home; Features; Support and FAQ |
| 4.4 Developer tool | Install, Features, Docs | Home; Docs with sidebar; Changelog |
| 4.5 Waitlist | Teasers, Roadmap | Join; Roadmap; FAQ |
| 5.1 Restaurant | Menu, Gallery, Reserve | Home; Menu; About; Visit and reserve |
| 5.2 Bakery | Today, Cakes, Visit | Home; Shop; Custom cakes; Visit |
| 5.3 Fine dining | Menu, Chef, Reserve | Home; Tasting menu; The room and private dining; Reservations |
| 5.4 Hotel | Rooms, Experiences, Location, Book | Home; Rooms and amenities; Experiences and gallery; Location |
| 5.5 Food truck | Menu, Find us, Order | Home; Menu; Find us; Order |

### Reference page layouts for categories 6–10

| Reference design | Single-page anchors | Multipage composition example |
| --- | --- | --- |
| 6.1 Healthcare | Departments, Doctors, Visit | Home; Departments; Doctors and profiles; Contact |
| 6.2 Gym | Classes, Trainers, Plans | Home; Classes; Trainers; Plans and trial |
| 6.3 Yoga | Classes, Schedule, Passes | Home; Classes; Teachers; Visit and passes |
| 6.4 Salon | Services, Gallery, Book | Home; Services; Gallery; Book |
| 6.5 Dental | Treatments, Team, Book | Home; Treatments; Team; Book |
| 7.1 School | Programs, Admissions, News | Home; Programs; Admissions; Campus; Contact |
| 7.2 Courses | Courses, Teachers, Plans | Home; Courses; Course; Instructors |
| 7.3 Coaching | Batches, Results, Enquiry | Home; Batches; Results; Faculty; Enquiry |
| 7.4 Preschool | Programs, Day, Visit | Home; Programs; Our day; Admissions |
| 7.5 Library | Search, Resources | Home; Resources; Resource; About |
| 8.1 Conference | Speakers, Schedule, Tickets | Home; Schedule; Speakers; Tickets and venue |
| 8.2 Booking | Services, Book, Policies | Home; Services; Book and policies |
| 8.3 Wedding | Story, Events, RSVP | Home; Story; Events and gallery; RSVP |
| 8.4 Festival | Lineup, Passes, Info | Home; Lineup; Tickets; Info |
| 8.5 Travel | Destinations, Packages | Home; Destinations; Trip; Enquire |
| 9.1 Blog | Latest, Topics | Home; Category; Article; About |
| 9.2 Magazine | Cover, Features, Popular | Home; Sections; Story |
| 9.3 Podcast | Episodes, Hosts | Home; Episodes; Episode; About |
| 9.4 Community | Groups, Events, Join | Home; Groups; Events; Join |
| 9.5 Nonprofit | Impact, Programs, Donate | Home; Programs; Stories; Donate and volunteer |
| 10.1 Platform | Explore, How it works, Plans | Home; Directory; Profile; Plans; Sign in |
| 10.2 Marketplace | Categories, Items, Sell | Home; Browse; Item; Seller; Sell |
| 10.3 Real estate | Listings, Agents | Home; Listings; Property; Agents |
| 10.4 Job board | Jobs, Categories | Home; Jobs; Job; Companies |
| 10.5 Directory | Categories, Places | Home; Explore; Business; Add listing |

## Color themes and ambience

Theme A is the Look line of each template or reference design. Themes B and C are listed as background / text / primary / accent. Surface is the background mixed 6% toward the text color, muted text is the text at about 70%, and borders are the text at 12%. Button text is white or near-black, whichever contrasts better. Test every pair and adjust any that fail. The reference palettes below can be recreated through the shared color controls.

| Template | Theme B | Theme C | Ambience |
| --- | --- | --- | --- |
| 1.1 | #171412 / #F8F1E9 / #FF7A52 / #2DD4CF | #F3F6FF / #161B33 / #4257E0 / #F0679E | BG1 |
| 1.2 | #0F172A / #E5E7EB / #60A5FA / #FBBF24 | #FBFAF7 / #22302B / #2F6B55 / #C2762B | BG3 |
| 1.3 | #F7F5F1 / #171717 / #171717 / #8C6D14 | #14100F / #F3E9E2 / #E8B4A0 / #9FB8AD | BG6 |
| 1.4 | #F6F8FA / #0D1117 / #0F7B55 / #4453C9 | #1A1025 / #F1E9FF / #C084FC / #22D3EE | BG3 |
| 1.5 | #1B1033 / #FFFFFF / #FF8A65 / #FFD54F | #E8FFF7 / #093B30 / #087F5B / #E8590C | BG2 |
| 2.1 | #0B1526 / #E8EEF8 / #5C8CFF / #2DD4BF | #F7F9F8 / #12261F / #0F766E / #D97706 | BG3 |
| 2.2 | #111111 / #F4F1EA / #FF6A2B / #C6F432 | #2B1BD1 / #FFFFFF / #C6F432 / #FF9DCB | BG6 |
| 2.3 | #15201B / #EEF3EE / #6FCF97 / #E8B960 | #F7F7FC / #232042 / #5145A8 / #E07A5F | BG5 |
| 2.4 | #17191D / #F5F5F5 / #FFC02E / #7DA2E0 | #F4F1EA / #26241F / #B45309 / #2F6F62 | BG6 |
| 2.5 | #10141F / #ECE8DE / #C9A86A / #8FA3D4 | #F5F7F6 / #17251F / #214E3F / #9A7440 | BG6 |
| 3.1 | #101218 / #F1F3F8 / #6C82FF / #FF8A5C | #FFF9F5 / #2B1B17 / #C2410C / #0F766E | BG2 |
| 3.2 | #FAF9FF / #17132B / #6D28D9 / #0E7490 | #06130F / #E8FFF6 / #34D399 / #F472B6 | BG4 |
| 3.3 | #151312 / #F3ECE6 / #E0B8A4 / #B9C2A8 | #FFFFFF / #111111 / #7A1F3D / #B08D57 | BG6 |
| 3.4 | #F5F7FA / #101418 / #0066CC / #14833B | #100B1F / #F0ECFF / #A78BFA / #2DD4BF | BG9 |
| 3.5 | #14201A / #EDF7EE / #6FCF7F / #F6B26B | #FFF7ED / #3B2412 / #B4530A / #4D7C0F | BG8 |
| 4.1 | #0C111D / #F2F4F7 / #8B8BFF / #34D399 | #F5FBFF / #0C2233 / #0369A1 / #C026D3 | BG2 |
| 4.2 | #FBFBFD / #1D1D1F / #0066CC / #B45309 | #12070A / #FFEDEF / #FF5C77 / #FFC857 | BG9 |
| 4.3 | #141127 / #F1EEFF / #9B85FF / #FF8FB3 | #EFFCF9 / #0E332E / #0F766E / #F97316 | BG8 |
| 4.4 | #0B1120 / #E2E8F0 / #2DD4BF / #A5B4FC | #FDFBF6 / #292524 / #9A3412 / #1D4ED8 | BG3 |
| 4.5 | #FBF7FF / #1E0B2E / #A21CAF / #0369A1 | #03121A / #E6FBFF / #22D3EE / #A3E635 | BG1 |
| 5.1 | #1F140F / #FBEFE2 / #F07A5A / #A3C47A | #F6F8F1 / #202B17 / #4D6B2F / #C2562D | BG6 |
| 5.2 | #2A1A1D / #FFEDEF / #F5949C / #F6C96B | #F3FBF8 / #213A35 / #2F7D6D / #D9667B | BG8 |
| 5.3 | #F6F1E7 / #1E1A15 / #7A5C1E / #6E2C2C | #0C1412 / #E6EFE9 / #9FBFA8 / #C9A15A | BG6 |
| 5.4 | #0D2227 / #F3EBDD / #7FC4C9 / #E0A876 | #FFF6F1 / #3A231C / #9C4A32 / #2F7F86 | BG10 |
| 5.5 | #1A1A1A / #FFF6D6 / #FFD23F / #2FD18F | #FFF0F4 / #2B0D16 / #C9184A / #0B7A4B | BG8 |

### Reference palettes for categories 6–10

| Reference design | Theme B | Theme C | Ambience |
| --- | --- | --- | --- |
| 6.1 | #0A1A27 / #EAF4FB / #4CC3EA / #4FE0C0 | #F6F9F4 / #1B2E1F / #2F6F4E / #1D6FA5 | BG5 |
| 6.2 | #F5F5F2 / #111111 / #111111 / #D9261C | #0B0A1A / #FFFFFF / #8B5CF6 / #F97316 | BG9 |
| 6.3 | #222320 / #ECE8DF / #A8C095 / #E2A08C | #F1EEF7 / #2F2940 / #6B5B95 / #B5654A | BG5 |
| 6.4 | #1D1318 / #F8E9EE / #E08AAC / #E3C28F | #F3F7F5 / #1C302A / #356859 / #B8860B | BG7 |
| 6.5 | #07192A / #E8F6FF / #54BCF5 / #74E3D4 | #FFF8F5 / #33202A / #C2416B / #0F8B8D | BG5 |
| 7.1 | #0C1326 / #EDF0F8 / #FCA311 / #7FB2FF | #FBF7F2 / #35121A / #7B1E2B / #B7791F | BG3 |
| 7.2 | #121329 / #EEEEFF / #9A85FF / #FFA63D | #F3FCF8 / #0F2F26 / #047857 / #E11D48 | BG2 |
| 7.3 | #0A1024 / #EEF1FF / #FF5A6E / #4CC2FF | #FFFBF0 / #292008 / #92590A / #1D4ED8 | BG3 |
| 7.4 | #201D38 / #FFF8E7 / #FF8787 / #63E6DC | #F1F8FF / #17324F / #1971C2 / #F08C00 | BG8 |
| 7.5 | #161A1D / #ECEFF1 / #8FB8DE / #E39AAB | #F4F8F4 / #1F2A1F / #3F6B45 / #8A5A83 | BG6 |
| 8.1 | #FAF9FF / #15112E / #D6185A / #0A7C99 | #03181A / #E9FFFC / #2DD4BF / #FBBF24 | BG1 |
| 8.2 | #0B1324 / #E8F0FA / #38BDF8 / #FB923C | #FAF7FF / #24153D / #7C3AED / #0D9488 | BG3 |
| 8.3 | #221A1C / #F7EDE9 / #D99AA0 / #B4C4A2 | #F4F7FA / #1F2D3D / #3E5C76 / #B08968 | BG8 |
| 8.4 | #FFF8E8 / #240A45 / #C4126E / #5B21B6 | #00161F / #EFFFFF / #00E0C6 / #FF7A00 | BG9 |
| 8.5 | #07191F / #E6F5F7 / #35C0CC / #FF9E73 | #FFF9EE / #33260F / #A15C07 / #1F7A5C | BG10 |
| 9.1 | #121212 / #EDEDED / #FF6B72 / #7FB3D5 | #FAF6EC / #2B2418 / #7A4E12 / #1F5F4A | BG6 |
| 9.2 | #0F0F0F / #F8F4EC / #FF7A59 / #F2D16B | #EEF0FF / #141640 / #2F35C9 / #D9267A | BG6 |
| 9.3 | #FBF8FF / #221A2E / #C73E3D / #6D28D9 | #06151A / #E5F9FF / #22B8CF / #FFA94D | BG4 |
| 9.4 | #15112A / #EFEBFF / #9775FA / #38D9A9 | #FFF7F2 / #331A10 / #C2410C / #4F46E5 | BG1 |
| 9.5 | #101A14 / #EDF7F0 / #4CC38A / #FFC933 | #F5F9FF / #132540 / #1C5CAB / #E8590C | BG5 |
| 10.1 | #0B0F1C / #EEF1FA / #818CF8 / #22D3EE | #FBFDF9 / #172312 / #3F6212 / #7C3AED | BG2 |
| 10.2 | #171412 / #F6F2EF / #FB8A45 / #2DD4BF | #F6F7FF / #1A1C3A / #4338CA / #DB2777 | BG7 |
| 10.3 | #0D1512 / #EAF2ED / #4ADE80 / #EAB308 | #F7F6F3 / #1F2530 / #1E3A8A / #B45309 | BG10 |
| 10.4 | #0B1220 / #E5EAF3 / #60A5FA / #4ADE80 | #FCFAFF / #231942 / #6D28D9 / #0F766E | BG3 |
| 10.5 | #191716 / #F7F1EA / #FF7A45 / #5BA8EC | #F2FAF9 / #0F302E / #0F766E / #C2255C | BG5 |
