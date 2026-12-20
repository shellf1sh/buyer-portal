# Potok — buyer portal

[Open request 853933](https://shellf1sh.github.io/buyer-portal/)

A Russian-language purchasing prototype for a trade supplier. A buyer can compare their original request against the supplier's offer, check lead times, inspect payer details, and download the supplied training invoice. All data is fictional. No login, payment or external service is involved.

## Review the flow

Use **Демо-режим** next to the request number. The selected stage is stored in the URL so it survives a refresh and can be shared. The base URL always opens the supplied partial quote.

| Stage | What the buyer sees | Transition |
| --- | --- | --- |
| [Принята](https://shellf1sh.github.io/buyer-portal/?stage=received) | The ten original lines only. No prices or invoice yet. | A supplier begins matching lines. |
| [Подбор товаров](https://shellf1sh.github.io/buyer-portal/?stage=matching) | Nine priced lines. The tee is still pending. Its name jumps to the filtered list. The buyer can download the partial invoice or wait. | In this demo the supplier closes the search without an offer for line 10. |
| [Согласование](https://shellf1sh.github.io/buyer-portal/?stage=review) | The unmatched line remains visible and excluded. The buyer can confirm the nine offered lines in a separate dialog. | Confirmation changes the local view only. |
| [Завершена](https://shellf1sh.github.io/buyer-portal/?stage=done) | The buyer has agreed to the offered items. The invoice is still unpaid. | Processing ends here. Payment and fulfilment are separate processes. |

Only the second state comes from the source material. The other three demonstrate the workflow. This distinction keeps the same invoice valid across every priced state. No fabricated price, invoice or payment is introduced. If a supplier eventually quotes the tenth line, a real service would issue a new quote and invoice version for approval.

## Implementation

- React renders the same request as a table on desktop and a stack of labelled lines on phones. Each pair of names stays together. The supplier drawings are schematic.
- TypeScript keeps data, calculated state and presentation separate. The original JSON is in `src/order.json`. The CSV was cross-checked against it during development. A single runtime source avoids conflicting totals.
- `src/order.ts` verifies line totals in integer kopecks, excludes pending values and checks the invoice amount. **131,786 RUB** covers nine lines. Searching or filtering never changes the invoice. The payment badge is independent of the processing step.
- The PDF is the original file under `public/materials`. A rendered preview works even on mobile browsers without an embedded PDF viewer. Preview, open and download are separate actions.
- Vite produces a static bundle with relative paths. Fonts and icons are packaged locally. No client-side API keys, remote fonts or candidate details are needed.
- An AI coding assistant helped with implementation, SVG illustrations, interface copy, tests and documentation.

## Local development and verification

Use Node.js 24 LTS and npm. The minimum supported Node version is 22.18.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. To test the production build, run the following from the project directory.

```sh
npm run check
npx playwright install chromium
npm run test:e2e
npm run preview
```

The check runs domain tests, TypeScript and the build. Playwright starts its own preview server on port 4173 during the tests. With Google Chrome already installed, you can skip the browser download and use `CHROME_CHANNEL=chrome npm run test:e2e` on macOS or Linux. To check a deployed copy, set `TEST_URL` to its full URL including the trailing slash.

## Publishing on GitHub Pages

1. Push the project source to the main branch of a GitHub repository. Install dependencies and run `npm run check`.
2. Publish the contents of `dist` at the root of the gh-pages branch. Include a blank .nojekyll file. With push access and a configured Git origin this can be reproduced with `npx gh-pages@6 -d dist --nojekyll`.
3. Under Settings → Pages select Deploy from a branch, gh-pages, /(root). Save and wait for the Pages deployment to finish.
4. Open the public HTTPS address in a clean browser. Verify the default stage, invoice download, and a direct link such as `?stage=review`. Repeat step 2 after changing the build.

## Limits and production path

The prototype uses one public training request. It has no persistent edits, account system, live inventory or real payment handling. The demo selector must never be used as an authorization control.

For live data, a Node.js service could import requests and supplier offers into PostgreSQL with separate versioned quote lines, processing events and payment records. Each read would check membership in the buyer's organization. A confirmation would reference the exact quote version and reject stale edits. A background worker would reconcile ERP events by external ID, retry transient errors and retain an audit log. Private invoice storage would serve an immutable PDF through an authenticated endpoint or a short-lived URL.
