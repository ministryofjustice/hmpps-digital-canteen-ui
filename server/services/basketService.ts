import ProductCatalogueService, { formatPrice, productHref } from './productCatalogueService'
import {
  BasketAction,
  BasketProduct,
  basketSummary,
  BasketSummary,
  changeQuantity,
  MAX_QUANTITY,
  quantityOf,
  SessionBasket,
} from './sessionBasket'

/*
 * The prisoner's basket: the one place pages and routes read and change it, so every page's basket controls work the
 * same way. It's kept in the session for now. When the basket API is used, only this service changes: its methods are
 * already async, and each basket line has a slot for the API's line item id.
 */

// Where the basket is kept: the user's session, i.e. req.session
export interface BasketStore {
  basket?: SessionBasket
}

// A change from a basket control (server/views/components/basket-control.njk)
export interface BasketChange {
  prisonId: string
  // The product's handle, to look up its title and price in the catalogue when it isn't in the basket yet
  handle: string
  variantId: string
  action: BasketAction
}

// What a product's basket control shows
export interface BasketControlProduct {
  variantId: string
  handle: string
  title: string
  quantity: number
  atMaxQuantity: boolean
}

export interface BasketChangeResult {
  product: BasketControlProduct
  previousQuantity: number
  // The product's quantity and line total after the change, e.g. '£1.26'
  quantity: number
  lineTotal: string
  summary: BasketSummary
}

// A line of the basket, for reviewing it, e.g. at checkout (server/views/components/basket-rows.njk)
export interface BasketRow extends BasketControlProduct {
  href: string
  unitPrice: string
  lineTotal: string
}

const penceToPrice = (pence: number): string => formatPrice(pence / 100)

export default class BasketService {
  constructor(private readonly productCatalogueService: ProductCatalogueService) {}

  async getSummary(store: BasketStore): Promise<BasketSummary> {
    return basketSummary(store.basket)
  }

  // Each product's quantity in the basket, for its basket control. A product without a variant can't be added.
  // A product needs what basketControl() sends and shows: its variant id, handle and title
  async withQuantities<Product extends { variantId: string | null; handle: string; title: string }>(
    store: BasketStore,
    products: Product[],
  ): Promise<(Product & { quantity: number; atMaxQuantity: boolean })[]> {
    return products.map(product => {
      const quantity = product.variantId ? quantityOf(store.basket, product.variantId) : 0
      return { ...product, quantity, atMaxQuantity: quantity >= MAX_QUANTITY }
    })
  }

  // The basket's lines, in the order they were added
  async getRows(store: BasketStore): Promise<BasketRow[]> {
    return Object.values(store.basket ?? {}).map(line => ({
      variantId: line.variantId,
      handle: line.handle,
      title: line.title,
      quantity: line.quantity,
      atMaxQuantity: line.quantity >= MAX_QUANTITY,
      href: productHref(line.handle),
      unitPrice: penceToPrice(line.unitPricePence),
      lineTotal: penceToPrice(line.unitPricePence * line.quantity),
    }))
  }

  /**
   * Adds a product, or changes or removes its quantity. A product that isn't in the basket yet is looked up in the
   * catalogue, so its title and price are the catalogue's, not the browser's. Undefined if the catalogue doesn't have
   * the product and variant, e.g. an edited form
   */
  async changeQuantity(store: BasketStore, change: BasketChange): Promise<BasketChangeResult | undefined> {
    const line = store.basket?.[change.variantId]
    const product: BasketProduct | undefined = line ?? (await this.findProduct(change))
    if (!product) return undefined

    const previousQuantity = line?.quantity ?? 0
    // eslint-disable-next-line no-param-reassign
    store.basket = changeQuantity(store.basket, product, change.action)
    const quantity = quantityOf(store.basket, product.variantId)

    return {
      product: {
        variantId: product.variantId,
        handle: product.handle,
        title: product.title,
        quantity,
        atMaxQuantity: quantity >= MAX_QUANTITY,
      },
      previousQuantity,
      quantity,
      lineTotal: penceToPrice(product.unitPricePence * quantity),
      summary: basketSummary(store.basket),
    }
  }

  private async findProduct({ prisonId, handle, variantId }: BasketChange): Promise<BasketProduct | undefined> {
    const product = await this.productCatalogueService.getProduct({ prisonId, handle })
    if (!product || product.variantId !== variantId || product.unitPricePence === null) return undefined
    return {
      variantId,
      handle: product.handle,
      title: product.title,
      unitPricePence: product.unitPricePence,
      image: product.imageUrl,
    }
  }
}
