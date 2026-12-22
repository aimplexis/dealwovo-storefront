# Commercial scalability acceptance — December 21, 2026

Scope: isolated source candidate 6354e8c, preserving the live Impact ownership tag from d01ce34. No production promotion, real provider calls, authorization changes, database changes, spending, indexing or product publication. Synthetic fixtures are not offers or transactions.

## Observed fixes
- Import Studio formerly selected only the latest 100 candidates, making older staged candidates inaccessible from this queue. Existing queue now defaults to staged, supports all/converted/rejected filters, count and stable 50-row pages, resets bulk selections when the page changes, and retains the 25-draft atomic review limit.
- Shopping Assistant previously searched the entire matched array for alternatives for each distinct product. It now groups matches once by product ID after existing relevance sorting. Same strict budget, freshness, relevance and comparison semantics; no broadened agent authority.
- Owner Command Center and Growth Overseer use the same partner-authorization and catalog-intake handoff, opening the existing Import Studio instead of the discovery report when intake is the bottleneck. No duplicate supervisor or new automation.
- Retain exact Impact meta verification tag on the cumulative preview branch; no production update requested.

## Executed fixture acceptance
`tests/commercial-scale-regression.cjs` tests 20, 100, 500, 1,000, 5,000 and 10,000 synthetic product identities, ordered queue page traversal with no lost/duplicated rows in a static dataset, strict price/expiration filtering, exact-product alternatives, Awin CSV partitioning up to 5,000 rows, and rejection of cross-batch duplicate IDs. 10,000 synthetic commission revisions consolidate to 5,000 transactions with exact amounts; the reader fails closed above its documented 10,000-row cap. Tests exercise the matching and pagination functions, not a loaded PostgreSQL server, real feed or live user traffic. Matcher measurements are local, not production SLA. One side-by-side 10,000-identity run showed 2,300.3 ms baseline versus 89.0 ms revised, with identical serialized results; this is a single local measurement, not a production performance guarantee.

## Workflow audit and remaining acceptance gates

| Workflow | Observed design | Remaining acceptance / blocker |
|---|---|---|
| Partner permission | Owner authorization evidence; source scope rechecked by RPC. | Actual written rights, approved content/price/image usage, payout setup, provider-specific attribution and redirect rules. |
| Ingestion | Manual upload ≤100 rows; Awin bulk local validation ≤5,000 rows / 5 MB; 100-row / 100 KB transaction batches; recovery journal. | No actual authorized feed yet. Manual source staging enforces unique IDs within a batch, not proven source-wide idempotency. Awin sync uses source and product locks; concurrent/replayed real batches need isolated SQL acceptance. |
| Catalog identity | Separate products and offers; source-safe conversion and draft-only bulk preparation. | Cross-retailer exact variant identity and duplicate reconciliation not guaranteed; do not merge titles alone. Main catalog admin product/offer lists remain latest-100 and require pagination before routine large-catalog editing. |
| Price quality | Current published/approved offers, verification windows, owner-controlled changes and quality report. | Verify real data refresh cadence, price expiry under concurrency, and source revocation. Do not enable unattended publication. |
| Search | Existing RPC uses 24 results, stable ordering, query/category/budget/retailer filters and bounded 500 pages. | Query plan and latency on representative PostgreSQL fixture not verified; 12,000-offer browse horizon. Precise-budget feature remains held. |
| Concierge and merchandising | Deterministic matching, exact product alternatives, safe projection and current-offer checks. | Live concierge is explicitly a latest-500 offer sample, other discovery rails/gifts latest-100; matching kernel capacity is not full-catalog coverage. Reuse indexed server search with request-specific retrieval before claiming comprehensive recommendations. |
| Growth supervision | Existing commercial priority, allowlisted execution, retry limit, private draft coordination. | Genuine catalog and reviewed research evidence required. No external publishing or new automation enabled. |
| Marketing | Private campaigns, organic acquisition, SEO inventory. | SEO URL inventory samples 100 offers; full enumeration and approval before indexing; verify real merchant permissions. |
| Finance | Calendar months, deduplication by source and transaction ref, latest revisions, cents-based arithmetic. | Report currently caps 10,000 input rows, and cash settlement is not independently verified. Larger ledger needs server-side aggregation with proof of completeness. |
| Security | Authenticated role checks, RLS and narrow RPCs in checked-in sources. | Actual database policy, concurrency, recovery and browser acceptance with a populated isolated environment remain unverified here. |

## Go/no-go
- Technical fixture acceptance is not permission to import or commercial-readiness certification.
- First launch remains a 10–20 genuine authorized product pilot, verifying exact product destination and partner-approved tracking, then reconciled first commission.
- Before 500+ live offers, close server retrieval coverage, management pagination, source-wide replay handling and populated DB performance acceptance. Before 10,000+, verify catalog indexes/query plans, fault recovery, financial aggregation and operational capacity.
- No new dashboards or providers added; all remaining items are bounded by a demonstrated limitation or provider dependency.

## Build acceptance
Local `npm test`, TypeScript check and `npm run build` completed successfully; the build reran the test suite with 114 PASS records. No live data or provider calls were used. Generated build artifacts are excluded.
