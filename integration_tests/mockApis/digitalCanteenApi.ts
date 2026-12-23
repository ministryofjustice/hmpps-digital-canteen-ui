import { Response, SuperAgentRequest } from 'superagent'
import { stubFor } from './wiremock'
import prisonProducts from './fixtures/prisonProducts.json'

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

  stubGetProducts: (productId: string, { prisonId }: { prisonId?: string } = {}, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPathPattern: `/digitalCanteenApi/api/products/${productId}`,
        queryParameters: {
          prisonId,
        },
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: productDetails(productId),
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

const prisonProductCategories = [
  ...new Set(prisonProducts.map((product: { selectionCategory: string }) => product.selectionCategory)),
]
  .sort()
  .map(name => ({
    name,
    count: prisonProducts.filter((product: { selectionCategory: string }) => product.selectionCategory === name).length,
  }))

// A page of the prison's products, or of one category's products, as the API returns it
const prisonProductsPage = (prisonId: string, { category, offset }: { category?: string; offset: number }) => {
  const products = prisonProducts.filter(
    (product: { selectionCategory: string }) => !category || product.selectionCategory === category,
  )
  return {
    products: products.slice(offset, offset + 12),
    categories: prisonProductCategories,
    count: products.length,
    offset,
    prison: prisonId,
  }
}

const productDetails = (productId: string) => {
  return prisonProducts.find(pr => pr.id === productId)
}
