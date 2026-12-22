# Shopping Concierge targeted intelligence upgrade

Base: exact protected candidate `0d9fb5b`. No new services, dependency, schema change, provider access, publication, tracking, production promotion or spending.

| Capability | Existing | Targeted change | Acceptance |
| --- | --- | --- | --- |
| Conversational guidance | Intent field, gift/self, six existing goal guides, budget parsing and shortcuts | For a valid broad request with no results, offer a question and explicit editorial product choices based on recognized goal words. Existing shortcut retains category, purpose and strict maximum. Shopper reviews and resubmits. | Broad travel/cooking gift request; explicit choice; invalid constraints rejected. |
| Semantic discovery | Server scan of eligible general catalog, all keywords required, bounded count/cursor checks | Small auditable phrase-equivalence list, exact matches preferred, term/field evidence for each match. No embedding model or open-ended inference. No silent removal of qualifiers. | Exact vs. equivalent order, multiword equivalents, required modifiers, category, budget and expiry. |
| Value recommendation | Buying checks, same-product offer grouping, recorded price comparison, comparison selection | Keep relevance/recency primary; order alternatives by valid recorded USD price, surface a genuinely lower displayed same-catalog-product offer with a gated retailer link. Unknown shipping/tax/terms not compared. | Lower/unknown/equal/non-USD/different item/expired alternatives; lowest alternate survives response cap. |

Customer-facing outcome: fewer avoidable no-match searches, more transparent matches, easier comparison of the same product. Measure actual match rate, chosen refinements, qualified retailer clicks only after authorized inventory and measurement approval; no conversion claims. Preserves existing visual layout and CSS, privacy, 20,000-offer guard, eight product limit, twenty offers per item, server-side public eligibility and outbound verification. Separate Amazon editorial links remain outside this general catalog search. The equivalence dictionary is not a general semantic or generative AI service. No live price, stock, delivered-cost, quality, warranty or suitability guarantee. 

Production and database migration remain held. Use synthetic fixture data for populated acceptance; actual partner authorization is necessary for genuine commercial testing.
