# Universal Frontend Rules v1.0

Scope: websites, web applications, dashboards and web-based desktop apps. React/TypeScript/Tailwind examples are recommendations, not a mandate to migrate. MUST = required where applicable; SHOULD = default with justified exceptions. Numeric design defaults are starting points, not universal brand requirements.

## 1. Product and UX
- MUST understand the user, primary workflow, business constraints and screen purpose before designing. Prioritize the most common task and make the next action obvious.
- MUST preserve existing functionality, permissions, data integrity and navigation semantics. Avoid redundant steps and duplicate controls.
- SHOULD use progressive disclosure, clear terminology, predictable navigation and contextual feedback. Preserve filters, scroll position and drafts when appropriate.
- Use confirmation for consequential irreversible actions; offer undo where feasible. Never rely on a toast alone for essential errors.
- Design around real content, long labels, Vietnamese diacritics, large values and realistic datasets, not idealized mock content.

## 2. Anti AI-slop and brand identity
- MUST follow the project's visual identity and existing approved references. If absent, establish a coherent direction for the product rather than applying a default SaaS aesthetic.
- Avoid gratuitous gradients, glow, glass, oversized rounded cards, excessive pills, decorative icons, nested cards, generic hero copy and meaningless animations. These are not forbidden when justified by the brand or interaction.
- Do not force every page into a bento grid or KPI dashboard. Use tables, lists, editorial layouts or canvases according to the actual workflow.
- Establish visual hierarchy through typography, spacing, alignment and contrast rather than decoration. Use one clear primary action per context where practical.
- Use authentic, licensed, relevant imagery when needed; avoid unrelated stock photos, fake testimonials, invented metrics and placeholder copy in production.
- Icons must be consistent in family, optical weight and size; do not use emoji as a substitute for standard control icons unless appropriate to the product.
- Review screens at actual usage density. A polished operational dashboard may be compact; do not inflate whitespace merely to appear premium.

## 3. Design system
- MUST discover and reuse existing semantic tokens and component variants before adding new styles. Define tokens centrally for background, surface, foreground, muted, border, accent, focus, destructive, success and warning.
- Avoid arbitrary color, spacing, radius and z-index values in feature code; exceptions must be intentional. Support existing themes through semantic tokens rather than duplicated pages.
- Suggested spacing scale: 4, 8, 12, 16, 24, 32, 48, 64px. Suggested typography scale: 12, 14, 16, 20, 24, 32px. Adapt to brand and density.
- Prefer one primary type family with suitable language coverage, plus a monospace family when needed. Set readable line heights and intentional font weights. Verify Vietnamese glyphs.
- Use consistent radius and elevation roles for controls, panels and overlays. Avoid excessive shadow. Ensure focus and status colors remain distinguishable across themes.
- Use a documented layer order for sticky navigation, dropdowns, dialogs and notifications.

## 4. Layout and responsiveness
- MUST use content-driven breakpoints and flexible layouts. Avoid accidental page-wide horizontal scrolling, overlapping controls and clipped text. Intentional scroll regions such as wide data tables are acceptable.
- Keep navigation, page titles, action groups and content aligned. Do not duplicate page titles in multiple headers without purpose.
- Test representative widths such as 360, 390, 768, 1024, 1440 and 1920px where applicable. For desktop-only apps, test supported minimum window size, resizing, DPI scaling and native titlebar behavior.
- Mobile layouts must adapt interaction and information hierarchy, not simply shrink desktop. Prefer touch targets around 44px; meet applicable accessibility minimums.
- Account for long text, localization, keyboard, safe areas, zoom and sticky elements. Avoid fixed heights for variable content.

## 5. Components and forms
- Reuse accessible primitives before building custom widgets. Use composition and typed variants; avoid duplicated components with minor styling differences.
- Provide applicable default, hover, focus-visible, active, selected, disabled, loading and error states.
- Use semantic buttons for actions and links for navigation. Icon-only controls need accessible names; tooltips are supplemental.
- Forms need persistent labels, appropriate input types, clear required indicators, inline validation, error association, submission feedback and prevention of accidental duplicate submissions.
- Dialogs must manage focus, restore focus on close, support appropriate Escape behavior and prevent background interaction when modal. Do not trap users in non-modal content.
- Tables need meaningful headers, appropriate sorting/filtering/pagination, and empty/error/loading states. Keep row actions discoverable and keyboard accessible.
- Use destructive styling for destructive actions, not ordinary navigation. Disabled controls should communicate why when unclear.

## 6. Motion and interaction
- Motion SHOULD communicate state, hierarchy, continuity or feedback. Prefer transform and opacity when suitable; avoid blanket transition: all.
- Suggested durations: press 80–150ms, hover 120–200ms, dropdown 150–250ms, dialog 180–300ms, page transition 200–350ms.
- Respect prefers-reduced-motion and provide equivalent functionality without animation. Avoid looping decoration, layout jitter and animations that delay interaction.
- Use consistent easing and interruption behavior. Check focus, reduced motion and repeated fast interaction.

