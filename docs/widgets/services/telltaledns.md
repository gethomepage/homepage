---
title: TelltaleDNS
description: TelltaleDNS Widget Configuration
---

Learn more about [TelltaleDNS](https://github.com/paimonsoror/telltaledns).

Returns cluster-wide totals: either node's API token answers for the whole cluster, so a single
widget covers both primary and replica. Percentages are computed by Telltale itself
(`blockedPercent`, `cacheHitPercent`) rather than derived from the counts.

Allowed fields (up to 4): `["queries","blocked","blockedPercent","cached","cacheHitPercent","forwarded","nxdomain","servfail","activeClients"]`.

Defaults to: `["queries", "blocked", "blockedPercent", "servfail"]`

```yaml
widget:
  type: telltaledns
  url: http://telltaledns.host.or.ip:8053
  key: tt_<id>_<secret>
  range: 24h # optional, one of 1h, 6h, 24h, 7d, 30d; defaults to 24h
```

#### API Token

Create an API token in the TelltaleDNS UI (_API tokens_). Statistics need no extra scope: a
token that is granted none of the action scopes (`ops:cache`, `ops:pause`, `ops:drill`, …) can
read `stats/summary` and nothing else. Tokens minted on either node work against both, because
the counters are federated by the cluster.

#### Range

Telltale's statistics endpoint takes explicit `from`/`to` timestamps and silently ignores a
`window=` parameter, so the widget turns `range` into a `from` timestamp itself. Windows are
rolling, not calendar-aligned.
