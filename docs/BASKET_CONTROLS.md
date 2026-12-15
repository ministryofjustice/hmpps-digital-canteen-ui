# Basket controls: adding, changing and removing products

Every page that adds products to the basket, changes their quantity or removes them uses the **same pieces**. This
guide shows how to use them on a new page, how they work, and the rules to follow.

**In short:** get the basket from `BasketService`, render `basketControl()` (or `basketRows()` to review the basket),
and you're done. The form, the endpoint, auditing, validation and the no-reload JavaScript are already built.

- [The rules](#the-rules)
- [The pieces](#the-pieces)
- [How it works](#how-it-works)
- [Recipe 1: add a basket control to a page](#recipe-1-add-a-basket-control-to-a-page)
- [Recipe 2: review the basket, e.g. checkout](#recipe-2-review-the-basket-eg-checkout)
- [Reference](#reference)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Known limitations](#known-limitations)
- [Moving to the basket API](#moving-to-the-basket-api)
- [Review checklist](#review-checklist)

## The rules

| Do | Don't |
|---|---|
| Read and change the basket only through `BasketService` | Read or write `req.session.basket`, or import `sessionBasket.ts`, in a page or route |
| Use `basketControl()` for every add, +, − and Remove | Build your own buttons, or use `type="button"` controls that only work with JavaScript |
| Use a form button (`type="submit"`) to change the basket | Use a link (`<a href>`) to change the basket |
| Let the server look up titles and prices | Send a title, price or quantity from the browser |
| Show totals with `basketSummaryCard()` or `basketRows()` | Work out totals in a template or hard-code them |
| Pass the page's own URL as `returnTo` | Write page-specific basket JavaScript: `basketControls.ts` already runs on every page |
| Test the page with JavaScript off, as well as on | Keep mock basket data in `server/constants`: use the API mocks in `server/data/mocks` |

The service must work without JavaScript. JavaScript only stops the page reloading.

## The pieces

| File | What it is |
|---|---|
| [`server/services/basketService.ts`](../server/services/basketService.ts) | **The only way to read or change the basket.** Pages and routes use it |
| [`server/services/sessionBasket.ts`](../server/services/sessionBasket.ts) | The basket's rules (quantity limits, totals in pence), kept in the session. Used only by `BasketService` |
| [`server/routes/basket.ts`](../server/routes/basket.ts) | `POST /canteen/basket`: every basket control posts here. Validated and audited |
| [`server/views/components/basket-control.njk`](../server/views/components/basket-control.njk) | `basketControl()`: Add to basket, or − quantity +. In review mode, also Remove |
| [`server/views/components/basket-rows.njk`](../server/views/components/basket-rows.njk) | `basketRows()`: a table of the basket's products, with review mode controls and line totals |
| [`server/views/components/basket-summary-card.njk`](../server/views/components/basket-summary-card.njk) | `basketSummaryCard()`: the basket's item count and total |
| [`assets/js/basketControls.ts`](../assets/js/basketControls.ts) | The enhancement: sends changes without reloading the page. Started in `assets/js/index.ts`, so it runs on every page |

## How it works

Every control is a real HTML form. It sends only **which product** and **what change**:

| Field | Example | Notes |
|---|---|---|
| `variantId` | `variant_1st-class-stamp` | The product's variant |
| `handle` | `1st-class-stamp` | The product's handle (from its URL), so the server can look it up |
| `change` | `add`, `increase`, `decrease` or `remove` | The button pressed |
| `returnTo` | `/canteen?category=batteries&page=2` | The page to go back to |
| `mode` | `review` | Only in review mode |
| `_csrf` | | Added by the component |

The server looks up the product's title and price in the product catalogue the first time it's added. It never trusts a
title or price from the browser.

```mermaid
sequenceDiagram
  participant Browser
  participant Route as POST /canteen/basket
  participant Basket as BasketService
  participant Catalogue as ProductCatalogueService

  Browser->>Route: variantId, handle, change, returnTo
  Route->>Route: validate (400 if invalid), audit EDIT_BASKET_ITEM attempt
  Route->>Basket: changeQuantity(req.session, change)
  Basket->>Catalogue: getProduct(handle), only if not already in the basket
  Catalogue-->>Basket: title and price (or not found: 400)
  Basket-->>Route: new quantity, line total, basket summary
  alt Without JavaScript
    Route-->>Browser: 303 redirect to returnTo#basket-control-{variantId}
  else With JavaScript (Accept: application/json)
    Route-->>Browser: JSON with the control's new HTML
    Browser->>Browser: replace the control, update totals, announce to screen readers
  end
```

**Without JavaScript:** the browser posts the form and the server redirects back to the same place on the page.

**With JavaScript:** `basketControls.ts` catches the form's submit and sends the same fields with `fetch`, asking for
JSON. It then:

1. replaces the control with the HTML the server returns
2. updates every `data-basket-label` and `data-basket-total` on the page
3. in review mode, updates the row's `data-basket-line-total`, or removes the row if the product was removed
4. tells screen readers what changed, using `data-basket-status`
5. keeps keyboard focus on the control

Changes are sent **one at a time, in order**, so quick clicks on different products aren't lost. If the request fails,
or the server rejects it, the form is submitted normally, so the change is never lost and never made twice.

## Recipe 1: add a basket control to a page

For any page that lists products, e.g. the Canteen home page or a product's page.

**1. The handler.** Add `BasketService` to the handler's constructor (it's in `Services`, so pass it in
`server/routes/index.ts`), and register the page with `route()` so it's audited.

```ts
GET = async (req: Request, res: Response) => {
  // Products need variantId, handle and title, e.g. ProductCard from ProductCatalogueService
  const products = await this.basketService.withQuantities(req.session, catalogueProducts)

  return res.render('pages/my-page', {
    products,
    basket: await this.basketService.getSummary(req.session),
    // Where the basket controls go back to after a change: this page, with its query string
    returnTo: req.originalUrl,
  })
}
```

**2. The template.** `csrfToken` is available in every template.

```njk
{% from "../components/basket-control.njk" import basketControl %}
{% from "../components/basket-summary-card.njk" import basketSummaryCard %}

{{ basketSummaryCard(basket) }}

{# Read out by screen readers when the basket changes. Once per page #}
<p class="govuk-visually-hidden" aria-live="polite" data-basket-status></p>

{% for product in products %}
  <h2>{{ product.title }}</h2>
  {% if product.variantId %}
    {{ basketControl(product, csrfToken, returnTo) }}
  {% endif %}
{% endfor %}
```

**3. Tests.** See [Testing](#testing). That's all: no new route, no JavaScript, no audit code.

## Recipe 2: review the basket, e.g. checkout

For pages that show what's in the basket and let the prisoner change it.

```ts
return res.render('pages/checkout', {
  rows: await this.basketService.getRows(req.session),
  basket: await this.basketService.getSummary(req.session),
  returnTo: req.originalUrl,
})
```

```njk
{% from "../components/basket-rows.njk" import basketRows %}

{{ basketRows(rows, csrfToken, returnTo) }}
<p class="govuk-visually-hidden" aria-live="polite" data-basket-status></p>
```

In review mode:

- − is disabled at 1, so a product can only be removed with **Remove**
- **Remove** removes the product, whatever its quantity
- without JavaScript, the page reloads without the product
- with JavaScript, the row is removed and focus moves to the next row. When the last row goes, the page reloads to
  show its empty basket
- with no rows, `basketRows()` shows "Your basket is empty."

**Changing the layout**, e.g. to match a design with images: change `basket-rows.njk` itself, so every page that
reviews the basket gets the change. Keep `data-basket-row` on each row and `data-basket-line-total` on the row's
total, as the JavaScript uses them. If the row needs more product data, e.g. an image, add it to `BasketLine` in
`sessionBasket.ts` (set it in `BasketService.findProduct`) and to `BasketRow` in `getRows()`.

**Anything else on the page that shows the basket total**, e.g. "Spends after order", is only updated without a reload
if it uses `data-basket-total` or `data-basket-label`. Otherwise, work it out on the server. It's updated when the page
reloads.

## Reference

### `basketControl(product, csrfToken, returnTo, options)`

| Parameter | Required | What it is |
|---|---|---|
| `product.variantId` | Yes | The product's variant id. Also the control's id: `basket-control-{variantId}` |
| `product.handle` | Yes | The product's handle |
| `product.title` | Yes | For screen readers, e.g. "Add one more 1st Class Stamp" |
| `product.quantity` | Yes | From `withQuantities()` or `getRows()`. 0 shows Add to basket |
| `product.atMaxQuantity` | Yes | From `withQuantities()` or `getRows()`. Disables + |
| `csrfToken` | Yes | Pass the template's `csrfToken` |
| `returnTo` | Yes | The page's own URL. Must be a Canteen page (under `/canteen`), or it returns to `/canteen` |
| `options.review` | No | `true` for review mode: − stops at 1, plus Remove. Nothing is shown at quantity 0 |

### `BasketService`

All methods are async, so callers don't change when the basket moves to the API. `store` is `req.session`.

| Method | Returns | Use it for |
|---|---|---|
| `getSummary(store)` | `{ itemCount, totalPence, total: '1.26', label: 'Basket total (2 items)' }` | `basketSummaryCard()` |
| `withQuantities(store, products)` | Each product with `quantity` and `atMaxQuantity` | `basketControl()` on product lists |
| `getRows(store)` | Each basket line with `href`, `unitPrice: '£0.63'`, `lineTotal: '£1.26'`, `quantity`... | `basketRows()` |
| `changeQuantity(store, { prisonId, handle, variantId, action })` | The new quantity, line total and summary, or `undefined` if the product isn't in the catalogue | Only `POST /canteen/basket` |

### The endpoint: `POST /canteen/basket`

| Request | Response |
|---|---|
| A form post (no JavaScript) | `303` redirect to `returnTo#basket-control-{variantId}`. In review mode, without the `#...` when the product was removed |
| With `Accept: application/json` | `200` with `{ html, quantity, title, lineTotal, basket: { itemCount, totalPence, total, label } }` |
| Invalid fields, e.g. an unknown `change` | `400 Invalid basket change` |
| A product or variant the catalogue doesn't have | `400 Unknown product` |

Each request is audited as `EDIT_BASKET_ITEM_ATTEMPT`, then `_SUCCESS` with the old and new quantity, or `_FAILURE`.

### Limits

| Rule | Value | Where |
|---|---|---|
| Maximum quantity of one product | 99 (`MAX_QUANTITY`) | `sessionBasket.ts`. + is disabled at it |
| Maximum different products | 100 (`MAX_PRODUCTS`) | `sessionBasket.ts` |
| `add` on a product already in the basket | Changes nothing, e.g. from a stale page | `sessionBasket.ts` |

These are sanity limits. Real purchase limits come from the purchase policy later.

### Hooks the JavaScript uses

| Attribute | On | Set by |
|---|---|---|
| `data-module="app-basket-control"` | Each control's form | `basketControl()` |
| `data-basket-action` | Each button: `add`, `increase`, `decrease`, `remove` | `basketControl()` |
| `data-basket-review` | A review mode control's form | `basketControl()` |
| `data-basket-label`, `data-basket-total` | The basket's item count label and total | `basketSummaryCard()` |
| `data-basket-row`, `data-basket-line-total` | A review row, and its total | `basketRows()` |
| `data-basket-status` | The page's hidden `aria-live` paragraph | **Your page** |

## Testing

**Route tests** (supertest): post what the form posts, with an agent so the session is kept.

```ts
const agent = request.agent(app)
await agent
  .post('/canteen/basket')
  .type('form')
  .send({ variantId: 'variant_1st-class-stamp', handle: '1st-class-stamp', change: 'add', returnTo: '/canteen/my-page' })
  .expect(303)

const html = (await agent.get('/canteen/my-page')).text
expect(html).toContain('Basket total (1 item)')
```

`appWithAllRoutes()` builds a `BasketService` from the `productCatalogueService` you give it. Use the API mocks, so
the products match dev:

```ts
productCatalogueService: new ProductCatalogueService({
  getProductCategories: digitalCanteenApiMocks.getProductCategories.mock,
  getProducts: digitalCanteenApiMocks.getProducts.mock,
  getProduct: digitalCanteenApiMocks.getProduct.mock,
}),
```

**Playwright:** test the page with JavaScript on and off. Without JavaScript, every click reloads the page.

```ts
test.describe('My page without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('the basket controls work as forms', async ({ page }) => {
    // ...click Add to basket, then check the URL, the quantity and the basket total
  })
})
```

Examples:

- [`server/routes/basket.test.ts`](../server/routes/basket.test.ts)
- [`integration_tests/specs/basketQuantity.spec.ts`](../integration_tests/specs/basketQuantity.spec.ts)
- [`integration_tests/specs/productDetailsPage.spec.ts`](../integration_tests/specs/productDetailsPage.spec.ts)

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| `400 Invalid basket change` | A missing or invalid field: the product passed to `basketControl()` has no `handle` or `variantId` |
| `400 Unknown product` | The catalogue doesn't have that `handle`, or the `variantId` isn't that product's |
| The user is signed out after a click | No CSRF token, which is a `403`, and the app signs the user out on a `403`: pass `csrfToken` to `basketControl()` |
| The page reloads on every click, even with JavaScript | The script isn't on the page (check `assets/js/index.ts` runs), or the form has lost `data-module="app-basket-control"` |
| The control changes, but a total on the page doesn't | That total doesn't use `data-basket-total` or `data-basket-label` |
| Screen readers say nothing | The page has no `data-basket-status` paragraph |
| After a change, the page goes to `/canteen`, not back to the page | `returnTo` isn't a Canteen page (under `/canteen`) |
| Remove doesn't remove the row with JavaScript | The control isn't inside a `data-basket-row` element: the page reloads instead |

## Known limitations

- **Prices:** a product keeps the price it was added at, until the basket moves to the API.
- **A full basket** (100 different products): Add to basket silently does nothing.
- **Product data:** until the API has `GET /api/products/{handle}` (`realEndpointReady: false` in
  `server/data/mocks/digitalCanteenApiMocks.ts`), product pages and adding to the basket only work where the mocks are
  used (locally, dev and test).

## Moving to the basket API

Only `BasketService` should change. Pages, templates, the endpoint and the JavaScript stay the same.

1. Keep the method signatures. They're already async.
2. Replace `sessionBasket.ts` calls with the API client, e.g. `addLineItems` and `removeLineItemFromBasket`.
3. Keep the basket's id in the session, and each line's `lineItemId` (already in `BasketLine`), which the API needs to
   change a line.
4. Use the API's prices and totals.
5. Run the tests: the route and Playwright tests describe what the pages must still do.

## Review checklist

When reviewing a page that shows or changes the basket:

- [ ] It uses `BasketService`, not `req.session.basket` or `sessionBasket.ts`
- [ ] Every add, +, − and Remove is a `basketControl()` or `basketRows()`
- [ ] No `type="button"` basket controls, no basket links, no page-specific basket JavaScript
- [ ] No title, price or quantity in a form
- [ ] `returnTo` is the page's own URL
- [ ] The page has a `data-basket-status` paragraph
- [ ] The page is registered with `route()`, so it's audited
- [ ] Totals come from `basketSummaryCard()`, `basketRows()` or the server, never the template
- [ ] Route tests post `{ variantId, handle, change }`. A Playwright test runs with JavaScript off

A quick search for code that doesn't follow the pattern:

```sh
grep -rn 'type="button"\|basket-data\|/basket/remove\|quantity-btn\|session\.basket' server/views server/routes
```
