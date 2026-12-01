# Project memory

## Product intent & audience

- Multi-vendor e-commerce marketplace targeting the Nepal market.
- Vendors/sellers list and manage products; buyers purchase with escrow-protected payments for trust.
- "Adaptive product engine" implies flexible product schemas across categories (physical goods, variants, digital, services, etc.).
- "Comprehensive enterprise tools" suggests vendor dashboards, analytics, order management, and admin capabilities.
- Audience: Nepali consumers and merchants; likely needs localization awareness (NPR currency, local payment methods, possible Nepali language).

## Brand personality & voice

- "Lekali" — Nepali-origin brand name; identity should feel local but modern and trustworthy.
- Trust and security are core (escrow emphasis); voice should be professional, reliable, and clear.
- Enterprise-grade marketplace — confident, polished, not gimmicky.

## Visual design & UX direction

- Stack: Vite + React, Tailwind CSS, shadcn/ui, Lucide React icons (per global prompt; no extra UI/icon packages).
- Pages built so far: home/marketplace page, sign-in screens, account area.
- Design intent: production-worthy, beautiful, not cookie-cutter (per global prompt).
- Components from shadcn/ui as the base system; customize rather than use defaults verbatim.
- Responsive and accessible expected; Nepali e-commerce is mobile-heavy.
- Lucide icons used for logos and UI iconography throughout.

## Decisions, constraints & rationale

- Escrow-protected payments chosen to build buyer/seller trust in a market where that may be limited.
- Adaptive product engine chosen to handle diverse marketplace categories without hardcoded schemas.
- Multi-vendor architecture: separate vendor and buyer flows; vendor enterprise tools included.
- A database layer exists (referenced in prior turn); app builds without errors.
- Global prompt forbids installing additional UI theme or icon packages unless explicitly requested.

## Open questions & assumptions

- Which Nepali payment gateways integrate with escrow (e.g., eSewa, Khalti, IME Pay)?
- Is Nepali-language (Devanagari) UI required, or English-primary with Nepali support?
- What does the vendor onboarding and verification flow look like?
- How is escrow release triggered (confirmation, timeout, dispute resolution)?
- What product categories are prioritized for launch?
- Admin/superadmin tools scope and vendor commission model not yet defined.