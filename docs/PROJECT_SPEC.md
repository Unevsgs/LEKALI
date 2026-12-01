# LEKALI — Nepal's Marketplace (Project Spec)

Nepal's multi-vendor marketplace (Daraz + eBay hybrid) with escrow-protected payments ("Lekali Protect").

## Tech stack
- React 18 + Vite + TypeScript (strict) + Tailwind CSS + shadcn/ui + Framer Motion + React Router
- Planned: TanStack Query, Zustand, React Hook Form + Zod, i18next
- Supabase: Postgres, Auth, Storage, Realtime, Edge Functions (Deno)
- All secrets ONLY in Supabase Edge Function secrets. Never in frontend.
- Currency: NPR, formatted "Rs. 1,250". Bilingual English + Nepali. Metric units.

## Design language — "Cinematic Dark"
- Background `#0A0A0B` with subtle noise and soft radial glows
- Glass surfaces: `bg-white/5`, `backdrop-blur-xl`, `border-white/10`, `rounded-2xl`
- Primary accent `#C6FF3D` (electric lime); secondary gradient violet-500 → pink-500
- Fonts: Inter Tight (UI), Unbounded (display headings, tight tracking)
- Full-bleed hero carousel, horizontal scroll rails, bento grids
- Motion: hover zoom on media, page fade/slide, shimmer skeletons, magnetic buttons
- Mobile-first, bottom tab bar (Home, Categories, Sell, Cart, Account)
- Light mode toggle (`.light` class on `<html>`), EN/NE language toggle
- WCAG AA contrast, keyboard nav, aria labels

## Adaptive product engine
`template_type`: physical | perishable | origin | digital | classified | service | vehicle | property
- `category_attributes` stores JSON schema of fields per category
- Seller form generated from schema (Zod built from it)
- ProductCard / ProductPage render per template_type:
  - physical: specs + variants + stock
  - perishable: expiry + weight + delivery zone, same-day badge
  - origin: estate / flush / grade / altitude / tasting notes, gram pricing
  - digital: instant delivery, no shipping
  - classified: condition, negotiable, Make Offer, chat-first, map
  - service: booking slots, hourly price
  - vehicle / property: lead contact instead of cart

## Categories
All Products, Ilam Tea & Local Specialties, Grocery, Kirana, Dairy & Fresh, Electronics, Computers, Software & Digital, Fashion & Clothing, Cosmetics & Beauty, Second Hand, Buy & Sell, Yo Sabai Different, Home & Kitchen, Furniture, Vehicles, Real Estate, Books, Sports, Baby & Kids, Pets, Health & Pharmacy, Agriculture, Services, Gifts & Festivals, Tickets & Events

## Roles
buyer, seller, rider, moderator, finance, admin, super_admin (RBAC via `admin_roles` + RLS)

## Escrow (Lekali Protect)
PENDING_PAYMENT → PAID_HELD → SHIPPED → DELIVERED → RELEASE_PENDING → RELEASED | DISPUTED → REFUNDED / PARTIAL / RELEASED | CANCELLED
- Auto-release N days after delivery (per category)
- Double-entry `ledger_entries` (debit/credit, account, amount, reference); balances computed from ledger
- All state transitions in Postgres functions or Edge Functions, never client-side

## Payments
Khalti ePayment (KPG-2), eSewa ePay v2 (HMAC-SHA256), Fonepay QR, ConnectIPS, COD (OTP at delivery), Lekali Wallet
- Server-side verification before PAID_HELD; idempotency keys; log all callbacks

## Phone verification
+977, 98/97 prefix, 10 digits. Send-SMS Hook → Edge Function → Sparrow/Aakash SMS. Max 3 OTP / 10 min, 6 digits, 5-min expiry.

## Addresses
Province → District → Municipality → Ward → Street/landmark (7 provinces, 77 districts)

