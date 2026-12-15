import { SuperAgentRequest } from 'superagent'
import { stubFor } from './wiremock'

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

  // GET /api/prison-products/{prisonId}: a page of the prison's products, or of one category's products. Any page
  // or category other than those stubbed is a 404
  stubGetPrisonProducts: (prisonId: string, { category, offset = 0 }: { category?: string; offset?: number } = {}) => {
    const products = prisonProducts.filter(product => !category || product.selectionCategory === category)
    return stubFor({
      request: {
        method: 'GET',
        urlPath: `/digitalCanteenApi/api/prison-products/${prisonId}`,
        queryParameters: {
          offset: { equalTo: offset.toString() },
          ...(category ? { category: { equalTo: category } } : { category: { absent: true } }),
        },
      },
      response: {
        status: 200,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          products: products.slice(offset, offset + 12),
          categories: prisonProductCategories,
          count: products.length,
          limit: 12,
          offset,
          prison: prisonId,
        },
      },
    })
  },

  // Every page and category of the prison's products that the specs visit: both pages of all products, and the first
  // page of each category
  stubPrisonCatalogue: async (prisonId: string) => {
    await digitalCanteenApi.stubGetPrisonProducts(prisonId)
    await digitalCanteenApi.stubGetPrisonProducts(prisonId, { offset: 12 })
    await Promise.all(
      prisonProductCategories.map(({ name }) => digitalCanteenApi.stubGetPrisonProducts(prisonId, { category: name })),
    )
  },

  stubGetLessThan10Contacts: (prisonerNumber: string, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPattern: `/digitalCanteenApi/api/prisoner-contacts/${prisonerNumber}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: smallContactList,
      },
    }),

  stubGetMoreThan10Contacts: (prisonerNumber: string, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPattern: `/digitalCanteenApi/api/prisoner-contacts/${prisonerNumber}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: largeContactList,
      },
    }),

  stubGetNoContacts: (prisonerNumber: string, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPattern: `/digitalCanteenApi/api/prisoner-contacts/${prisonerNumber}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: null,
      },
    }),

  stubCompletePayment: (cartId = 'TEST_CART_ID', httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPattern: `/digitalCanteenApi/api/carts/${cartId}/checkout`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          paymentSuccessful: true,
          orderStatusRecorded: true,
          orderId: 'order_123',
          cartId,
        },
      },
    }),

  stubCompletePaymentFailure: (cartId = 'TEST_CART_ID', httpStatus = 422): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPattern: `/digitalCanteenApi/api/carts/${cartId}/checkout`,
      },
      response: {
        status: httpStatus,
      },
    }),

  stubEvaluate: (decision: 'ALLOW' | 'DENY' = 'ALLOW', httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPattern: '/digitalCanteenApi/api/opa/evaluate',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          result: {
            decision,
            hidden: false,
            creditLimit: 5000,
            maxAvailableCredit: 5000,
            warnings: [],
          },
        },
      },
    }),
}

export default digitalCanteenApi

const smallContactList = [
  {
    prisonerId: 'XYZ',
    id: 162439,
    name: 'John Doe',
    phoneNumber: '07700900351',
    controlStatus: true,
    callAllowed: true,
    legal: true,
    allowMonitor: false,
    alert: true,
    override: true,
    contactType: 'SOCIAL',
    contactTypeDescription: 'Father',
  },
  {
    prisonerId: 'XYZ',
    id: 162440,
    name: 'Jane Smith',
    phoneNumber: '07700900352',
    controlStatus: true,
    callAllowed: true,
    legal: true,
    allowMonitor: false,
    alert: true,
    override: true,
    contactType: 'SOCIAL',
    contactTypeDescription: 'Mother',
  },
  {
    prisonerId: 'XYZ',
    id: 162441,
    name: 'Robert Brown',
    phoneNumber: '07700900353',
    controlStatus: true,
    callAllowed: true,
    legal: false,
    allowMonitor: true,
    alert: false,
    override: false,
    contactType: 'SOCIAL',
    contactTypeDescription: 'Friend',
  },
  {
    prisonerId: 'XYZ',
    id: 162442,
    name: 'Sarah Williams',
    phoneNumber: '07700900354',
    controlStatus: true,
    callAllowed: true,
    legal: true,
    allowMonitor: false,
    alert: true,
    override: true,
    contactType: 'OFFICIAL',
    contactTypeDescription: 'Solicitor',
  },
  {
    prisonerId: 'XYZ',
    id: 162443,
    name: 'Michael Jones',
    phoneNumber: '07700900355',
    controlStatus: true,
    callAllowed: false,
    legal: false,
    allowMonitor: true,
    alert: true,
    override: false,
    contactType: 'SOCIAL',
    contactTypeDescription: 'Brother',
  },
]

const largeContactList = [
  ...smallContactList,
  {
    prisonerId: 'A-BOOKING-ID',
    id: 162444,
    name: 'Alice Green',
    phoneNumber: '07700900356',
    controlStatus: true,
    callAllowed: true,
    legal: true,
    allowMonitor: false,
    alert: true,
    override: true,
    contactType: 'SOCIAL',
    contactTypeDescription: 'Daughter',
  },
  {
    prisonerId: 'A-BOOKING-ID',
    id: 162445,
    name: 'Brian Harris',
    phoneNumber: '07700900357',
    controlStatus: true,
    callAllowed: true,
    legal: true,
    allowMonitor: false,
    alert: true,
    override: true,
    contactType: 'SOCIAL',
    contactTypeDescription: 'Husband',
  },
  {
    prisonerId: 'A-BOOKING-ID',
    id: 162446,
    name: 'Carol Jackson',
    phoneNumber: '07700900358',
    controlStatus: true,
    callAllowed: true,
    legal: true,
    allowMonitor: false,
    alert: true,
    override: true,
    contactType: 'SOCIAL',
    contactTypeDescription: 'Wife',
  },
  {
    prisonerId: 'A-BOOKING-ID',
    id: 162447,
    name: 'Derek King',
    phoneNumber: '07700900359',
    controlStatus: true,
    callAllowed: true,
    legal: true,
    allowMonitor: false,
    alert: true,
    override: true,
    contactType: 'SOCIAL',
    contactTypeDescription: 'Son',
  },
  {
    prisonerId: 'A-BOOKING-ID',
    id: 162448,
    name: 'Eleanor Lewis',
    phoneNumber: '07700900360',
    controlStatus: true,
    callAllowed: true,
    legal: true,
    allowMonitor: false,
    alert: true,
    override: true,
    contactType: 'SOCIAL',
    contactTypeDescription: 'Grandmother',
  },
  {
    prisonerId: 'A-BOOKING-ID',
    id: 162449,
    name: 'Frank Martin',
    phoneNumber: '07700900361',
    controlStatus: true,
    callAllowed: true,
    legal: true,
    allowMonitor: false,
    alert: true,
    override: true,
    contactType: 'SOCIAL',
    contactTypeDescription: 'Cousin',
  },
  {
    prisonerId: 'A-BOOKING-ID',
    id: 162450,
    name: 'Grace Nelson',
    phoneNumber: '07700900362',
    controlStatus: true,
    callAllowed: true,
    legal: false,
    allowMonitor: true,
    alert: false,
    override: false,
    contactType: 'PROFESSIONAL',
    contactTypeDescription: 'Probation Officer',
  },
]

// Three of the app's mock catalogue's categories (server/data/mocks/data/catalogue.json), with the same ids, titles and
// prices, so the basket, which looks products up in the app's mock, agrees with these: 14 products, sorted by title as
// the API returns them. Allergens aren't known yet (null), as in Medusa
const prisonProducts = [
  {
    id: 'prod_01M9WJNAFVVRX3V0QD58E8VTQ9',
    variantId: 'variant_01M9WJNB3S9367A4H0VBCASWWS',
    title: 'Alkaline AA Batteries 5pk',
    description: 'Excelltec AA Batteries',
    selectionCategory: 'BATTERIES',
    price: 1.99,
  },
  {
    id: 'prod_01M9WJNAFVWYP8GAVHW6G2308A',
    variantId: 'variant_01M9WJNB3S3XAMK75R6K5DJPRW',
    title: 'Alkaline AAA Battery 5pk',
    description: 'Excelltec AAA Batteries',
    selectionCategory: 'BATTERIES',
    price: 1.99,
  },
  {
    id: 'prod_01M9WJNAFVXXMVK52WZMY89ZB8',
    variantId: 'variant_01M9WJNB3SZ8CW79D156D32992',
    title: "Duracell AA Battery (4's)",
    description: 'Duracell Plus Power Boost AA',
    selectionCategory: 'BATTERIES',
    price: 5,
  },
  {
    id: 'prod_01M9WJNAFV7T815D4V7ZNKE9EZ',
    variantId: 'variant_01M9WJNB3SMJ57SVW5EAFJ2PMH',
    title: "Duracell AAA Battery (4's)",
    description: 'Duracell Plus Powr Boost AAA',
    selectionCategory: 'BATTERIES',
    price: 5,
  },
  {
    id: 'prod_01M9WJNAFX2E00H8257ZQXM84Q',
    variantId: 'variant_01M9WJNB3X1PFE404JZPX79XEJ',
    title: 'LF FT Camomile Tea 20s',
    description: 'Lichfields FT Camomile Tea',
    selectionCategory: 'HOT DRINKS - TEA',
    price: 1.99,
  },
  {
    id: 'prod_01M9WJNAFXFWQV5MPTHZNYZG78',
    variantId: 'variant_01M9WJNB3X812VK3W3Q2TWMGH6',
    title: 'LF Peppermint Tea 20s',
    description: 'LF Peppermint Tea',
    selectionCategory: 'HOT DRINKS - TEA',
    price: 1.99,
  },
  {
    id: 'prod_01M9WJNAFXA0EMFXP7JSQ57QGW',
    variantId: 'variant_01M9WJNB3XH446TW2VWD4VQWQ2',
    title: 'PG Tips 40s',
    description: 'RCP PG Tips PM175',
    selectionCategory: 'HOT DRINKS - TEA',
    price: 1.75,
  },
  {
    id: 'prod_01M9WJNAFXTC2Z9K87Z0DT3ZP2',
    variantId: 'variant_01M9WJNB3X4TS8TRZDJG0J902K',
    title: 'Tetley Tea Original 80s',
    description: 'Tetley Tea Original 80s',
    selectionCategory: 'HOT DRINKS - TEA',
    price: 3.35,
  },
  {
    id: 'prod_01M9WJNAFXWDV76BA0H9NNWBNP',
    variantId: 'variant_01M9WJNB3XME0KF2QP686Q7SBQ',
    title: 'Yorkshire Tea 40s',
    description: 'Yorkshire Tea Bags PM235',
    selectionCategory: 'HOT DRINKS - TEA',
    price: 2.35,
  },
  {
    id: 'prod_01M9WJNAFVMDABS95T39JD5N44',
    variantId: 'variant_01M9WJNB3Q0E108KPN8X2PHMD9',
    title: '10p Postage Stamp',
    description: '10p Postage Stamp Sheet 25s',
    selectionCategory: 'STAMPS',
    price: 0.1,
  },
  {
    id: 'prod_01M9WJNAFTG8656JNYRYSDSJCP',
    variantId: 'variant_01M9WJNB3QVH6W87FZ7A075GRZ',
    title: '1p Postage Stamp',
    description: '1p Postage Stamp Sheet  25s',
    selectionCategory: 'STAMPS',
    price: 0.01,
  },
  {
    id: 'prod_01M9WJNAFV6306QJT1DK9XM24C',
    variantId: 'variant_01M9WJNB3Q4SVVVGH9B7049JCF',
    title: '1st Class Stamp',
    description: 'RCP 1st class Postage Stamp Sheet 50s',
    selectionCategory: 'STAMPS',
    price: 1.7,
  },
  {
    id: 'prod_01M9WJNAFV283WD70EHRZPPY26',
    variantId: 'variant_01M9WJNB3QEG3519NFG41Z3VS8',
    title: '2nd Class Stamp',
    description: '2nd class Postage Stamp Sheet 50s',
    selectionCategory: 'STAMPS',
    price: 0.87,
  },
  {
    id: 'prod_01M9WJNAFV1TXGDYE79D3XD13T',
    variantId: 'variant_01M9WJNB3Q40HVBRXQ9CES09KB',
    title: 'Large 2nd Class Stamp',
    description: 'Large 2nd Class Stamp Sheet',
    selectionCategory: 'STAMPS',
    price: 1.55,
  },
]
  .map(product => ({
    ...product,
    thumbnail: '/assets/images/products/placeholder.svg',
    allergens: null as string[] | null,
    currencyCode: 'gbp',
  }))
  .sort((a, b) => a.title.localeCompare(b.title, 'en'))

const prisonProductCategories = [...new Set(prisonProducts.map(product => product.selectionCategory))]
  .sort()
  .map(name => ({ name, count: prisonProducts.filter(product => product.selectionCategory === name).length }))
