# Kadû — Product & Business Overview (Liberia MVP)

## 1) What Kadû is

Kadû is a trusted services marketplace for getting real-world tasks done reliably in Liberia (then West Africa).  
It connects **Customers** who need work done, **Contractors** who perform services, and **Partnered Businesses (shops)** that supply materials tied to real jobs.

## 1b) Launch Strategy — Phase 1 vs Phase 2

### Phase 1 — Data Collection & Pre-Market Intelligence (current build target)

**Phase 1 is not a marketplace launch.** No jobs are booked, no payments processed, no contractors dispatched.

The purpose of Phase 1 is to:

- Collect structured signups from customers and contractors via the waitlist apps
- Understand real demand: which service categories, which pain points, which locations
- Understand supply: how many contractors applied, what skills they have, by category
- Use the **supply vs demand gap** to decide how many contractors to recruit per category before going live
- Build an audience to market to via email and push notification broadcasts
- Validate referral channels (how users are finding Kadû) before spending on paid acquisition

**Phase 1 is complete when:**

- Waitlist is live, users can sign up on iOS/Android
- Admin dashboard shows all signup data with filtering and detail views
- Analytics page shows charts: signup trends, referral sources, category demand, supply/demand gap per category
- Admin can broadcast marketing emails and push notifications to the waitlist by role, category interest, or individually

### Phase 2 — Marketplace Launch

The real product: live jobs, payments, contractor dispatch, ratings, disputes, messaging, etc.  
All the systems documented in this file (the core marketplace loop) are Phase 2.  
Phase 2 does not begin until Phase 1 data confirms sufficient supply and demand in a given category to operate.

---

## 2) Roles and access model

Kadû is delivered as separate experiences per role (no in-app role switching):

- **Kadû (Customer app)** — Flutter mobile (iOS/Android)
- **Kadû Pro (Contractor app)** — Flutter mobile (iOS/Android)
- **Kadû Partners (web portal)** — Vite + React (desktop-first)
- **Kadû Admin** — Vite + React (desktop-first)

**Invite / approval-based per role**

- Approval is **per role**. Being approved as a Customer does **not** automatically approve you as a Contractor or Partner.
- The same phone/email identity can be linked across roles, but access is granted independently.

## 3) MVP market assumptions

**Launch market:** Liberia  
**Settlement currency (backend):** USD  
**Payout reality:** contractors must be able to cash out via **Mobile Money (MoMo)**.

### Payments (MVP intent)

- Customers can pay for jobs and add-ons using the enabled rails (starting simple; expand later).
- Contractors earn to a wallet and can withdraw (MVP can start with "withdraw full balance" if needed, then expand to partial withdrawals).

## 4) The core marketplace loop

1. Customer chooses a category + service type, adds details, schedule, and location.
2. Customer optionally sets a **budget**.
3. Contractors submit offers (can bid lower or higher than budget) with a short note.
4. Customer selects a contractor and funds the job (fees shown clearly).
5. Contractor performs work, submits proof (notes + photos/videos).
6. Customer approves or requests changes; disputes are available if needed.
7. Job completes; contractor payout becomes available based on policy/holds.
8. Both sides rate each other; reliability/professionalism signals update.

## 5) Contact person (for remote customers)

A Customer may assign an **on-site contact person** (name + phone) who can coordinate on the day of the job.  
This supports diaspora/remote posting where the payer is not physically present.

**Privacy rule (product):**

- Meeting point / detailed directions are not shown to a contractor until they are assigned to the job.

## 6) Service categories, subcategories, and add-ons (Liberia MVP)

> **How to think about this section**

- **Category** = what shows on the home screen.
- **Subcategory / service type** = the specific service (what the customer is actually booking).
- **Add-ons** = structured "extras" that clarify scope or add extra work (often icon-based).

### 6.1 Home Cleaning

**Service types**

- Regular cleaning — standard upkeep, faster/cheaper
- Deep cleaning — detailed cleaning, higher time/cost

**Common add-ons**

- Kitchen
- Bathroom(s)
- Whole house
- Laundry
- Ironing
- Fridge/oven clean
- Windows (interior)
- Post-event cleanup

---

### 6.2 Pest Control

**Subcategories**

- Cockroaches
- Termites
- Bed bugs
- Rats/mice
- Ants
- Mosquitoes
- General fumigation

**Common add-ons**

- Follow-up visit
- Targeted treatment (by room/area)
- Preventive treatment

---

### 6.3 Home Repairs & Installations

**Subcategories / service types**

- Plumbing: leaks, blocked drains, toilet/sink repairs, faucet replacements
- Electrical: outlets/switches, fixtures, breaker issues, wiring fixes, generator/inverter setup (where offered)
- Painting: interior paint, touch-ups, prep work
- AC installation & repair: diagnostics, servicing, installation, refrigerant issues (as applicable)
- General handyman: mounting, minor repairs, door/lock fixes, small carpentry

**Common add-ons**

- "Urgent / same-day"
- Extra rooms/units
- Extra fixtures/points
- Materials needed (linked to partner shop)

---

### 6.4 Construction & Skilled Trades (MVP defaults; refine as adoption grows)

**Subcategories (suggested starting set)**

- Masonry / concrete work
- Carpentry / woodworking
- Tiling
- Roofing
- Welding / fabrication
- Ceiling / drywall / partition work
- Gates / doors / fencing
- Aluminum / glass work

**Common add-ons**

- Site visit / assessment
- Materials list (linked to partner shop)
- Multiple workers required
- Project urgency and access constraints

---

### 6.5 Automotive Services

