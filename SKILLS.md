# SKILLS.md - Agent Skills & Web Design Engineering Standards

## 1. Active Skill Sources & Precedence
Agents working on `Krypton-Redact` must apply the patterns from the referenced skill repositories below, subject to the strict override rules in Section 2:

1. **Web Design Engineer (`ConardLi/garden-skills` -> `skills/web-design-engineer/SKILL.md`):**
   - Treat the interface as an editorial, precision document workstation rather than a generic SaaS landing page.
   - Commit to a cohesive, high-contrast palette, intentional typography pairing, strict spatial rhythm, and tactile interactive states.
2. **Anthropic Skills (`anthropics/skills` - `frontend-design` & `pdf`):**
   - **Frontend Design:** Avoid generic AI aesthetics. Build purposeful layouts tailored to document inspection (generous viewport allocation for the side-by-side PDF canvas, clear visual hierarchy between original and redacted states).
   - **PDF Handling:** Use `pdf-lib` for lossless structural PDF manipulation and `pdfjs-dist` (with a locally bundled worker from `public/` or `node_modules`—never a third-party CDN) for crisp, offline-capable canvas rendering.
3. **shadcn/ui (`shadcn-ui/ui`):**
   - Use `shadcn/ui` strictly for accessible Radix UI primitives (Dialog, Tooltip, Checkbox, ScrollArea, Tabs).
   - **Mandatory Customization:** Never ship default `shadcn/ui` styling. Override all CSS variables (`--radius`, `--border`, `--background`, `--foreground`, `--primary`) in `globals.css` so components look bespoke to Krypton-Redact.
4. **Anthropic / Claude Skills Library (`aviz85/claude-skills-library`):**
   - Follow structured task decomposition: lock TypeScript contracts first, build deterministic unit tests for PDF endpoints, verify rendered layouts in a real browser, and commit/push only after checks pass.
5. **Conditional / Excluded Libraries:**
   - `pmndrs/react-three-fiber`: **Do not install**; keep client bundle minimal for fast local load speed.
   - `dashersw/liquid-glass-js`: **Excluded** because refractive glassmorphism directly violates Section 2 visual constraints.

## 2. Anti-Vibecode Visual & Copy Constraints (20 Hard Rules)
Antigravity must strictly avoid every anti-pattern listed below:

1. **NO purple-to-blue gradients** anywhere in backgrounds, buttons, or borders.
2. **NO gradient hero text.** Use solid high-contrast ink.
3. **NO emojis in headings** or navigation labels.
4. **NO `Inter` font everywhere.** Use a purposeful pairing: `Plus Jakarta Sans` (or `IBM Plex Sans`) for UI text paired with `JetBrains Mono` for page numbers, coordinates, and redaction tags.
5. **NO colored-border cards.** Use crisp `1px` neutral borders (`#D6D3CD` on light surfaces) and subtle surface tonal shifts.
6. **NO glassmorphism cards** (`backdrop-blur`, semi-transparent frosted panels). Use solid, opaque archival surfaces (`#F8F7F4` background, `#FFFFFF` document stage, `#121316` primary ink, `#B91C1C` or `#0F766E` functional accents).
7. **NO low-contrast dark mode.** Default to a high-contrast light/paper document workspace so PDF pages render with true visual fidelity.
8. **NO "3 icon boxes in a row"** marketing grids.
9. **NO pill badge above the hero headline.** Lead directly with the headline, concise functional subtitle, and the single primary upload CTA.
10. **NO Lucide icons everywhere.** Use custom, minimal `1.5px`-stroke inline SVGs only where functionally required (upload, zoom in/out, page prev/next, download, check).
11. **NO untouched shadcn UI.** Restyle radii (sharp `4px` or `6px` architectural corners), borders, and button states completely.
12. **NO fade-in-on-scroll** (`IntersectionObserver` opacity reveals) that delay content visibility.
13. **NO cursor-following beams**, spotlight hovers, or ambient glow blobs.
14. **NO buttons that fade on hover** (`hover:opacity-80`). Use solid background color shifts, border darkening, or `1px` active press translation.
15. **NO inconsistent spacing.** Strictly use the `4 / 8 / 16 / 24 / 32 / 48 / 64px` spacing scale.
16. **NO em dashes** in UI headings, labels, or microcopy. Use commas, colons, or periods.
17. **NO generic buzzword copy** ("revolutionize", "seamless", "AI-powered magic", "unleash", "next-gen"). Use direct, concrete language ("Upload a PDF to inspect and mask sensitive fields before sharing").
18. **NO serif italic accents** mixed into sans-serif headlines.
19. **NO `Space Grotesk` + `Instrument Serif` font pairing.**
20. **NO grain/noise texture overlays over gradients.**

## 3. Side-by-Side PDF Review UX Specification
When building `components/PdfCompareViewer.tsx`:
- **Workspace Layout:** Allocate at least `75vh` to the dual-pane PDF stage on desktop (`grid-cols-2` with a `1px` divider). On mobile (`<768px`), provide a clean segmented toggle (`Original PDF` | `Redacted PDF`) so pages remain legible.
- **Synchronized Controls:** Scrolling or changing pages (`Page X of Y`) and zoom (`75%`, `100%`, `125%`, `Fit Width`) in the toolbar updates both the Original and Redacted PDF panes simultaneously.
- **Human Review & Download Flow:**
  - Display a sticky bottom or top review bar showing the active file name, redaction status, a required checkbox (`I have reviewed the redacted PDF against the original`), and the primary **Download Redacted PDF** button.
  - Provide an **Upload Another PDF** reset action without requiring a full page reload.