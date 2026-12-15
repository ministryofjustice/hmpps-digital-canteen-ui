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
  ProductCategoriesResponse,
  ProductRequest,
  ProductResponse,
  ProductsRequest,
  ProductsResponse,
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

  async getProductCategories(prisonId: string): Promise<ProductCategoriesResponse> {
    return this.get(
      {
        path: PATHS.PRODUCT_CATEGORIES,
        query: { prisonId },
      },
      asSystem(),
    )
  }

  async getProducts({ prisonId, categoryId, limit, offset }: ProductsRequest): Promise<ProductsResponse> {
    return this.get(
      {
        path: PATHS.PRODUCTS,
        query: { prisonId, limit, offset, ...(categoryId && { categoryId }) },
      },
      asSystem(),
    )
  }

  async getProduct({ prisonId, handle }: ProductRequest): Promise<ProductResponse> {
    return this.get(
      {
        path: PATHS.PRODUCT.replace(':handle', encodeURIComponent(handle)),
        query: { prisonId },
      },
      asSystem(),
    )
  }
}