## 7. Architecture and code quality
- MUST respect existing framework, package manager, routing and file conventions. Do not restructure the entire project for a small feature.
- Prefer feature-oriented modules, shared UI primitives, reusable layouts, typed API clients and explicit boundaries between UI and business logic.
- Use TypeScript types for props, API payloads and domain data. Avoid unjustified any, unsafe casts, ignored errors and duplicate domain types. Validate untrusted data at appropriate boundaries.
- Keep components cohesive; extract repeated meaningful behavior, not every small JSX fragment. Avoid speculative abstractions and premature optimization.
- Maintain stable keys, deterministic rendering and proper cleanup of subscriptions, timers and listeners. Follow hook rules.
- Keep naming descriptive, code readable and comments focused on why. Remove dead code only within scope.

## 8. State and API integration
- Choose the smallest appropriate state scope. Local UI state stays local; derived state is computed rather than duplicated.
- React examples: useState/useReducer for local state, existing Zustand/Context for shared client state, existing query client (e.g. TanStack Query) for server state, URL params for shareable filters, existing form tooling for forms. Do not install all of these automatically.
- Preserve API contracts, response shapes, error semantics and auth flows. Centralize request handling where existing architecture supports it.
- Handle race conditions, stale responses, cancellation where applicable, retries for safe operations and cache invalidation after mutations. Never blindly retry non-idempotent writes.
- Optimistic updates require rollback and conflict handling. Avoid duplicate sources of truth and unnecessary effects.

## 9. UX states
- MUST evaluate loading, empty, no search results, error, success, partial data, offline, permission denied, expired session and unsaved changes where applicable.
- Distinguish no data from failed retrieval and unknown data from zero. Keep useful existing data visible during refresh if safe.
- Provide actionable error messages and retry/recovery paths. Do not expose internal stack traces or show false success.
- Skeletons should approximate actual layout; avoid indefinite loading without recovery. Prevent unexpected layout shifts.

## 10. Accessibility
- Aim for WCAG 2.2 AA for web content. Use native semantic controls first, meaningful headings, landmarks and accessible names.
- MUST support keyboard navigation and visible, unobscured focus. Test logical tab order, dialogs, menus and custom controls.
- Normal text contrast should be at least 4.5:1, large text 3:1, applicable UI boundaries and meaningful graphics 3:1. Do not communicate state solely through color.
- Provide appropriate alt text, accessible validation and status announcements. Decorative images should be ignored by assistive technology.
- Support text resizing, zoom, reduced motion and target sizing. Automated checks are useful but not proof of full compliance; include manual checks where possible.

## 11. Performance
- Measure before introducing complex optimizations. For web experiences, target good field Core Web Vitals at the 75th percentile: LCP <= 2.5s, INP <= 200ms, CLS <= 0.1. Lab tests are proxies, not field certification.
- Optimize images and fonts; reserve media space; lazy-load noncritical content, routes or large modules where beneficial. Do not lazy-load the critical hero image by default.
- Avoid unnecessary requests, oversized bundles, costly renders and unbounded lists. Use virtualization, debouncing and memoization only where justified.
- Prevent leaks and excessive listeners, particularly in long-running desktop apps. Check responsiveness on lower-powered hardware.

## 12. Security and privacy
- Never put API secrets, private keys or sensitive server credentials into frontend bundles. Do not log tokens, personal data or secrets.
- Use the existing approved authentication architecture. Do not move tokens into less secure storage merely for convenience. Preserve CSRF protections where cookie-based auth is used.
- Frontend route guards and hidden buttons are UX only; authorization and validation must be enforced by the backend.
- Avoid unsafe HTML injection; sanitize untrusted HTML when necessary using approved tooling. Validate untrusted URLs and avoid exposing internal error details.
- For desktop/webview applications, restrict native bridge permissions and remote content access according to the existing security model. Never widen permissions to work around a UI problem.
- Review new dependencies and avoid unapproved telemetry or external data transmission.

## 13. Testing and regression
- Use existing scripts and test frameworks; inspect package manifests before choosing commands. Run relevant typecheck, lint, unit/integration tests and production build.
- Verify primary user journeys, negative cases, validation, loading/error recovery, theme, responsive layout and keyboard interaction.
- Add or update tests for changed behavior and regressions, proportional to risk. Prefer behavioral assertions over brittle implementation details.
- For UI changes, capture before/after screenshots when browser access exists; inspect actual rendering rather than relying solely on code or snapshots.
- Report exact commands, exit status, pre-existing failures and skipped checks. Never fabricate results or disable tests to make the task pass.

## 14. Agent workflow and scope control
- Inspect first, plan proportionally, implement incrementally, verify and report. Do not overwrite user edits or silently revert unrelated work.
- Preserve working routes, API integrations, permissions and theme behavior. Do not replace functionality with placeholders or decorative controls.
- Do not change backend contracts, add heavy dependencies, migrate frameworks or redesign unrelated pages without approval.
- Use existing tooling and conventions. If a rule conflicts with an explicit project requirement, document the conflict and choose a safe resolution; seek approval for risky changes.
- Never mark a task complete when a required acceptance criterion is unverified; report partial completion honestly.
