# STATISIA Student

**Analisis Statistik Menjadi Lebih Mudah.**

A browser-based workspace for managing research datasets and learning statistical analysis. The app does not require an account. Dataset and analysis history are stored in the browser's IndexedDB and are not sent to a server.

## Getting started

```sh
npm install
npm run dev
```

Run `npm test` for statistical-engine tests and `npm run build` for the TypeScript check and production build.

## Available now

- Dashboard with real local dataset and analysis history states (no fabricated user data).
- Spreadsheet editor with editable cells, row/column management, variable metadata, search, multi-cell paste, undo/redo, CSV and Excel import/export.
- Descriptive statistics: mean, median, mode, sum, minimum, maximum, range, sample and population variance/standard deviation, standard error, and linearly interpolated quartiles.
- Local analysis history and dataset deletion.
- Indonesian-language method guide and explicit “Segera hadir” states for methods whose calculations are not yet implemented.

The descriptive engine excludes blank cells, rejects non-numeric values, uses the sample variance denominator `n - 1`, and uses `n` for population variance. Quartiles use linear interpolation at `(n - 1)p`. A sample standard deviation is undefined when fewer than two observations are available.

## Privacy and limitations

Data stays in this browser. Clearing browser site data can permanently remove locally saved datasets and history. Imported files are processed in the browser. Keep a separate backup of important research data.

Hypothesis tests, inferential methods, result-report exports, charts, and PDF generation are not yet implemented; the UI does not claim to calculate them.
