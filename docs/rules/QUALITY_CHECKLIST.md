# Frontend Definition of Done

Mark each item PASS, FAIL, NOT RUN or N/A with evidence/reason. Do not treat unchecked items as passed.

## Product and visual quality
- [ ] Acceptance criteria met; existing workflows, permissions and data preserved.
- [ ] Brand, tokens, typography, spacing and component patterns consistent.
- [ ] No unjustified decorative patterns, duplicate controls or placeholder production content.
- [ ] Relevant themes, responsive widths and long/empty/large content verified.
- [ ] Actual screenshots inspected where tooling is available.

## Interaction and accessibility
- [ ] Applicable loading, empty, error, success, offline and permission states handled.
- [ ] Forms validate, provide feedback and prevent accidental duplicate submissions.
- [ ] Keyboard, focus, accessible names, contrast and reduced motion checked.
- [ ] No unintended overflow, layout shifts or inaccessible interactions.

## Engineering
- [ ] Existing components and architecture reused; no unnecessary dependencies.
- [ ] API contract, auth and cache behavior preserved; no fake integrations or secrets.
- [ ] No new unhandled console errors, leaked listeners or debug logs.
- [ ] Relevant tests added/updated; typecheck, lint, tests and build run when available.
- [ ] Scope respected; no user changes overwritten.

## Delivery report
1. Summary and scope.
2. Changed files and important design decisions.
3. Commands run and actual results.
4. Visual evidence (or why unavailable).
5. Known issues, assumptions, skipped checks and follow-up recommendations.
