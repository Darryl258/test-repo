# Chess

A two-player chess game that runs in the browser, with no dependencies.

- Full rules: legal moves only, castling, en passant, promotion
- Check, checkmate, stalemate and insufficient-material detection
- Move list, undo, flip board

## Run it

```bash
npm start
```

Then open http://localhost:3000. You can also open `public/index.html` directly in a browser.

## ⚠️ Fake secrets

This repository is a **test fixture for GitGuardian secret detection**. It deliberately contains
hard-coded credentials in `config/settings.js`, `.env` and `deploy/id_rsa`. Every one of them was
randomly generated (database password, JWT signing secret and an
RSA private key) and is **fake**: none grant access to any service.
