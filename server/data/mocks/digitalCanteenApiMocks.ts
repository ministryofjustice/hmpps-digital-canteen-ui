import type { RestClient } from '@ministryofjustice/hmpps-rest-client'
import type DigitalCanteenApiClient from '../digitalCanteenApiClient'

import catalogueData from './data/catalogue.json'
import basketData from './data/basket.json'
import { PrisonProduct, PrisonProductsResponse, Product, ProductResponse } from '../../model/medusa.product.model'
import { GetBasketResponse } from '../../model/medusa.basket.model'
import { BalanceResponse } from '../../model/canteen.model'

/*
 * A mock of every Digital Canteen API endpoint the UI calls, matching the real API's responses.
 *
 * The rule: every endpoint has a mock. For a UI-only ticket, add the mock with realEndpointReady: false. For an
 * integration ticket, check the mock exists and matches the real endpoint, then set realEndpointReady: true.
 *
 * Which is used, the mock or the real endpoint, is decided by withMocks: see server/data/mocks/README.md
 */

// One per endpoint: the client's own public methods, not the HTTP helpers (get, post...) it inherits from RestClient
type ApiMethods = {
  [Name in Exclude<keyof DigitalCanteenApiClient, keyof RestClient>]: DigitalCanteenApiClient[Name]
}

interface EndpointMock<Method> {
  // false: the real API doesn't have this endpoint yet, so the mock is used everywhere except preprod and prod.
  // Set to true in the integration ticket, once the real endpoint is in dev
  realEndpointReady: boolean
  // The same signature as the real method, so the mock must match the real API's types
  mock: Method
}

type ApiMocks = { [Name in keyof ApiMethods]: EndpointMock<ApiMethods[Name]> }

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

// A category's selection category, as in product metadata, e.g. 'hot-drinks' is 'HOT_DRINKS'
const selectionCategoryOf = (handle: string) => handle.toUpperCase().replace(/-/g, '_')

// The catalogue as the API returns it, sorted by title: each product as the prison products list returns it, and as
// getProduct returns it, with the same id, variant and price. Categories are sorted by name
const catalogue = (() => {
  const entries = catalogueData.categories
    .flatMap(category =>
      category.products.map(({ title, price, allergens }) => {
        const slug = slugify(title)
        const listed: PrisonProduct = {
          id: `prod_${slug}`,
          title,
          description: title,
          thumbnail: '/assets/images/products/placeholder.svg',
          selectionCategory: selectionCategoryOf(category.handle),
          allergens,
          variantId: `variant_${slug}`,
          price,
          currencyCode: 'gbp',
        }
        const product: Product = {
          id: listed.id,
          title,
          description: title,
          thumbnail: listed.thumbnail,
          metadata: { allergens },
          variants: [{ id: listed.variantId, calculatedPrice: { calculatedAmount: price, currencyCode: 'gbp' } }],
        }
        return { listed, product }
      }),
    )
    .sort((a, b) => a.listed.title.localeCompare(b.listed.title, 'en'))

  const categories = catalogueData.categories
    .map(category => ({ name: selectionCategoryOf(category.handle), count: category.products.length }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))

  return { products: entries.map(entry => entry.listed), byId: entries.map(entry => entry.product), categories }
})()

const basket: GetBasketResponse = basketData

// A copy of the mock data, as a real API returns new data on every call, so a caller can't change it for later calls
const copy = <T>(data: T): T => structuredClone(data)

const digitalCanteenApiMocks: ApiMocks = {
  // Product catalogue

  getPrisonProducts: {
    realEndpointReady: true,
    mock: async ({ category, limit, offset }): Promise<PrisonProductsResponse> => {
      const products = catalogue.products.filter(product => !category || product.selectionCategory === category)
      return {
        products: copy(products.slice(offset, offset + limit)),
        categories: copy(catalogue.categories),
        count: products.length,
        limit,
        offset,
      }
    },
  },

  // CRC-1071 is UI only: the proposed endpoint for the product details page, and for the basket's prices
  getProduct: {
    realEndpointReady: false,
    mock: async ({ productId }): Promise<ProductResponse> => {
      const product = catalogue.byId.find(p => p.id === productId)
      if (!product) {
        console.log('HEERRREEEEEEE')
        // As the real client throws for a 404
        throw Object.assign(new Error('Not Found'), { responseStatus: 404 })
      }
      return { product: copy(product) }
    },
  },

  // Customer and basket

  createMedusaUser: {
    realEndpointReady: true,
    mock: async () => ({ status: 'success' }),
  },

  retrieveCurrentBasket: {
    realEndpointReady: true,
    mock: async () => copy(basket),
  },

  addLineItems: {
    realEndpointReady: true,
    mock: async () => ({ cartId: basket.cartId }),
  },

  removeLineItemFromBasket: {
    realEndpointReady: true,
    mock: async ({ metadata }) => ({ cartId: metadata.cartId }),
  },

  removeBasket: {
    realEndpointReady: true,
    mock: async () => ({ status: 'success' }),
  },

  // Prisoner

  retrievePrisonerBalances: {
    realEndpointReady: true,
    mock: async (): Promise<BalanceResponse> => ({
      spendsPence: 3000,
      cashPence: 1250,
      savingsPence: 5000,
      damageObligationsPence: 0,
      currency: 'GBP',
    }),
  },
}

export default digitalCanteenApiMocks
