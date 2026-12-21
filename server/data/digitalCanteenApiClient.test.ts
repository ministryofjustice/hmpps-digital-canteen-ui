import nock from 'nock'
import type { AuthenticationClient } from '@ministryofjustice/hmpps-auth-clients'
import DigitalCanteenApiClient from './digitalCanteenApiClient'
import config from '../config'

describe('DigitalCanteenApiClient', () => {
  let digitalPinPhoneApiClient: DigitalCanteenApiClient
  let mockAuthenticationClient: jest.Mocked<AuthenticationClient>

  beforeEach(() => {
    mockAuthenticationClient = {
      getToken: jest.fn(),
    } as unknown as jest.Mocked<AuthenticationClient>

    digitalPinPhoneApiClient = new DigitalCanteenApiClient(mockAuthenticationClient)
  })

  afterEach(() => {
    nock.cleanAll()
    jest.resetAllMocks()
  })

  describe('createUser', () => {
    it('should make a POST request to /api/create-medusa-user', async () => {
      const token = 'test-system-token'
      mockAuthenticationClient.getToken.mockResolvedValue(token)

      const metadata = {
        offenderNo: 'A1234BC',
        prisonId: '12345',
      }

      nock(config.apis.digitalCanteenApi.url)
        .post('/api/create-medusa-user', { metadata })
        .matchHeader('authorization', `Bearer ${token}`)
        .reply(200, { status: 'success' })

      const result = await digitalPinPhoneApiClient.createMedusaUser({ metadata })

      expect(nock.isDone()).toBe(true)
      expect(mockAuthenticationClient.getToken).toHaveBeenCalled()
      expect(result).toEqual({ status: 'success' })
    })
  })

  describe('getPrisonProducts', () => {
    const response = { products: [] as never[], categories: [] as never[], count: 0, offset: 12, limit: 12 }

    it("should make a GET request to /api/prison-products/{prisonId} for a page of the prison's products", async () => {
      const token = 'test-system-token'
      mockAuthenticationClient.getToken.mockResolvedValue(token)

      nock(config.apis.digitalCanteenApi.url)
        .get('/api/prison-products/HEI')
        .query({ limit: '12', offset: '12' })
        .matchHeader('authorization', `Bearer ${token}`)
        .reply(200, response)

      const result = await digitalPinPhoneApiClient.getPrisonProducts({ prisonId: 'HEI', limit: 12, offset: 12 })

      expect(nock.isDone()).toBe(true)
      expect(result).toEqual(response)
    })

    it("should request a category's products", async () => {
      mockAuthenticationClient.getToken.mockResolvedValue('test-system-token')

      nock(config.apis.digitalCanteenApi.url)
        .get('/api/prison-products/HEI')
        .query({ category: 'BATTERIES', limit: '12', offset: '0' })
        .reply(200, response)

      await digitalPinPhoneApiClient.getPrisonProducts({ prisonId: 'HEI', category: 'BATTERIES', limit: 12, offset: 0 })

      expect(nock.isDone()).toBe(true)
    })
  })

  describe('getProduct', () => {
    // Skipped until GET /api/products/{productId} implemented
    it.skip('should make a GET request to /api/products/{productId} for one product', async () => {
      mockAuthenticationClient.getToken.mockResolvedValue('test-system-token')
      const response = { product: { id: 'prod_01M9G6KTGC36AZZ5XC3KKH06F5', title: '1st Class Stamp' } }

      nock(config.apis.digitalCanteenApi.url)
        .get('/api/products/prod_01M9G6KTGC36AZZ5XC3KKH06F5')
        .query({ prisonId: 'HEI' })
        .reply(200, response)

      const result = await digitalPinPhoneApiClient.getProduct({
        prisonId: 'HEI',
        productId: 'prod_01M9G6KTGC36AZZ5XC3KKH06F5',
      })

      expect(nock.isDone()).toBe(true)
      expect(result).toEqual(response)
    })
  })
})