**Subcategories / service types**

- Mechanic diagnostics (inspection / troubleshooting)
- Oil change & routine servicing
- Car inspection / pre-purchase check / safety check
- Car detailing / washing

**Common add-ons**

- Vehicle type and model
- Pickup/onsite vs shop visit
- Parts needed (linked to partner shop)
- Urgency (today vs scheduled)

---

### 6.6 Drivers

**Service types**

- Personal driver
- Corporate/family driver
- Out-of-town driver
- Short-term driver

**Common add-ons**

- Vehicle type (truck/van/SUV/sedan)
- Number of days
- Fuel arrangement
- Overnight stay (if applicable)

---

### 6.7 Moving (MVP defaults; refine later)

**Subcategories (suggested starting set)**

- Home move (apartment/house)
- Office move
- Single-item delivery
- Pickup + drop-off
- Packing help (light)

**Common add-ons**

- Number of rooms/items
- Floors/stairs
- Truck size needed
- Extra hands required
- Fragile items

---

### 6.8 Beauty & Personal Care

**Subcategories / service types**

- Hair styling
- Barbering
- Braiding/locs (as offered)
- Event grooming
- Makeup
- Nails
- Brows
- Shaving
- Optional later: massage (if included)

**Common add-ons**

- At-home service vs salon
- Style type
- Product preferences
- Group booking

---

### 6.9 Event Services

**Subcategories / service types**

- Photography
- Videography
- DJs / sound (as offered)
- Event setup/assistance
- Catering support (as offered)

**Common add-ons**

- Hours
- Number of photographers/videographers
- Editing requirements
- Equipment needs

---

### 6.10 Tech & IT Services

**Subcategories / service types**

- Tech support
- Phone screen repair
- Computer/laptop troubleshooting
- Office setup
- Starlink/WiFi setup

**Common add-ons**

- On-site visit
- Device type
- Parts needed (linked to partner shop)

---

### 6.11 Security Services

**Subcategories / service types**

- Residential security
- Event security
- Bodyguard/private guard (as offered)

**Common add-ons**

- Hours/days
- Number of guards
- Uniform requirement
- Location risk notes

---

## 7) Add-ons and scope change mid-job (MVP rules)

- Only the **assigned contractor** can propose add-ons.
- Only the **customer/payer** can approve and pay.
- **Max 2 add-ons per job** in MVP.
- No negative add-ons (price reductions) in MVP — handle edge cases via support.

Add-on types:

- **Extra service scope** (may increase labor)
- **Materials request** (customer pays; items can be linked to a partner shop)

## 8) Partner shops (materials/tools)

Partnered businesses act as trusted suppliers tied to job demand.

**MVP expectations**

- Shops manage a catalog: items, photos, pricing, and stock availability.
- Contractors can pick up items for a job (pickup-first MVP).
- Materials are treated as non-refundable unless returned and the shop confirms return.

## 9) How Kadû makes money (business model summary)

Kadû revenue is primarily:

1. **Customer service fee** (shown when customer funds the job / add-on)
2. **Contractor service fee** (shown when job completes and payout is calculated)
3. **Withdrawal fee** (shown when contractor withdraws)
4. **Materials margin** (markup is internal; customer sees a single item price)

**Processing fees** (Stripe/MoMo) are pass-through costs and are not revenue.

### Tiered Service Fees (Liberia MVP)

Fees are tiered based on job amount — larger jobs get better rates:

| Tier | Job Amount        | Customer Fee  | Contractor Fee |
| ---- | ----------------- | ------------- | -------------- |
| T1   | $5.00 – $19.99    | 9.25% + $0.45 | 10.25% + $0.30 |
| T2   | $20.00 – $49.99   | 8.65% + $0.55 | 8.65% + $0.45  |
| T3   | $50.00 – $99.99   | 6.85% + $0.70 | 7.45% + $0.65  |
| T4   | $100.00 – $249.99 | 6.35% + $0.90 | 6.55% + $0.95  |
| T5   | $250.00+          | 6.10% + $1.20 | 5.45% + $1.25  |

**Notes:**

- **Minimum job amount**: $5.00
- **Buffer rate**: 0.75% is added to customer fees (included in rates above, not shown separately)
- **Processing fees**: Stripe 2.9% + $0.30 charged in addition (pass-through, not revenue)
- **Withdrawal fee**: 1.5% for instant, free for standard batch

**Example: $100 job (Tier 4)**

- Customer service fee: $100 × 6.35% + $0.90 = $7.25 (plus 0.75% buffer baked in → $8.00 total)
- Customer pays: $100 + $8.00 + ~$3.50 processing = ~$111.50
- Contractor fee: $100 × 6.55% + $0.95 = $7.50
- Contractor receives: $100 - $7.50 = $92.50
- Platform revenue: $8.00 + $7.50 = $15.50

## 10) Trust, safety, and quality

- Ratings and reviews for customers, contractors, and partner shops.
- Reliability/professionalism signals based on behavior (e.g., on-time, no-shows, dispute frequency).
- "Verified pro" is based on ID verification (manual review acceptable for MVP).
- Support escalation paths for disputes, no-shows, and problematic behavior.
- Content rules to discourage off-platform transactions.

## 11) What "good MVP" means for Kadû

- Customers can post a job with clear scope, schedule, and location.
- Contractors can submit offers and complete jobs with proof.
- Customers can approve/reject and escalate issues.
- Payouts work reliably via a realistic rail (MoMo) and can be supported by simple holds.
- Partner shops can list items and support job-linked pickups.
- Support/admin can approve users and resolve operational issues.

---

End.
