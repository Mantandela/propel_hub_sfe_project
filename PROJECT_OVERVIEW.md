# Propel Hub — Project Overview

A guide for the team: what the app does, how it's built, and how the pieces
fit together. Written so anyone on the team can read this once and be ready
to explain or demo any part of the project.

## 1. Elevator pitch

Propel Hub is a direct-to-landlord apartment finder for Nairobi. Tenants
browse verified listings, save favorites, message landlords directly (no
broker in the middle), and request property tours. Landlords list units,
manage availability, and handle tenant inquiries and tour requests from one
dashboard.

Two user types share one app, split into two different dashboards after login:
- **Tenant** — finds and rents apartments
- **Landlord** — lists and manages apartments

## 2. Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + Vite, Tailwind CSS (v4) |
| Backend / DB | Supabase (Postgres + Auth + Realtime) |
| Image hosting | Cloudinary (unsigned upload preset) |
| Icons | lucide-react |
| Testing | Vitest + Testing Library |

**There is no custom Express/Node backend in active use.** The `backend/`
folder (`controllers`, `models`, `routes`) exists but is empty — it's a
leftover from an earlier design that was abandoned in favor of using
Supabase directly from the frontend. All data access, auth, and file
history go through `my-react-app/src/utils/supabaseClient.js` calling
Supabase's client library straight from React components and hooks.

