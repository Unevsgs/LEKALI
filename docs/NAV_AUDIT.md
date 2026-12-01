# Lekali Navigation Audit

Scope: every link and action in the header, mega-menu, mobile tab bar, footer, account menu and admin menu, plus the key buttons on product cards and product pages.

## Routes and nav items

| Label | Route | Page exists (before) | Works now | Issue found | Fix |
|---|---|---|---|---|---|
| Logo | `/` | Yes | Yes | None | None |
| Mega-menu categories | `/c/:slug` | Yes | Yes | None. Already closed on Escape, outside click and route change | None |
| All categories | `/categories` | Yes | Yes | None | None |
| Search bar | `/search?q=` | Yes | Yes | None | None |
| Header cart icon | `/cart` | Coming soon | Yes | Placeholder page, no item count | Real cart page and count badge |
| Header "Start selling" | `/sell` | Coming soon | Yes | Placeholder page | Sell landing page with steps and fees |
| Header Sign in / account | `/login`, `/account` | Yes | Yes | None | None |
| Mobile tab: Home / Categories | `/`, `/categories` | Yes | Yes | None | None |
| Mobile tab: Sell | `/sell` | Coming soon | Yes | Placeholder page | As above |
| Mobile tab: Cart | `/cart` | Coming soon | Yes | Placeholder page, no badge | Cart page and badge |
| Mobile tab: Account | `/account` | Yes | Yes | None | None |
| Product card image/title | `/p/:id` | No | Yes | Not clickable, no detail page | Product page with breadcrumb, gallery, quantity, related items |
| Card "Add to cart" | action | No handler | Yes | Button did nothing | Adds to cart with a toast |
| Card wishlist heart | action | Local only | Yes | Not saved anywhere | Saved list with a toast, shown at `/account/wishlist` |
| Card "Make offer" / "Contact" / "Book" | `/p/:id?action=enquire` | No handler | Yes | Button did nothing | Opens the enquiry dialog, saved to the database |
| Product "Buy now" | `/checkout` | No | Yes | Missing | Adds the item and goes to checkout |
| Flash deal tiles | `/p/:id` | No link | Yes | Not clickable | Linked |
| Cart "Checkout" | `/checkout` | No | Yes (sign-in required) | Missing | Address picker, COD, server-priced order |
| Account: Orders | `/account/orders` | No | Yes | Marked "Soon" | Orders list with cancel |
| Account: Wishlist | `/account/wishlist` | No | Yes | Marked "Soon" | Wishlist page |
| Account: Enquiries | `/account/enquiries` | No | Yes | Missing | Offers and messages list |
| Account: Addresses | `/account/addresses` | Yes | Yes | None | None |
| Account: Seller Center | `/seller` | No | Yes (sign-in required) | Missing | Store setup, KYC upload, submit, status |
| Account: Admin console | `/admin` | Coming soon | Yes (staff only) | Placeholder; link shown to everyone | Hidden from non-staff; real console |
| Account: Sign out | action | Yes | Yes | No feedback | Toast and redirect home |
| Admin: Overview | `/admin` | No | Yes | Missing | Order value, open orders, KYC queue, live listings |
| Admin: Seller KYC | `/admin/sellers` | No | Yes (moderator+) | Missing | Review queue, private document view, approve or reject with a note |
| Admin: Orders | `/admin/orders` | No | Yes (staff) | Missing | Filters, pagination, status actions, cancel |
| Admin: Listings | `/admin/listings` | No | Yes (moderator+) | Missing | Search, hide or restore |
| Footer: Shop categories | `/c/:slug` | Yes | Yes | None | None |
| Footer: Seller Center / KYC | `/seller` | Pointed to `/sell` | Yes | Wrong target | Re-pointed |
| Footer: Fees & commission | `/sell#fees` | Pointed to `/sell` | Yes | No anchor | Anchor with scroll |
| Footer: Lekali Protect | `/protect` | Pointed to `/account` | Yes | Wrong target, no page | Protect page |
| Footer: Track an order | `/account/orders` | Pointed to `/account` | Yes | Wrong target | Re-pointed |
| Footer: Returns / Contact | `/help#returns`, `/help#contact` | Pointed to `/account` | Yes | No page | Help Center page |
| Footer: About | `/about` | No | Yes | Missing; owner not credited | About page and footer credit for Devendra Rimal, Ilam Organic |
| Unknown URL | `*` | Yes | Yes | None | None |

## Cross-cutting fixes
- Toast notifications were not mounted, so no feedback appeared anywhere. They are mounted now.
- Each route has its own error boundary, so one broken page no longer blanks the whole site. Pages are lazy-loaded with a loading spinner.
- Protected pages redirect with a toast: not signed in goes to `/login` and returns afterwards; wrong role goes to `/account`.
- Active states: `NavLink` with `end` on index routes, so nested routes like `/account/orders` highlight correctly.
- Decorative overlays on cards use `pointer-events-none`, so they no longer block clicks.
- Mobile navigation is the bottom tab bar (there is no slide-out drawer). The mega-menu closes on Escape, outside click and navigation.
- Hash links (`#fees`, `#returns`, `#contact`) scroll to their section after navigation.

## Step 3 additions
- Seller Center tabs (Listings, Orders, Verification) via `/seller?tab=...`; New listing / Edit open a dialog; Eye icon links to the live product page.
- Admin listing Hide/Restore now affects the storefront immediately.

## Not yet built (needs a decision or credentials)
- Online payments (eSewa, Khalti, Fonepay, ConnectIPS) need merchant accounts and keys. They are shown disabled at checkout.
- Google Maps pin on addresses needs a Maps API key.
- Disputes queue comes with the escrow step.
