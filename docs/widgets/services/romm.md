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
  username: username # not required if using key
  password: password # not required if using key
  key: rmm_yourtoken # not required if using username / password
  fields: ["platforms", "totalRoms", "saves", "states"] # optional - default fields shown
```
