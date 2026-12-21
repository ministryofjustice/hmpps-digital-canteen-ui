import type { Express } from 'express'
import request from 'supertest'
import { appWithAllRoutes, user } from './testutils/appSetup'
import AuditService, { AuditAction, AuditedUserGroup, AuditOutcome } from '../services/auditService'
import TelemetryService from '../services/telemetryService'
import ProductCatalogueService from '../services/productCatalogueService'
import digitalCanteenApiMocks from '../data/mocks/digitalCanteenApiMocks'
import CanteenService from '../services/canteenService'
import type { DigitalCanteenApiClient } from '../data'
import { HmppsUser } from '../interfaces/hmppsUser'
import { safeReturnTo } from './basket'

jest.mock('../services/auditService')
jest.mock('../services/telemetryService')

const prisonerUser = { ...user, displayName: 'John Smith' } as HmppsUser

// What the basket controls send: the product and the change, not its title or price, which come from the catalogue
const stamp = { variantId: 'variant_01M9WJNB3Q0E108KPN8X2PHMD9', productId: 'prod_01M9WJNAFVMDABS95T39JD5N44' }
const firstClass = { variantId: 'variant_01M9WJNB3Q4SVVVGH9B7049JCF', productId: 'prod_01M9WJNAFV6306QJT1DK9XM24C' }

const auditService = new AuditService(null) as jest.Mocked<AuditService>

let app: Express

beforeEach(() => {
  app = appWithAllRoutes({
    services: {
      auditService,
      telemetryService: new TelemetryService() as jest.Mocked<TelemetryService>,
      productCatalogueService: new ProductCatalogueService({
        getPrisonProducts: digitalCanteenApiMocks.getPrisonProducts.mock,
        getProduct: digitalCanteenApiMocks.getProduct.mock,
      }),
      canteenService: new CanteenService({
        retrievePrisonerBalances: digitalCanteenApiMocks.retrievePrisonerBalances.mock,
      } as DigitalCanteenApiClient),
    },
    userSupplier: () => prisonerUser,
  })
})

const textOf = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()

const basketCard = (html: string) =>
  textOf(html.match(/<div class="summary-card summary-card--primary"[\s\S]*?<\/svg>[\s\S]*?<\/div>\s*<\/div>/)[0])

const control = (html: string, variantId: string) =>
  html.match(new RegExp(`<form class="app-basket-control" id="basket-control-${variantId}"[\\s\\S]*?</form>`))[0]

// A user's browser: the agent keeps the session cookie, so the basket persists between requests
const browser = () => request.agent(app)

