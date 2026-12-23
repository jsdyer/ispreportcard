# ISP Report Card

Compare seven Canadian internet networks, then explore the most common CCTS internet complaints by provider, province and year.

Open https://coolcode.ca/ispreportcard/

<!-- coolcode:guide -->
Compare IPv6 capability, DNSSEC validation and RPKI route authorization separately. Choose TELUS, then Rogers under Compare with to limit the charts and CSV to two networks. Open a provider for dated histories, experiment counts and prefix evidence. Follow a provider into CCTS Ledger to compare common internet issues by province and reporting year. A retail brand can cover several networks. There is no composite grade.
<!-- /coolcode:guide -->

The complaints panel reads the public CCTS Ledger index and one annual summary from /ccts-ledger/data/ as it comes into view, or immediately for a pair linked from CCTS Ledger. Serve that sibling directory from the CCTS Ledger build for a full local preview. Network comparisons still work without it. Provider and place filtering happens locally. [Try a pair from BC](https://coolcode.ca/ispreportcard/?asn=852&peer=812&iy=2025&place=British+Columbia&line=Internet#explorer). The URL can contain two public ASNs. When both match, the return link restores the original Ledger service, year, scope and place. The separate complaints panel always covers in-mandate internet issues, even for links from wireless. The selected reporting year and place apply there when available. Network captures keep their own dates and geography. The network CSV contains only network measurements.

Match exact annual workbook labels in web/complaints.mjs and update the reverse links in CCTS Ledger when adding a network. A missing or ambiguous match has no figures. The all-provider benchmark includes the selected brand and providers outside the seven networks. Shares use all matching in-mandate internet issue rows, including topics below the four displayed. Complaint references may cover multiple issues.

[Contains information licensed by CCTS under its data license.](https://www.ccts-cprst.ca/report/annual-report-2024-2025/#:~:text=CCTS%20Data%20Licence)

## Sources and interpretation

APNIC’s IPv6 and DNSSEC indicators come from ad-based experiments. Samples are experiments, not subscribers or unique people. Rates pool raw positive and total counts over a selected calendar window instead of averaging daily percentages.

DNSSEC measures the resolvers used by sampled clients, including public resolvers; it does not isolate the ISP’s own DNS infrastructure. Each indicator has its own latest measurement date and sample size.

RPKI compares currently visible RIPE RIS origin prefixes against a dated RIPE validator ROA export. Valid, invalid and not-found outcomes are distinct. Coverage of ROAs is not a measurement of an ISP’s route-filtering performance.

ASNs are technical boundaries, not whole corporate brands. Regional subsidiaries and mobile networks may use other ASNs. No unexplained overall grade is calculated.

## Collection and archive

Schedule: **Weekly** (`19 11 * * 4`, UTC). GitHub schedules are best effort. Scheduled and manual runs collect, validate, commit dated snapshots and deploy. A first code push also collects if no saved dataset exists. Other code pushes rebuild the saved dataset offline.

`data/current.json` contains the latest normalized source records and metadata. `archive/YYYY-MM/*.json.gz` retains distinct captured versions; `data/history.json` lists them. Identical data checks update the check time without manufacturing a change. An initial capture is labelled baseline. Archive data is tracked in Git and does not expire with Actions artifacts. The site has snapshot selection, filtering, source detail, CSV export and an RSS change feed.

The default build needs no network. Failed source validation does not replace the published dataset. Optional `HEALTHCHECKS_PING_URL` sends start/success/failure pings for collection runs; no accuracy email is implied.

```sh
python3 -m pip install -r requirements.txt
python3 scripts/collect.py
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
```

## Privacy

Search and filters are local to the browser; no upstream request is made by filtering. Public data collection runs in GitHub Actions. The shared CoolCode counter records aggregate page opens, without searches or filter values. The explorer and collector run without Cloudflare changes. To enable shared visit counts and private issue reports, add `ispreportcard` to the existing `coolcode-visitor-api` Worker’s `toolList` and deploy it, if not already registered. See the [batch setup notes](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tier1-tools.md).

## Software and attribution

Application code is MIT licensed; upstream data retains its original licence and attribution. Follow the source links for original records and terms.

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [pages.yml](.github/workflows/pages.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/ispreportcard/actions) with the [published freshness data](https://coolcode.ca/ispreportcard/data/current.json).
<!-- /schedule-reliability -->

## Expand or customize

Maintain the provider mappings in web/complaints.mjs together with the exact provider names in CCTS Ledger. For a local preview, build both projects and serve their dist directories as siblings named ispreportcard and ccts-ledger. Run the tests and build above, then install tests/browser-requirements.txt and Chromium with Playwright and run python3 tests/browser_smoke.py. Push reviewed code to main for the Pages deployment. Use the manual collection workflow to refresh measurements separately.

Use the network buttons to pick a provider and a peer. A third choice replaces the peer. Select either again to remove it. The comparison uses the existing `asn` and `peer` links. Choosing a network clears the search text and keeps the selected capture and measurement window. Select a percentage bar to inspect its source record. All three indicators have a fixed 0–100% scale.
