import type { Express } from 'express'
import request from 'supertest'
import { appWithAllRoutes, user } from './testutils/appSetup'
import AuditService, { AuditAction, AuditedUserGroup, AuditOutcome } from '../services/auditService'
import TelemetryService from '../services/telemetryService'
import ProductCatalogueService from '../services/productCatalogueService'
import digitalCanteenApiMocks from '../data/mocks/digitalCanteenApiMocks'
import { HmppsUser } from '../interfaces/hmppsUser'
import { safeReturnTo } from './basket'

jest.mock('../services/auditService')
jest.mock('../services/telemetryService')

const prisonerUser = { ...user, displayName: 'John Smith' } as HmppsUser

const stamp = { variantId: 'variant_10p-postage-stamp', title: '10p Postage Stamp', unitPricePence: '10' }
const firstClass = { variantId: 'variant_1st-class-stamp', title: '1st Class Stamp', unitPricePence: '63' }

const auditService = new AuditService(null) as jest.Mocked<AuditService>

let app: Express

beforeEach(() => {
  app = appWithAllRoutes({
    services: {
      auditService,
      telemetryService: new TelemetryService() as jest.Mocked<TelemetryService>,
      productCatalogueService: new ProductCatalogueService({
        getProductCategories: digitalCanteenApiMocks.getProductCategories.mock,
        getProducts: digitalCanteenApiMocks.getProducts.mock,
      }),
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
          '/canteen?category=stamps-stationery-and-cards&page=1#basket-control-variant_10p-postage-stamp',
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

      expect(basketCard((await agent.get('/canteen')).text)).toEqual('Basket total (3 items) £ 1.36')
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
        html: expect.stringContaining('id="basket-control-variant_10p-postage-stamp"'),
        quantity: 1,
        title: '10p Postage Stamp',
        basket: { itemCount: 1, totalPence: 10, total: '0.10', label: 'Basket total (1 item)' },
      })
      expect(res.body.html).toMatch(/data-qa="product-quantity">\s*1/)
      expect(res.body.html).toContain('name="returnTo" value="/canteen?page=2"')
    })
  })

  describe('rejects invalid changes', () => {
    it.each([
      ['an unknown change', { ...stamp, change: 'set' }],
      ['no change', { ...stamp }],
      ['an invalid variant id', { ...stamp, variantId: '../../etc', change: 'add' }],
      ['no title', { ...stamp, title: ' ', change: 'add' }],
      ['a title over 200 characters', { ...stamp, title: 'x'.repeat(201), change: 'add' }],
      ['a negative price', { ...stamp, unitPricePence: '-10', change: 'add' }],
      ['a price in pounds', { ...stamp, unitPricePence: '0.10', change: 'add' }],
      ['no price', { variantId: stamp.variantId, title: stamp.title, change: 'add' }],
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
