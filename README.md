# pi-statusbar

![pi-statusbar preview](assets/footer.png)

A compact, fast two-line footer for the [Pi coding agent](https://github.com/earendil-works/pi).

- **Line 1:** working directory, git branch (`*` when the tree is dirty), session name; model and thinking
  level on the right.
- **Line 2:** context bar (yellow above 70 %, red above 90 %), token totals, cache hit rate and, for
  pay-per-token providers only, the session cost. Statuses of other extensions are shown on the right.
- When the window is narrow, the left side is shortened first, so model and limits stay visible.
- Ships compiled JavaScript with no runtime dependencies, so it adds next to nothing to Pi's startup.

Works great with [pi-limits](https://github.com/Gwengal/pi-limits), which puts quota bars on the right of line 2.

## Install

```sh
pi install npm:@gwengal/pi-statusbar
```

## Configuration

Set `PI_STATUSBAR=off` to keep Pi's built-in footer.

The git dirty marker is refreshed at most every 5 seconds in the background and never blocks rendering.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md). `npm run check` runs typecheck, lint, format check and tests.

## License

MIT