## Core tables
profiles, seller_profiles, kyc_documents, addresses, categories, category_attributes, products, product_variants, product_media, inventory, carts, cart_items, orders, order_items, payments, escrow_holds, ledger_entries, wallets, payouts, refunds, disputes, dispute_evidence, shipments, reviews, questions, conversations, messages, offers, coupons, campaigns, notifications, reports, audit_logs, otp_attempts, admin_roles

## Code quality
- Feature folders: `/src/features/{home,auth,catalog,cart,checkout,orders,seller,admin,chat,escrow}`
- Shared layout in `/src/components/layout`, primitives in `/src/components/ui`
- No file over ~300 lines; RLS on every table; loading/empty/error states everywhere
- Seed data in `/supabase/seed.sql`; placeholder UI data only in `/src/features/*/data`

## Build log
### Step 1 — DONE
- Theme tokens (dark + light), Inter Tight + Unbounded fonts, noise + glow background
- Layout shell: sticky glass header with search, mega-menu of all categories, theme + EN/NE toggle, mobile bottom tab bar, footer
- Home page: hero carousel, category bento grid, flash deal countdown, Trending rail, Ilam Tea Picks rail, adaptive product cards (physical / perishable / origin / digital / classified / service / vehicle), Lekali Protect explainer, sell CTA
- Catalog data now lives in the `products` table (see Step 3); `categories.ts` is static; working category, all-categories and search pages (Romanized synonyms like "chiya")
- EN/NE strings + theme in `src/lib/preferences.tsx` (lightweight context, to be replaced by i18next)
- Sell / Cart / Account show "coming soon" previews until Steps 2–6

### Step 2 — DONE (Database + auth)
**Migrations:** `create_nepal_locations`, `create_accounts_roles_addresses`, `harden_table_privileges`, `set_default_address_definer`.
- `provinces` (7), `districts` (77), `municipalities` (seeded for Kathmandu, Lalitpur, Bhaktapur, Kaski, Ilam, Chitwan, Rupandehi, Morang, Jhapa — others use typed `municipality_name`). Public read only.
- `profiles` (auto-created by `handle_new_user` trigger; client may UPDATE only full_name, phone, avatar_url, preferred_lang; phone change resets `phone_verified`).
- `admin_roles` (buyer granted on signup; `grant_role` / `revoke_role` super_admin-only, audited). Helpers `has_role(text)`, `is_staff()`.
- `seller_profiles` (client writes content columns only; `kyc_status`, `verified` are staff-only).
- `kyc_documents` (path must start with `<uid>/`; owner can delete only while pending).
- `addresses` (owner CRUD on content columns; trigger validates province → district → municipality chain + ward range, max 10, first address auto-default; `set_default_address(uuid)` RPC).
- `otp_attempts` (server-only, used for SMS rate limiting), `audit_logs` (staff read, server insert).
- All table privileges explicitly revoked from anon/authenticated and re-granted per-column (platform defaults had granted ALL).

**Edge function `send-sms-hook`** (Supabase Auth Send SMS Hook, verify_jwt=false): Standard Webhooks signature check, +977 98/97 validation, 3 sends / 10 min per number, pluggable provider (`SMS_PROVIDER` = sparrow | aakash).
Secrets required: `SEND_SMS_HOOK_SECRET`, `SPARROW_SMS_TOKEN`, `SPARROW_SMS_FROM` (or `AAKASH_SMS_TOKEN`).
Manual setup: enable Phone provider + Send SMS Hook (pointing to `send-sms-hook`) in Supabase Auth settings; enable Google provider with OAuth client ID/secret.

**Frontend**
- `src/lib/supabase.ts` client; `src/features/auth/` — AuthProvider (session, profile, roles), `RequireAuth` (optional `roles`), `RedirectIfAuthed`, AuthPage (/login, /signup) with Phone OTP (6-box input, 60 s resend timer, rate-limit cooldown messaging), Email/password, Google button; friendly error mapping in `auth-errors.ts`.
- `src/features/account/` — /account (profile + language), /account/addresses (address book in a side drawer with Province → District → Municipality → Ward picker).
- `/admin` is a staff-only console (see audit pass below).
- Header shows signed-in user; mobile Account tab routes through login.

