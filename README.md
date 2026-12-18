# ELL9ANT

Arabic / English vintage clothing storefront and order studio, built from scratch with Next.js and TypeScript. Intended hosting: Octenium. Intended production backend: Firebase. Intended spreadsheet: Microsoft Excel in OneDrive.

## Run locally

```powershell
npm install
npm run dev
```

Open http://127.0.0.1:3000. The studio is http://127.0.0.1:3000/admin.

The development server binds to loopback only. All orders are test orders; use fictional customer data. The studio requires Google sign-in. Configure the server-only ELL9ANT_STAFF_EMAILS allowlist in .env.local (see .env.example). API endpoints verify Firebase ID tokens and require a verified Google email on that list. API routes refuse normal production operation and non-loopback hosts. Do not expose the development server through a public proxy or deploy the preview as an operational shop.

## Implemented — stage 1

- Responsive storefront, catalogue search/filter/sort, product pages, shopping bag and checkout.
- Arabic/English switching with RTL layout and language preference persistence.
- Server-side price and tariff calculation, stock reservation, request idempotency and cancellation stock release.
- Local order CRM: new, contacting, confirmed, approved, cancelled; notes and audit timeline.
- Product editor, local JPG/PNG/WebP uploads, stock per size and publish validation.
- 31 unpublished product drafts from the shared conversation. Descriptions and inferred attributes are not verified against originals.
- Four explicitly labelled sample products with garment illustrations, sample prices and inventory for testing.
- Checkout reads the account’s World Express delivery tariffs, active wilayas and communes, and pickup office directory. Rates are cached for five minutes. An unavailable carrier response blocks new delivery quotes. Checkout and Studio use the same rate table. Confirmed totals use the standard per-wilaya delivery tariff.
- CSV export compatible with Excel. This is manual export, not automatic OneDrive sync.
- Studio → Connections verifies a World Express merchant API token against the carrier. A verified token is saved server-side under the ignored local `.data/private/` directory. Treat that directory as private when copying or backing up the workspace. The sign-in password is not used by the integration. Checkout uses the carrier’s standard delivery rates. Automatic shipment creation is pending. Approval of a preview order is local.

## Data and assets

The local repository persists to `.data/preview.json`. Uploaded product images are stored under `.data/uploads/`. Both are ignored by Git. A process-wide queue serializes local writes and commits using a temporary file rename. This is a single-process development repository, not a production database or distributed transaction system.

The original source catalogue is `catalog/products.draft.json`. Missing fields stay null. Sample products are kept separate from those drafts. The copied brand logo is from the user's existing public ELL9ANT storefront. Garment illustrations are development placeholders, not photographs or proof of actual inventory. The shared-chat attachment photos were inaccessible. Browsers blocked downloading the existing site's data-URL product images; no bypass was used.

## Validation

```powershell
npm test
npm run build
```

The tests exercise server-authoritative pricing, last-item stock, duplicate requests, cancellation, approval gating, publication validation and spreadsheet formula escaping.

## Production roadmap

1. Project ell9ant-store and the ell9ant Enterprise Native database in europe-west9 (Paris) are provisioned. Google sign-in and a server-only owner email allowlist protect the local studio. Implement the transactional Firestore repository, managed staff roles, Storage uploads, server authorization, App Check/rate limits, secure customer access, backups and retention controls. Replace the local repository; the preview still uses local order storage.
2. Configure Microsoft delegated OAuth, select the OneDrive workbook and Orders table. Implement durable upserts keyed by order ID, serialized workbook writes, retry/reconciliation, reconnect handling and audit trails. Protect phone-number formatting. If confirmation is edited in Excel, restrict reverse sync to explicit confirmation fields; shipment approval stays in the CRM.
3. Add historical tariff versions and support for weight-based surcharges once packed weights are available. Verify COD amount semantics, creation versus validation, reference lookup, duplicate handling, tracking and labels. Add an outbox with retry/reconciliation; ambiguous outcomes require reconciliation before resubmission.
4. Finalize actual product photos, prices, sizes, quantities, conditions, measurements, store contact, return/exchange policy and privacy notice. Remove all sample products/tariffs and test customer data from the production seed.
5. Test the order workflow before deployment, including permission isolation, concurrent checkouts, duplicate submissions, stale fees and integration recovery. Verify a controlled carrier submission using an authorized test arrangement.
6. Deploy to the paid Octenium plan as the final step. Verify the Node.js runtime, build/start method, outbound HTTPS and logs. Package the standalone server with `public` and `.next/static`, configure the domain and HTTPS, then smoke-test the deployed storefront and studio before sharing the link.

Automatic expiry of unconfirmed inventory reservations, real staff authentication, notifications, customer tracking and COD settlement reconciliation remain production work. The local preview retains reservations until cancellation so they do not expire unexpectedly during review.

## Sources

- Brand / store reference: https://www.instagram.com/ell9ant/ and https://ell9ant-store.vercel.app/
- Draft catalogue reference: https://chatgpt.com/share/6b0d815e-499c-83e9-9c92-8a304154d2bb
- Hosting target: https://octenium.com/hebergement-web
- Carrier target: https://world-express.ecotrack.dz/import/orders/man

No account credentials are included in this repository.

## Firebase setup — 1 December 2026

- Firebase project: `ell9ant-store`; registered web app: `1:667572662966:web:43f97d0c1e1c727f862c17`.
- Database: `ell9ant`, Enterprise Native, Paris (`europe-west9`), selected by the owner. Initial rules deny all client reads and writes. No catalogue or customer data has been migrated.
- Google sign-in provisioned. Studio access, admin API, CSV export and image uploads require a verified Google identity allowed by `ELL9ANT_STAFF_EMAILS` on the server. Customer browsing and test checkout require no sign-in.
- Owner email lives only in local server environment configuration. This is an initial owner allowlist, not the final managed staff-role system.
- Tokens stay in Firebase session persistence, are sent in Authorization headers, and are never included in URLs. Sign-out unmounts the private studio. Token signature, expiry, audience and issuer are verified; token revocation and disabled-user checks require the production server credentials and remain pending. Removing an email from the server allowlist immediately denies new requests after the configuration is reloaded.
- No private key or CLI sign-in token is included in the app. The public web Firebase identifiers are in `lib/firebase-config.ts`.
- First successful owner sign-in still needs browser verification. If Firebase reports unauthorized-domain, add the intended local domain under Authentication → Settings → Authorized domains; OAuth callback URLs are separate from that list.
- The initial Firestore rules are a deny-all prototype. The server repository, production role checks, Storage, durable integration queues and production deployment remain to be implemented.
- `@grpc/grpc-js` is overridden to the patched 1.14 line because Firebase's bundled Firestore client pins the vulnerable 1.9 line. Only the Auth client is currently imported; retest the override when introducing Firestore SDK operations.
