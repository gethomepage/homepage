---
title: Romm
description: Romm Widget Configuration
---

Allowed fields: `["platforms", "totalRoms", "saves", "states", "screenshots", "totalfilesize"]`.
If more than (4) fields are provided, only the first (4) will be used.

Starting with RomM 5.5.0, the stats endpoint requires authentication. Use either a RomM username and password, or a Client API Token (created in RomM under Settings > Client API Tokens) with the `roms.read` scope. Earlier versions of RomM do not need credentials.

```yaml
widget:
  type: romm
  url: http://romm.host.or.ip
  username: username # RomM 5.5.0+, or use a token below
  password: password # RomM 5.5.0+, or use a token below
  fields: ["platforms", "totalRoms", "saves", "states"] # optional - default fields shown
```

To use a Client API Token instead of a username and password:

```yaml
widget:
  type: romm
  url: http://romm.host.or.ip
  headers:
    Authorization: Bearer rmm_yourtoken
```
