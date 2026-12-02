---
title: Romm
description: Romm Widget Configuration
---

Allowed fields: `["platforms", "totalRoms", "saves", "states", "screenshots", "totalfilesize"]`.
If more than (4) fields are provided, only the first (4) will be used.

The widget reads RomM's stats endpoint, which requires authentication from RomM 5.5.0 onward. Give it either the username and password of a RomM user, or a Client API Token with the `roms.read` scope. You can create a token in RomM under Settings > Client API Tokens. Versions before 5.5.0 do not need credentials.

```yaml
widget:
  type: romm
  url: http://romm.host.or.ip
  username: username # required from RomM 5.5.0 unless you use a token
  password: password # required from RomM 5.5.0 unless you use a token
  fields: ["platforms", "totalRoms", "saves", "states"] # optional - default fields shown
```

To use a Client API Token instead, send it in the `Authorization` header:

```yaml
widget:
  type: romm
  url: http://romm.host.or.ip
  headers:
    Authorization: Bearer rmm_yourtoken
```
