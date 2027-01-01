# Contributing to Pixel Agent

Thank you for contributing!

## Development Setup

No build step or runtime dependencies are required. Any static HTTP server works:

```bash
npm run dev
# Open http://localhost:8765
```

## Pull Request Guidelines

- Keep PRs small, focused, and easy to review.
- Follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat(layers): ...`, `fix(studio): ...`, `docs(readme): ...`).
- Preserve the zero-dependency, pure ES module design of `src/`.
- Keep `README.md` and `README.vi.md` updated when user-facing features or `<pixel-agent>` attributes change.
- See [AGENTS.md](AGENTS.md) for architecture notes and layer conventions.
