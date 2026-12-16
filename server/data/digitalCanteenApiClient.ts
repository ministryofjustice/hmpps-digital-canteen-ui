import { RestClient, asSystem } from '@ministryofjustice/hmpps-rest-client'
import type { AuthenticationClient } from '@ministryofjustice/hmpps-auth-clients'
import config from '../config'
import logger from '../../logger'
import { BalanceResponse, CreateMedusaUserRequest } from '../model/canteen.model'
import { PATHS } from '../constants/paths'
import {
  AddLineItemsRequest,
  AddLineItemsResponse,
  GetBasketRequest,
  GetBasketResponse,
  RemoveBasketRequest,
  RemoveLineItemFromBasketRequest,
  RemoveLineItemsResponse,
  StatusResponse,
} from '../model/medusa.basket.model'
import {
  PrisonProductsRequest,
  PrisonProductsResponse,
  ProductRequest,
  ProductResponse,
} from '../model/medusa.product.model'

export default class DigitalCanteenApiClient extends RestClient {
  constructor(authenticationClient: AuthenticationClient) {
    super('Digital Canteen API', config.apis.digitalCanteenApi, logger, authenticationClient)
  }

  async createMedusaUser({ metadata }: CreateMedusaUserRequest): Promise<StatusResponse> {
    return this.post(
      {
        path: PATHS.CREATE_MEDUSA_USER,
        data: { metadata },
      },
      asSystem(),
    )
  }

  async retrieveCurrentBasket({ metadata }: GetBasketRequest): Promise<GetBasketResponse> {
    return this.post(
      {
        path: PATHS.RETRIEVE_CURRENT_BASKET,
        data: { metadata },
      },
      asSystem(),
    )
  }

  async addLineItems({ metadata }: AddLineItemsRequest): Promise<AddLineItemsResponse> {
    return this.post(
      {
        path: PATHS.ADD_LINE_ITEM,
        data: { metadata },
      },
      asSystem(),
    )
  }

  async removeLineItemFromBasket({ metadata }: RemoveLineItemFromBasketRequest): Promise<RemoveLineItemsResponse> {
    return this.post(
      {
        path: PATHS.REMOVE_LINE_ITEM,
        data: { metadata },
      },
      asSystem(),
    )
  }

  async removeBasket({ metadata }: RemoveBasketRequest): Promise<StatusResponse> {
    return this.post(
      {
        path: PATHS.REMOVE_BASKET,
        data: { metadata },
      },
      asSystem(),
    )
  }

  async retrievePrisonerBalances(prisonerNumber: string): Promise<BalanceResponse> {
    return this.get(
      {
        path: PATHS.RETRIEVE_PRISONER_BALANCES.replace(':prisonNumber', prisonerNumber),
      },
      asSystem(),
    )
  }

  async getPrisonProducts({
    prisonId,
    category,
    limit,
    offset,
  }: PrisonProductsRequest): Promise<PrisonProductsResponse> {
    return this.get(
      {
        path: PATHS.PRISON_PRODUCTS.replace(':prisonId', encodeURIComponent(prisonId)),
        query: { limit, offset, ...(category && { category }) },
      },
      asSystem(),
    )
  }

  /*
   * Workaround until GET /api/products/{productId} is implemented.
   *
   * Each environment has its own Medusa, with its own product ids.
   * So getProduct will fail to find actual medusa productIds in the static catalogue test data.
   *
   */
  async getProduct({ prisonId, productId }: ProductRequest): Promise<ProductResponse> {
    const limit = 12
    for (let offset = 0; ; offset += limit) {
      // eslint-disable-next-line no-await-in-loop
      const page = await this.getPrisonProducts({ prisonId, limit, offset })
      const product = page.products.find(p => p.id === productId)
      if (product) return { product }
    }
  }

  // async getProduct({ prisonId, productId }: ProductRequest): Promise<ProductResponse> {
  //   return this.get(
  //     {
  //       path: PATHS.PRODUCT.replace(':productId', encodeURIComponent(productId)),
  //       query: { prisonId },
  //     },
  //     asSystem(),
  //   )
  // }
}
