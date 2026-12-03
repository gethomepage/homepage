---
title: Romm
description: Romm Widget Configuration
---

Allowed fields: `["platforms", "totalRoms", "saves", "states", "screenshots", "totalfilesize"]`.
If more than (4) fields are provided, only the first (4) will be used.

RomM 5.5.0 and later need user credentials or a Client API Token with the `roms.read` scope.

```yaml
widget:
  type: romm
  url: http://romm.host.or.ip
  key: rmm_yourtoken # or username / password (v5.5.0+)
  username: username # required if no token (v5.5.0+)
  password: password # required if no token (v5.5.0+)
  fields: ["platforms", "totalRoms", "saves", "states"] # optional - default fields shown
```
