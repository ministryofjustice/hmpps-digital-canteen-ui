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

// Three of the app's mock catalogue's categories (server/data/mocks/data/catalogue.json), with the same titles, ids,
// prices and allergens, so the basket, which looks products up in the app's mock, agrees with these: 21 products,
// sorted by title as the API returns them
const prisonProducts = (
  [
    ['AA Batteries 4 Pack', 'BATTERIES', 2.5, []],
    ['AAA Batteries 4 Pack', 'BATTERIES', 2.5, []],
    ['Coffee Granules 100g', 'HOT_DRINKS', 3.2, []],
    ['Decaf Coffee Granules 100g', 'HOT_DRINKS', 3.4, []],
    ['Drinking Chocolate 400g', 'HOT_DRINKS', 2.5, ['milk']],
    ['Green Tea 20 Bags', 'HOT_DRINKS', 1.4, []],
    ['Hot Malt Drink 300g', 'HOT_DRINKS', 3.1, ['cereals containing gluten', 'milk']],
    ['Instant Cappuccino Sachets', 'HOT_DRINKS', 2.2, ['milk']],
    ['Peppermint Tea 20 Bags', 'HOT_DRINKS', 1.3, []],
    ['Powdered Milk 400g', 'HOT_DRINKS', 2.8, ['milk']],
    ['Tea Bags 80 Pack', 'HOT_DRINKS', 2.6, []],
    ['Whitener 200g', 'HOT_DRINKS', 1.5, ['milk']],
    ['10p Postage Stamp', 'STAMPS_STATIONERY_AND_CARDS', 0.1, []],
    ['1p Postage Stamp', 'STAMPS_STATIONERY_AND_CARDS', 0.01, []],
    ['1st Class Stamp', 'STAMPS_STATIONERY_AND_CARDS', 0.63, []],
    ['2nd Class Stamp', 'STAMPS_STATIONERY_AND_CARDS', 0.54, []],
    ['A4 Lined Notepad', 'STAMPS_STATIONERY_AND_CARDS', 1.1, []],
    ['Birthday Card', 'STAMPS_STATIONERY_AND_CARDS', 1.5, []],
    ['Black Ballpoint Pens 4 Pack', 'STAMPS_STATIONERY_AND_CARDS', 1.0, []],
    ['Envelopes 20 Pack', 'STAMPS_STATIONERY_AND_CARDS', 0.85, []],
    ['Thank You Card', 'STAMPS_STATIONERY_AND_CARDS', 1.25, []],
  ] as [string, string, number, string[]][]
)
  .map(([title, selectionCategory, price, allergens]) => {
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    return {
      id: `prod_${slug}`,
      title,
      description: title,
      thumbnail: '/assets/images/products/placeholder.svg',
      selectionCategory,
      allergens,
      variantId: `variant_${slug}`,
      price,
      currencyCode: 'gbp',
    }
  })
  .sort((a, b) => a.title.localeCompare(b.title, 'en'))

const prisonProductCategories = [...new Set(prisonProducts.map(product => product.selectionCategory))]
  .sort()
  .map(name => ({ name, count: prisonProducts.filter(product => product.selectionCategory === name).length }))
