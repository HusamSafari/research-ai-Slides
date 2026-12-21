# Legacy generator (frozen)

`build2.py` produced `decks/odoo-cloud/deck.json` in the first versions. Since the deck is now edited in the
editor, **`deck.json` is the only source of truth** (`"source": "editor"`). The generator refuses to run
against it unless you pass `--force`, because it would erase every edit made in the editor.
Kept here only for reference.
