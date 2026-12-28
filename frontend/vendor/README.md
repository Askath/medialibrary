# Raven

This directory contains the exact versioned `@askath/raven` 0.3.0
distribution already shipped by the project's owner in the public
[Askath/Feder repository](https://github.com/Askath/Feder/blob/main/vendor/askath-raven-0.3.0.tgz).
It is a compiled, standalone Angular 22 control library with Tailwind 4
styles, type declarations, and Raven's original light/dark palette.

The package is kept intact; application-specific component styling belongs
under `src/`, not in the archive.

- Package: `askath-raven-0.3.0.tgz`
- Git blob: `f968b41d45cb3165c256d859b2233757b2b51b78`
- SHA-256: `d176d0cb7d1b852e8bc9c04225075f54f72ee58f284c7aaadaf893f214bf4b6d`

Install with `npm ci` in the frontend root. The global stylesheet
imports the package's complete theme and its two font families as documented
by Raven. The appearance follows the operating system by default;
`data-theme="light"` or `data-theme="dark"` on the root element overrides it.

For a Raven upgrade, obtain the next versioned release from its owner or
build it from the [upstream Raven repository](https://github.com/Askath/raven)
with `npm ci && npm run build:lib` (the upstream repository requires
authorized access). Copy the new archive here and update the
`@askath/raven` file dependency and npm lockfile together.
