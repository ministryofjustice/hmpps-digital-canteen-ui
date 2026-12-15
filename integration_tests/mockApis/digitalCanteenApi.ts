import { Response, SuperAgentRequest } from 'superagent'
import { stubFor } from './wiremock'
import catalogueData from '../../server/data/mocks/data/catalogue.json'

const digitalCanteenApi = {
  stubPing: (httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPattern: '/digitalCanteenApi/health/ping',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: { status: httpStatus === 200 ? 'UP' : 'DOWN' },
      },
    }),

  stubCreateCart: (cartId = 'TEST_CART_ID', httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPattern: '/digitalCanteenApi/api/carts',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          cart: { id: cartId },
        },
      },
    }),

  stubAddLineItem: (httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPattern: '/digitalCanteenApi/api/add-line-item/.*',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          cart: { id: 'TEST_CART_ID' },
        },
      },
    }),

  stubGetBalances: (prisonerNumber: string, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPattern: `/digitalCanteenApi/api/prisoner-balance/${prisonerNumber}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          spendsPence: 10000,
          cashPence: 0,
          savingsPence: 0,
          damageObligationsPence: 0,
          currency: 'GBP',
        },
      },
    }),

  stubGetPrisonProducts: (
    prisonId: string,
    { category, offset = 0 }: { category?: string; offset?: number } = {},
    httpStatus = 200,
  ): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/digitalCanteenApi/api/prison-products/${prisonId}`,
        queryParameters: {
          offset: { equalTo: offset.toString() },
          category: category ? { equalTo: category } : { absent: true },
        },
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: prisonProductsPage(prisonId, { category, offset }),
      },
    }),

  // Every page and category of the prison's products that the specs visit
  stubPrisonCatalogue: (prisonId: string): Promise<Response[]> =>
    Promise.all([
      digitalCanteenApi.stubGetPrisonProducts(prisonId),
      digitalCanteenApi.stubGetPrisonProducts(prisonId, { offset: 12 }),
      ...prisonProductCategories.map(({ name }) =>
        digitalCanteenApi.stubGetPrisonProducts(prisonId, { category: name }),
      ),
    ]),
}

export default digitalCanteenApi

// Three categories of the app's mock catalogue
const STUBBED_CATEGORIES = ['BATTERIES', 'HOT DRINKS - TEA', 'STAMPS']

const prisonProducts = catalogueData.categories
  .filter(category => STUBBED_CATEGORIES.includes(category.name))
  .flatMap(category =>
    category.products.map(({ id, variantId, title, description, price, allergens }) => ({
      id,
      title,
      description,
      thumbnail: '/assets/images/products/placeholder.svg',
      selectionCategory: category.name,
      allergens,
      variantId,
      price,
      currencyCode: 'gbp',
    })),
  )
  .sort((a, b) => a.title.localeCompare(b.title, 'en'))

const prisonProductCategories = STUBBED_CATEGORIES.map(name => ({
  name,
  count: prisonProducts.filter(product => product.selectionCategory === name).length,
}))

// A page of 12 of the prison's products
const prisonProductsPage = (prisonId: string, { category, offset }: { category?: string; offset: number }) => {
  const products = prisonProducts.filter(product => !category || product.selectionCategory === category)
  return {
    products: products.slice(offset, offset + 12),
    categories: prisonProductCategories,
    count: products.length,
    limit: 12,
    offset,
    prison: prisonId,
  }
}
