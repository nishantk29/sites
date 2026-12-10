# Auto-rating fixtures

These are hand-written samples in the documented formats of each source. They were
not fetched, because the build environment could not reach the city data hosts.
The Congress.gov tests reuse `../congress/bill-detail.json`, an existing sample in the same
shape as a v3 bill detail answer.

- `eo-page.html`: the shape of a nyc.gov Mayor's Office news page for an executive order.
- `socrata-rows.json`, `socrata-meta.json`: a SODA `$select` answer with one row, and the
  dataset metadata from `/api/views/<id>.json` (`rowsUpdatedAt` is Unix seconds).
- `checkbook-response.xml`: a Checkbook NYC API answer, built from the API guide.

To replace one with a live answer, fetch the URL a criteria entry would use (see
docs/auto-rating.md) and save the body here under the same name. The parser tests
assert only fields that every real answer carries.
