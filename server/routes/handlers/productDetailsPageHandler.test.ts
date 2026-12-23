import type { Express } from 'express'
import request from 'supertest'
import { appWithAllRoutes, user } from '../testutils/appSetup'
import AuditService, { AuditAction, AuditOutcome, Page } from '../../services/auditService'
import TelemetryService from '../../services/telemetryService'
import ProductCatalogueService from '../../services/productCatalogueService'
import digitalCanteenApiMocks from '../../data/mocks/digitalCanteenApiMocks'
import { HmppsUser } from '../../interfaces/hmppsUser'

jest.mock('../../services/auditService')
jest.mock('../../services/telemetryService')

const auditService = new AuditService(null) as jest.Mocked<AuditService>
const prisonerUser = { ...user, displayName: 'John Smith' } as HmppsUser

let app: Express

beforeEach(() => {
  app = appWithAllRoutes({
    services: {
      auditService,
      telemetryService: new TelemetryService() as jest.Mocked<TelemetryService>,
      // The mock API's catalogue, so the tests use the same products as dev
      productCatalogueService: new ProductCatalogueService({
        getPrisonProducts: digitalCanteenApiMocks.getPrisonProducts.mock,
        getProduct: digitalCanteenApiMocks.getProduct.mock,
      }),
    },
    userSupplier: () => prisonerUser,
  })
})

afterEach(() => {
  jest.resetAllMocks()
})

const PAGE = '/canteen/product/prod_01M9WJNAFV6306QJT1DK9XM24C'
const FOOD_ITEM_PAGE = '/canteen/product/prod_01M9WJNAFXTC2Z9K87Z0DT3ZP2'
const firstClass = { variantId: 'variant_01M9WJNB3Q4SVVVGH9B7049JCF', productId: 'prod_01M9WJNAFV6306QJT1DK9XM24C' }

describe('GET /canteen/product/:id', () => {
  it('shows the product from the catalogue: its title, description, price, allergens and image', async () => {
    const res = await request(app).get(PAGE).expect(200)

    expect(res.text).toContain('John Smith&#39;s Canteen')
    expect(res.text).toMatch(/govuk-breadcrumbs__list-item[^>]*>\s*1st Class Stamp/)
    expect(res.text).toMatch(/<h2[^>]*>\s*1st Class Stamp\s*<\/h2>/)
    expect(res.text).toContain('£1.70')
    expect(res.text).toContain('src="/assets/images/products/placeholder.svg"')
  })

  it('show the product details for food items', async () => {
    const res = await request(app).get(FOOD_ITEM_PAGE).expect(200)
    expect(res.text).toContain('John Smith&#39;s Canteen')
    expect(res.text).toMatch(/<h2[^>]*>\s*Tetley Tea Original 80s/)
    expect(res.text).toContain('£3.35')
    expect(res.text).toContain('src="/assets/images/products/placeholder.svg"')
    expect(res.text).toContain(
      'Carbonated Water, Sugar, Citric Acid, Natural Flavourings, Preservative (Potassium Sorbate), Colour (Caramel).',
    )
    expect(res.text).toContain('No allergens')
    expect(res.text).toContain('Quick nutrition guide')
    expect(res.text).toContain('Per 100g – typical values')
    expect(res.text).toContain('Energy')
    expect(res.text).toContain('650kJ')
    expect(res.text).toContain('Fat')
    expect(res.text).toContain('8g')
    expect(res.text).toContain('Of which saturates')
    expect(res.text).toContain('2g')
    expect(res.text).toContain('Carbohydrate')
    expect(res.text).toContain('45g')
    expect(res.text).toContain('Of which sugars')
    expect(res.text).toContain('15g')
    expect(res.text).toContain('Protein')
    expect(res.text).toContain('10g')
  })

  it('shows the standard basket control, which returns to this page, and the basket total', async () => {
    const res = await request(app).get(PAGE).expect(200)

    expect(res.text).toContain('id="basket-control-variant_01M9WJNB3Q4SVVVGH9B7049JCF"')
    expect(res.text).toContain('name="productId" value="prod_01M9WJNAFV6306QJT1DK9XM24C"')
    expect(res.text).toContain(`name="returnTo" value="${PAGE}"`)
    expect(res.text).toContain('data-basket-action="add"')
    expect(res.text).toContain('Basket total (0 items)')
    expect(res.text).not.toContain('updateProductQuantity')
  })

  it("shows the product's quantity and the basket total after it's added, without JavaScript", async () => {
    const agent = request.agent(app)
    await agent
      .post('/canteen/basket')
      .type('form')
      .send({ ...firstClass, change: 'add', returnTo: PAGE })
      .expect(303)
      .expect('Location', `${PAGE}#basket-control-variant_01M9WJNB3Q4SVVVGH9B7049JCF`)

    const res = await agent.get(PAGE).expect(200)

    expect(res.text).toMatch(/data-qa="product-quantity">\s*1/)
    expect(res.text).toContain('Basket total (1 item)')
    expect(res.text).toContain('£ 1.70')
  })

  it("is a 404 for a product the prison doesn't sell", async () => {
    await request(app).get('/canteen/product/not-a-product').expect(404)

    expect(auditService.logEvent).toHaveBeenCalledWith(
      AuditAction.VIEW,
      Page.PRODUCT_DETAILS_PAGE,
      AuditOutcome.FAILURE,
      expect.anything(),
      expect.anything(),
    )
  })
})
