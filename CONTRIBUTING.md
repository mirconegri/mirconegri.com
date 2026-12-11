# Contributing to mirconegri.com

This is a personal website, but typo fixes and small improvements are welcome.

## How to contribute

1. Fork the repository.
2. Create a branch for your change (`git checkout -b fix/your-fix`).
3. Commit your changes with a clear message in English.
4. Open a Pull Request describing what you changed.

## Guidelines

- Before opening a Pull Request, run `npm run typecheck`, `npm run lint`, and `npm test` and make sure they all pass.
- Keep the static-HTML-first structure: content must remain legible with JavaScript disabled.
- Keep fonts self-hosted — do not add external font, analytics, or tracking scripts.
- Do not commit build output beyond what the project already tracks, and do not change the contact form's submission endpoint without discussion.