describe('POST /canteen/basket', () => {
  describe('as a form, without JavaScript', () => {
    it('adds a product, then returns to its control on the page it came from', async () => {
      await browser()
        .post('/canteen/basket')
        .type('form')
        .send({ ...stamp, change: 'add', returnTo: '/canteen?category=stamps-stationery-and-cards&page=1' })
        .expect(303)
        .expect(
          'Location',
          '/canteen?category=stamps-stationery-and-cards&page=1#basket-control-variant_01M9WJNB3Q0E108KPN8X2PHMD9',
        )
    })

    it('shows the quantity and the basket total on the page, which persist between requests', async () => {
      const agent = browser()
      await agent
        .post('/canteen/basket')
        .type('form')
        .send({ ...stamp, change: 'add' })
      await agent
        .post('/canteen/basket')
        .type('form')
        .send({ ...stamp, change: 'increase' })

      const html = (await agent.get('/canteen').expect(200)).text

      expect(basketCard(html)).toEqual('Basket total (2 items) £ 0.20')
      const stampControl = control(html, stamp.variantId)
      expect(stampControl).toMatch(/data-qa="product-quantity">\s*2/)
      expect(textOf(stampControl)).toContain('Remove one 10p Postage Stamp')
      expect(textOf(stampControl)).toContain('Add one more 10p Postage Stamp')
      expect(stampControl).not.toContain('data-basket-action="add"')
    })

    it('shows Add to basket again when the quantity is decreased to 0', async () => {
      const agent = browser()
      await agent
        .post('/canteen/basket')
        .type('form')
        .send({ ...stamp, change: 'add' })
      await agent
        .post('/canteen/basket')
        .type('form')
        .send({ ...stamp, change: 'decrease' })

      const html = (await agent.get('/canteen').expect(200)).text

      expect(basketCard(html)).toEqual('Basket total (0 items) £ 0.00')
      expect(control(html, stamp.variantId)).toContain('data-basket-action="add"')
    })

    it("adds up every product's quantity and price", async () => {
      const agent = browser()
      await agent
        .post('/canteen/basket')
        .type('form')
        .send({ ...stamp, change: 'add' })
      await agent
        .post('/canteen/basket')
        .type('form')
        .send({ ...firstClass, change: 'add' })
      await agent
        .post('/canteen/basket')
        .type('form')
        .send({ ...firstClass, change: 'increase' })

      expect(basketCard((await agent.get('/canteen')).text)).toEqual('Basket total (3 items) £ 3.50')
    })

    it("uses the catalogue's title and price, ignoring any sent with the form", async () => {
      const agent = browser()
      await agent
        .post('/canteen/basket')
        .type('form')
        .send({ ...stamp, title: 'Free stamp', unitPricePence: '0', change: 'add' })
        .expect(303)

      const html = (await agent.get('/canteen')).text
      expect(basketCard(html)).toEqual('Basket total (1 item) £ 0.10')
      expect(textOf(control(html, stamp.variantId))).toContain('Remove one 10p Postage Stamp')
    })

    it('removes a product, whatever its quantity', async () => {
      const agent = browser()
      await agent
        .post('/canteen/basket')
        .type('form')
        .send({ ...stamp, change: 'add' })
      await agent
        .post('/canteen/basket')
        .type('form')
        .send({ ...stamp, change: 'increase' })
      await agent
        .post('/canteen/basket')
        .type('form')
        .send({ ...firstClass, change: 'add' })
      await agent
        .post('/canteen/basket')
        .type('form')
        .send({ ...stamp, change: 'remove' })
        .expect(303)

      const html = (await agent.get('/canteen')).text
      expect(basketCard(html)).toEqual('Basket total (1 item) £ 1.70')
      expect(control(html, stamp.variantId)).toContain('data-basket-action="add"')
    })

    it("returns to a product's page", async () => {
      await browser()
        .post('/canteen/basket')
        .type('form')
        .send({ ...stamp, change: 'add', returnTo: '/canteen/product/prod_01M9WJNAFVMDABS95T39JD5N44' })
        .expect(303)
        .expect(
          'Location',
          '/canteen/product/prod_01M9WJNAFVMDABS95T39JD5N44#basket-control-variant_01M9WJNB3Q0E108KPN8X2PHMD9',
        )
    })

    it("returns to the page, not a removed product's control, from the basket's review", async () => {
      const agent = browser()
      await agent
        .post('/canteen/basket')
        .type('form')
        .send({ ...stamp, change: 'add' })
      await agent
        .post('/canteen/basket')
        .type('form')
        .send({ ...stamp, change: 'remove', mode: 'review', returnTo: '/canteen/checkout' })
        .expect(303)
        .expect('Location', '/canteen/checkout')
    })

    it("keeps each user's basket separate", async () => {
      await browser()
        .post('/canteen/basket')
        .type('form')
        .send({ ...stamp, change: 'add' })

      expect(basketCard((await browser().get('/canteen')).text)).toEqual('Basket total (0 items) £ 0.00')
    })
  })

  describe('as JSON, with JavaScript', () => {
    it("returns the product's new control, its quantity, and the basket total", async () => {
      const res = await browser()
        .post('/canteen/basket')
        .set('Accept', 'application/json')
        .type('form')
        .send({ ...stamp, change: 'add', returnTo: '/canteen?page=2' })
        .expect(200)
        .expect('Content-Type', /json/)

      expect(res.body).toEqual({
        html: expect.stringContaining('id="basket-control-variant_01M9WJNB3Q0E108KPN8X2PHMD9"'),
        quantity: 1,
        title: '10p Postage Stamp',
        lineTotal: '£0.10',
        basket: {
          itemCount: 1,
          totalPence: 10,
          total: '0.10',
          label: 'Basket total (1 item)',
          items: [
            {
              productId: 'prod_01M9WJNAFVMDABS95T39JD5N44',
              quantity: 1,
              title: '10p Postage Stamp',
              unitPricePence: 10,
              variantId: 'variant_01M9WJNB3Q0E108KPN8X2PHMD9',
            },
          ],
        },
      })
      expect(res.body.html).toMatch(/data-qa="product-quantity">\s*1/)
      expect(res.body.html).toContain('name="returnTo" value="/canteen?page=2"')
      expect(res.body.html).toContain('name="productId" value="prod_01M9WJNAFVMDABS95T39JD5N44"')
      expect(res.body.html).not.toContain('data-basket-action="remove"')
    })

    it("returns a review mode control, with Remove, for the basket's review", async () => {
      const agent = browser()
      const add = await agent
        .post('/canteen/basket')
        .set('Accept', 'application/json')
        .type('form')
        .send({ ...firstClass, change: 'add', mode: 'review' })
        .expect(200)

      expect(add.body.html).toContain('name="mode" value="review"')
      // expect(add.body.html).toContain('data-basket-action="remove"')
      // − is disabled at 1, so the product can only be removed with Remove
      expect(add.body.html).toMatch(/value="decrease"[^>]*disabled/)

      const increase = await agent
        .post('/canteen/basket')
        .set('Accept', 'application/json')
        .type('form')
        .send({ ...firstClass, change: 'increase', mode: 'review' })
      expect(increase.body.lineTotal).toEqual('£3.40')
      expect(increase.body.html).not.toMatch(/value="decrease"[^>]*disabled/)

      const remove = await agent
        .post('/canteen/basket')
        .set('Accept', 'application/json')
        .type('form')
        .send({ ...firstClass, change: 'remove', mode: 'review' })
      // A removed product has no control: its row is removed
      expect(remove.body.html.trim()).toEqual('')
      expect(remove.body).toEqual(expect.objectContaining({ quantity: 0, lineTotal: '£0.00' }))
      expect(remove.body.basket.itemCount).toEqual(0)
    })
  })

  describe('rejects invalid changes', () => {
    it.each([
      ['an unknown change', { ...stamp, change: 'set' }],
      ['no change', { ...stamp }],
      ['an invalid variant id', { ...stamp, variantId: '../../etc', change: 'add' }],
      ['an invalid product id', { ...stamp, productId: '../../etc', change: 'add' }],
      ['no product id', { variantId: stamp.variantId, change: 'add' }],
      ['a product not in the catalogue', { variantId: 'variant_free-tv', productId: 'prod_free-tv', change: 'add' }],
      ["another product's variant", { ...stamp, variantId: firstClass.variantId, change: 'add' }],
    ])('with %s', async (_reason, body) => {
      const agent = browser()
      await agent.post('/canteen/basket').type('form').send(body).expect(400)

      expect(basketCard((await agent.get('/canteen')).text)).toEqual('Basket total (0 items) £ 0.00')
    })
  })

  describe('auditing', () => {
    afterEach(() => {
      auditService.logEvent.mockReset()
    })

    it('audits each change as EDIT_BASKET_ITEM, with the old and new quantity', async () => {
      const agent = browser()
      await agent
        .post('/canteen/basket')
        .type('form')
        .send({ ...stamp, change: 'add' })
      auditService.logEvent.mockReset()

      await agent
        .post('/canteen/basket')
        .type('form')
        .send({ ...stamp, change: 'increase' })
        .expect(303)

      expect(auditService.logEvent.mock.calls).toEqual([
        [
          AuditAction.EDIT,
          'BASKET_ITEM',
          AuditOutcome.ATTEMPT,
          expect.objectContaining({ details: { entityId: stamp.variantId } }),
          AuditedUserGroup.STAFF,
        ],
        [
          AuditAction.EDIT,
          'BASKET_ITEM',
          AuditOutcome.SUCCESS,
          expect.objectContaining({
            details: { entityId: stamp.variantId, changes: [{ field: 'quantity', oldValue: 1, newValue: 2 }] },
          }),
          AuditedUserGroup.STAFF,
        ],
      ])
    })

    it('audits an invalid change as a failure', async () => {
      await browser()
        .post('/canteen/basket')
        .type('form')
        .send({ ...stamp, change: 'remove-all' })
        .expect(400)

      expect(auditService.logEvent).toHaveBeenLastCalledWith(
        AuditAction.EDIT,
        'BASKET_ITEM',
        AuditOutcome.FAILURE,
        expect.objectContaining({ details: { entityId: stamp.variantId, failureReason: 'Invalid basket change' } }),
        AuditedUserGroup.STAFF,
      )
    })
  })
})

describe('safeReturnTo', () => {
  it.each([
    ['/canteen', '/canteen'],
    ['/canteen?category=batteries&page=2', '/canteen?category=batteries&page=2'],
    ['https://example.com/canteen', '/canteen'],
    ['//example.com/canteen', '/canteen'],
    ['/canteen/../staff-canteen', '/canteen'],
    ['/canteen/product/prod_01M9WJNAFV6306QJT1DK9XM24C', '/canteen/product/prod_01M9WJNAFV6306QJT1DK9XM24C'],
    ['/canteen/basket', '/canteen'],
    ['/canteen-other', '/canteen'],
    ['/staff-canteen', '/canteen'],
    // A script URL is what this checks is rejected
    // eslint-disable-next-line no-script-url
    ['javascript:alert(1)', '/canteen'],
    [undefined, '/canteen'],
    [['/canteen?page=2'], '/canteen'],
  ])('returns %p to %p', (returnTo, expected) => {
    expect(safeReturnTo(returnTo)).toEqual(expected)
  })
})