This means: **there is no API server to run.** The React app talks to
Supabase (Postgres + Auth) and Cloudinary directly over the network using
public keys stored in `my-react-app/.env`. Row-level security policies on
the Supabase side (not in this repo's SQL files) are what keep that safe.

## 3. Where the code lives

```
my-react-app/
  src/
    pages/
      Auth.jsx              Login + Register screen (single component, tab-toggled)
      TenantDashboard.jsx    Tenant's whole app shell (browse, messages, bookings, favorites)
      LandlordDashboard.jsx  Landlord's whole app shell (manage, upload, bookings, messages)
      MessagesView.jsx       Shared chat UI, used by both dashboards
    components/
      DashboardSidebar.jsx   Shared left nav + sign-out, used by both dashboards
      ListingCard.jsx        Property card (used in browse grid + favorites grid)
      ManageProperties.jsx   Landlord's "my listings" table (status control, delete)
      UploadProperty.jsx     Landlord's "new listing" form (+ Cloudinary photo upload)
      LandlordOverview.jsx   Landlord's stat-card row (totals, pending approvals, yield)
      TourBookingsList.jsx   Shared tour list, used by both tenant "My Bookings" and landlord "Tour Bookings"
      ScheduleTourModal.jsx  Tenant-side "request a tour" popup, opened from a chat
      MessagesBanner.jsx     Shared header banner above the chat UI
    hooks/
      useListings.js         All active listings (tenant browse view)
      useLandlordListings.js A landlord's own listings + status/delete actions
      useListingFilters.js   Search/type/rent/furnished filtering logic
      useFavorites.js        A tenant's saved listings + toggle logic
      useTours.js             Tour bookings, shared by both roles
    utils/
      supabaseClient.js       Creates the single shared Supabase client
      authService.js          registerUser() / loginUser() — the only two auth entry points
      cloudinaryUpload.js     Uploads image files straight to Cloudinary
    App.jsx                  Top-level: tracks session, loads role, picks which dashboard to render

supabase/migrations/         Hand-written SQL run manually in the Supabase SQL editor
                              (there's no migration runner — see section 6)
backend/                     Empty — leftover from an abandoned Express/JWT design, not used
```

## 4. Authentication & roles

**Where:** [`Auth.jsx`](my-react-app/src/pages/Auth.jsx),
[`authService.js`](my-react-app/src/utils/authService.js),
[`App.jsx`](my-react-app/src/App.jsx)

Auth is 100% Supabase Auth — no custom password handling or JWT code in
this repo. The flow:

1. **Register:** `Auth.jsx` collects name, email, phone, password, and a
   role choice ("I want to find apartments" = tenant, "I want to list
   apartments" = landlord). It calls `registerUser()`, which:
   - Creates the Supabase Auth account (`supabase.auth.signUp`)
   - Inserts a matching profile row into `public.users`, including the
     chosen `role`
   - Signs the user back out, so registration always lands back on the
     sign-in screen ("Registration successful! You can now sign in.")
2. **Login:** `loginUser()` signs in via `supabase.auth.signInWithPassword`,
   then reads that user's `role` from `public.users` and returns it.
3. **Session + dashboard routing:** `App.jsx` listens to Supabase's
   `onAuthStateChange` event. Whenever the session changes (login, logout,
   token refresh), it re-fetches the user's `role` from `public.users` and
   picks a dashboard: `role === 'landlord' | 'owner'` → `LandlordDashboard`,
   everything else → `TenantDashboard`. There's no react-router — the
   entire app is one big conditional render driven by session + role state.

> **Talking point:** Supabase auto-confirms email on this project, meaning
> `signUp()` alone creates a *live session* immediately. Early on, this
> caused a real bug — the app would grab the session before the profile row
> (and its role) had finished being written to the database, and silently
> default new landlord signups into the tenant dashboard. The fix
> (`authService.js`, `registerUser`) explicitly signs the user back out
> right after the profile insert completes, so the dashboard is only ever
> shown after an explicit login that reads the correct, already-saved role.
> Good example of a **race condition** if you want a technical highlight
> for the presentation.

## 5. Tenant experience

**Where:** [`TenantDashboard.jsx`](my-react-app/src/pages/TenantDashboard.jsx)

Four tabs, all in the sidebar (`DashboardSidebar.jsx`):

- **Dashboard** — Browses all listings (`useListings`), with client-side
  search/type/rent/furnished filtering (`useListingFilters`). Cards
  (`ListingCard.jsx`) show a favorite toggle and a "Contact Agent" button.
- **Messages** — Opens `MessagesView.jsx` (see section 7). "Contact Agent"
  on a listing card jumps straight into a chat with that listing's owner.
- **My Bookings** — Tour requests the tenant has sent (`useTours`, role
  `tenant`), can cancel a pending/confirmed one.
- **Favorites** — Saved listings (`useFavorites`), backed by a
  `favorites` table keyed on `(user_id, listing_id)`.

## 6. Landlord experience

**Where:** [`LandlordDashboard.jsx`](my-react-app/src/pages/LandlordDashboard.jsx)

Four tabs:

- **Manage Houses** — `ManageProperties.jsx`: table of the landlord's own
  listings (`useLandlordListings`, filtered by `owner_id`), with inline
  availability control (available / rented / maintenance) and delete.
  Also shows an `approval_status` badge (pending/approved/rejected) — the
  DB already tracks this for a future admin-approval workflow, even though
  no admin dashboard exists yet.
- **Upload Property** — `UploadProperty.jsx`: full listing form (type,
  neighborhood, rent, deposit, bed/bath/sqft, amenities checklist,
  description, photos). Photos go straight from the browser to
  **Cloudinary** via an unsigned upload preset (`cloudinaryUpload.js`) —
  the resulting URLs are stored on `listings.images`. This keeps image
  bytes out of Supabase storage entirely.
- **Tour Bookings** — Same `TourBookingsList.jsx` component as the
  tenant's "My Bookings", but as landlord: can confirm or decline pending
  tour requests.
- **Tenant Chats** — Same `MessagesView.jsx` as the tenant side, with an
  unread-message badge in the sidebar nav.

The stat-card row at the top (`LandlordOverview.jsx`) is purely derived
from data already loaded by `useLandlordListings`/`useTours` — it doesn't
run its own queries.

## 7. Messaging

**Where:** [`MessagesView.jsx`](my-react-app/src/pages/MessagesView.jsx)

Shared by both dashboards — same component, different `userRole` prop.

- Conversations are derived by grouping the `messages` table by "the other
  person" relative to the signed-in user.
- Starting a new conversation searches `public.users` by name
  (`ilike`) rather than requiring an exact email — a name-search dropdown
  picks the recipient, with an optional listing ID to tie the chat to a
  specific property.
- New messages are appended to the UI immediately on send (optimistic
  update) — the app doesn't wait for a Realtime round-trip to show your
  own sent message.
- Incoming messages from the other person rely on **Supabase Realtime**
  (`postgres_changes` subscription on `messages`). This requires the table
  to be explicitly added to the `supabase_realtime` publication —
  see `supabase/migrations/0004_enable_messages_realtime.sql` — without
  that migration applied, incoming messages only show up after a manual
  reload.
- From an open chat about a specific listing, a tenant can click
  **Schedule Tour**, which opens `ScheduleTourModal.jsx` — this inserts a
  row into `tours` *and* drops an automatic message into that same
  conversation, so the landlord sees the request without checking a
  separate tab.

## 8. Database schema (Supabase / Postgres)

Defined incrementally across `supabase/migrations/*.sql` (run manually in
the Supabase SQL editor — **there is no migration runner wired up**, these
files are historical records of what was run, not an automated pipeline).

| Table | Purpose | Key columns |
|---|---|---|
| `users` | Profile row per auth account | `user_id` (FK → Supabase auth user), `user_name`, `email`, `phone` (unique), `role` (`tenant` / `landlord`) |
| `listings` | Rental properties | `listing_id`, `owner_id` (FK → users), `title`, `rent_amount`, `location`, `property_type`, `bedrooms`, `bathrooms`, `square_feet`, `amenities[]`, `images[]`, `status` (available/rented/maintenance), `approval_status` (pending/approved/rejected) |
| `messages` | Direct chat | `sender_id`, `receiver_id`, `listing_id` (optional), `message_text`, `is_read` |
| `favorites` | Tenant's saved listings | `user_id`, `listing_id`, unique pair |
| `tours` | Tour requests | `tour_id`, `listing_id`, `tenant_id`, `landlord_id`, `tour_type` (virtual/in_person), `scheduled_at`, `status` (pending/confirmed/declined/cancelled/completed), `notes` |

Note: `public.users` used to have a `password_hash` column from an earlier
design; it was dropped once Supabase Auth became the sole credential store
(`0002_drop_unused_password_hash.sql`).

## 9. Running it locally

```bash
cd my-react-app
npm install
npm run dev        # Vite dev server
npm test           # Vitest unit tests (useListingFilters, authService)
```

Requires `my-react-app/.env` with Supabase + Cloudinary credentials
(`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`,
`VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`) — this
project already has one checked out locally; it's not committed to git.

## 10. Good presentation talking points

- **Single shared components across two roles** — `MessagesView`,
  `TourBookingsList`, and `DashboardSidebar` are each used by both
  dashboards, driven by props (`userRole`/`role`) rather than being
  duplicated. Good example of avoiding duplication between two similar
  but distinct user experiences.
- **No custom backend** — everything goes through Supabase directly from
  React, using row-level security (configured in Supabase, not in this
  repo) to enforce who can read/write what, instead of a hand-written API.
- **Optimistic UI + Realtime as a fallback** — sent messages appear
  instantly without waiting on the network; Realtime just handles the
  *other* person's incoming messages.
- **Cloudinary offload** — property photos never touch the app's own
  server or database storage; the browser uploads directly to Cloudinary
  using an unsigned preset, and only the resulting URLs are stored.
- **The registration race condition** (section 4) is a solid real-world
  bug story: async auth events firing before a dependent database write
  finishes, and the fix that closes the timing window.
