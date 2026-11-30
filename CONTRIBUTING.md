# Contributing

Thanks for helping build Infinity Copilot.

## Ground rules

- **On-device first.** New AI features should run on Gemini Nano unless they genuinely need the cloud. Explain the choice in the pull request.
- **Every model call goes through the ledger.** No direct `generateContent` calls outside `src/ai/`.
- **Nothing unredacted leaves the device.** Cloud calls must pass through the redactor.
- **No secrets in the repo.** Use `.env.local`; never commit Firebase debug tokens or provider keys.

## Workflow

1. Fork and create a branch: `feat/<short-name>` or `fix/<short-name>`.
2. Keep pull requests focused on one change.
3. Run `npm run lint`, `npm test` and, for routing changes, `npm run bench`.
4. Describe what changed, why, and how you tested it. Add screenshots for UI changes.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org): `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.

## License

By contributing, you agree that your contributions are licensed under the [Apache License 2.0](LICENSE).
