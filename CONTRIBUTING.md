# Contributing to Circool FSI Dashboard

Thank you for your interest in contributing! This project welcomes pull requests, bug reports, data contributions, and feature ideas from anyone.

---

## Ways to Contribute

### 1. Add or improve a dataset
The most impactful contribution is adding real or well-researched demo data for a new city or region.

- Fork the repo
- Add your CSV to `public/` (e.g. `public/data-nairobi.csv`) or replace `public/data.csv`
- Open a PR with a short description of the city, LGAs covered, and data source
- If the data is sensitive, contribute only aggregated/anonymised records

### 2. Report a bug
Open a [GitHub Issue](../../issues/new?template=bug_report.md) with:
- What you expected to happen
- What actually happened
- Steps to reproduce
- Browser and OS

### 3. Suggest a feature
Open a [GitHub Issue](../../issues/new?template=feature_request.md) with:
- What problem it solves
- A rough description of how it might work

### 4. Submit a code change

1. **Fork** the repo and create a branch from `main`:
   ```bash
   git checkout -b feat/my-feature
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Run the dev server** and verify your change works:
   ```bash
   npm run dev
   ```

4. **Lint** before committing:
   ```bash
   npm run lint
   ```

5. **Build** to confirm there are no compilation errors:
   ```bash
   npm run build
   ```

6. **Open a Pull Request** against `main`. Fill in the PR template.

---

## Code Style

- React functional components and hooks only (no class components)
- Tailwind utility classes for styling — no custom CSS unless unavoidable
- Keep components small and focused on one responsibility
- No TypeScript required, but type annotations in JSDoc are welcome
- Prefer editing existing files over creating new ones for small changes

---

## Data Format

See the [CSV Column Reference](README.md#csv-column-reference) in the README. The five required columns are:

```
neighbourhood, latitude, longitude, avg_monthly_fuel_spend_ngn, dependence_band
```

All other columns are optional but recognised. You can contribute data for any country — the currency symbol and CO₂e constants can be configured (see README).

---

## Commit Messages

Use short, imperative present-tense messages:

```
add Abuja demo dataset
fix zone filter not clearing on band change
improve mobile layout for facility panel
```

---

## Questions?

Open a [Discussion](../../discussions) or file an issue. We're happy to help.