### Navigation audit + core commerce pass — DONE
See `docs/NAV_AUDIT.md` for the full route table.
**Migrations:** `commerce_core_orders_enquiries_kyc`, `admin_order_and_listing_moderation`.
- `products` (p1–p17 seeded, server price + stock source of truth; public read of active rows, staff read all).
- `orders` / `order_items` (snapshot) via `place_order(address, method, items)` RPC: COD only, qty 1–20, server prices, stock decrement, free delivery ≥ Rs. 2,000 else Rs. 100. `cancel_order` while `placed`.
- `inquiries` (offer / contact / booking) for classified, vehicle, property and service listings.
- KYC: private `kyc-documents` bucket (5 MB, jpg/png/webp/pdf, `<uid>/` folder), `submit_seller_kyc()`, `review_seller(user, decision, note)` (moderator+; grants seller role, audited).
- Admin: `admin_set_order_status(order, status)` (placed → confirmed → packed → shipped → delivered, cancel before shipping restores stock, COD delivered → escrow released), `admin_set_product_active(product, active)`. Both staff-checked and audited.

**Frontend**
- Toaster mounted; cart (`lekali.cart.v1`) + wishlist (`lekali.wishlist.v1`) providers; header + mobile tab cart badge.
- Pages: `/p/:id` product, `/cart`, `/checkout` (auth), `/account/orders|wishlist|enquiries`, `/sell` landing, `/seller` Seller Center (store setup, KYC upload, submit, status), `/admin` console (overview, seller KYC review with signed document links, orders with status actions + pagination, listings moderation), `/protect`, `/help`, `/about` (owner: Devendra Rimal, Ilam Organic).
- All non-home pages lazy-loaded; per-route error boundary + Suspense; 404 catch-all; guard toasts on redirect; hash links scroll to anchors.
- ComingSoon placeholder removed.

**Known gaps (next steps)**
- Disputes queue (escrow step), online payment gateways, Google Maps address pin, public store pages (`/store/:slug`), reviews.

### Step 3 — Catalog + adaptive product engine — DONE
- Migration `seller_listings_live_catalog`: `products` gains `seller_id`, `original_price`, `location`, `description`, `attributes` (jsonb, template details), `rating`, `reviews`, `seller_verified`, `deal_sold_percent`, `featured_rank`, `blocked`; id default `l_xxxxxxxxxx`. `order_items.seller_id` snapshot. Seed p1–p17 backfilled.
- RLS: public reads `active AND NOT blocked`; sellers read own listings and order_items/orders containing their items (`is_order_seller` SECURITY DEFINER helper). No direct product write grants.
- RPCs: `seller_save_listing` (verified + approved store only; validates template, price, stock, text, attributes size; seller name/badge from store), `seller_set_listing_active` (own only), `seller_set_order_status` (placed→confirmed→packed→shipped, single-seller orders only, audited). `admin_set_product_active` now sets `blocked` so sellers cannot undo moderation. `place_order` ignores blocked items, blocks self-purchase, records seller_id.
- Storage: public `listing-images` bucket (5 MB, jpeg/png/webp), writes limited to `<uid>/` folder.
- Frontend: `CatalogProvider` (loads live catalog, trending by `featured_rank`, flash deals by `deal_sold_percent`), `product-row.ts` (row → `Product` mapper), `CatalogStates` (skeletons + retry). Home, flash deals, category, search, header suggestions, product page, cart, checkout, wishlist and enquiries read the live catalog. Bundled placeholder catalog deleted.
- Seller Center (verified): tabs Listings / Orders / Verification. Adaptive `ListingForm` driven by `listing-fields.ts` (per-template field specs for all 8 templates), photo upload, edit, pause/resume; `SellerOrders` with delivery address and next-step actions.
- Buyer My Orders now filters by `buyer_id` (sellers can also read orders containing their items).

### Next: Step 4 — Escrow + disputes (dispute filing, admin disputes queue, payout ledger)
