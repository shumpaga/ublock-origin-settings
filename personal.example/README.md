# Private rules (template)

Rules for sites you do not want to name in a public repository (work tools, your router, your bank) go in a folder called `personal/`, which git ignores.

```bash
cp -r personal.example personal
```

Then edit the files in `personal/` and run `node scripts/build.mjs`. It writes `personal/my-ublock-backup.local.txt`: the public config plus your private rules. That is the file to restore in uBlock Origin.

| File | Content |
|---|---|
| `my-rules.txt` | Extra switches and dynamic rules, same format as `config/my-rules.txt` |
| `my-filters.txt` | Extra "My filters" lines |
| `private-names.txt` | Names that must never appear in a published file; `scripts/check.mjs` fails if one does |
| `check-cases.json` | Optional tests for your private rules, same format as `scripts/check-cases.json` |

`personal/` exists only on your machine. Keep a copy somewhere safe (a password manager's secure notes, an encrypted drive); a new clone of this repository does not contain it.
