# Contract: what stays fixed during the move

## Addresses

| Address | Opens |
| --- | --- |
| `?host=<room>` | host screen (asks for the PIN on an unknown device) |
| `?watch=<room>` | spectator |
| `?room=<room>&team=<A-D>` (`&role=guide`, `&auto=1`) | drawing board or guide |
| `?join=<room>` (`&as=`, `&swap=`) | join, or take a place back |
| `?album=<room>&s=<id>` | album |
| `?admin=1` | admin page |
| `?mode=`, `?lan=`, `?ref=` | connection mode, LAN address, invite source |
| `/feedback`, `feedback.html?tab=` | ideas page |

## Bridge (only during the move)

- `src/ui/bridge.ts` defines `window.UI`: one typed function per moved screen or dialog that old code opens, for example `UI.confirm(...)`.
- Old code never changes elements inside a moved screen. Moved code never changes elements of an old one.
- A bridge function is deleted when its last old caller is gone. The file is deleted in the last step.

## Page elements

Ids and class names used by the styles or by the tests stay on the moved elements.
