import BasketService, { BasketStore } from './basketService'
import ProductCatalogueService, { ProductDetails } from './productCatalogueService'
import { MAX_QUANTITY } from './sessionBasket'

const firstClass: ProductDetails = {
  title: '1st Class Stamp',
  handle: '1st-class-stamp',
  href: '/canteen/product/1st-class-stamp',
  imageUrl: null,
  allergens: 'No allergens',
  price: '£0.63',
  variantId: 'variant_1st-class-stamp',
  unitPricePence: 63,
  description: '1st Class Stamp',
}

const add = { prisonId: 'HEI', handle: firstClass.handle, variantId: firstClass.variantId, action: 'add' as const }

describe('BasketService', () => {
  let productCatalogueService: jest.Mocked<ProductCatalogueService>
  let service: BasketService
  let store: BasketStore

  beforeEach(() => {
    // Only the product lookup is mocked: the service uses the catalogue's price formatting and links
    productCatalogueService = {
      getProduct: jest.fn().mockResolvedValue(firstClass),
    } as unknown as jest.Mocked<ProductCatalogueService>
    service = new BasketService(productCatalogueService)
    store = {}
  })

  describe('changeQuantity', () => {
    it("adds a product with the catalogue's title and price, and returns its control and the basket total", async () => {
      const result = await service.changeQuantity(store, add)

      expect(productCatalogueService.getProduct).toHaveBeenCalledWith({ prisonId: 'HEI', handle: '1st-class-stamp' })
      expect(store.basket).toEqual({
        'variant_1st-class-stamp': {
          variantId: 'variant_1st-class-stamp',
          handle: '1st-class-stamp',
          image: null,
          title: '1st Class Stamp',
          unitPricePence: 63,
          quantity: 1,
        },
      })
      expect(result).toEqual({
        product: {
          variantId: 'variant_1st-class-stamp',
          handle: '1st-class-stamp',
          title: '1st Class Stamp',
          quantity: 1,
          atMaxQuantity: false,
        },
        previousQuantity: 0,
        quantity: 1,
        lineTotal: '£0.63',
        summary: {
          itemCount: 1,
          totalPence: 63,
          total: '0.63',
          label: 'Basket total (1 item)',
          lines: [
            {
              handle: '1st-class-stamp',
              image: null,
              quantity: 1,
              title: '1st Class Stamp',
              unitPricePence: 63,
              variantId: 'variant_1st-class-stamp',
            },
          ],
        },
      })
    })

    it('changes a product already in the basket without looking it up again', async () => {
      await service.changeQuantity(store, add)
      productCatalogueService.getProduct.mockClear()

      const result = await service.changeQuantity(store, { ...add, action: 'increase' })

      expect(productCatalogueService.getProduct).not.toHaveBeenCalled()
      expect(result).toEqual(expect.objectContaining({ previousQuantity: 1, quantity: 2, lineTotal: '£1.26' }))
    })

    it('removes a product', async () => {
      await service.changeQuantity(store, add)
      await service.changeQuantity(store, { ...add, action: 'increase' })

      const result = await service.changeQuantity(store, { ...add, action: 'remove' })

      expect(store.basket).toEqual({})
      expect(result).toEqual(expect.objectContaining({ previousQuantity: 2, quantity: 0, lineTotal: '£0.00' }))
    })

    it.each([
      ["the catalogue doesn't have the product", undefined],
      ["the variant isn't the product's", { ...firstClass, variantId: 'variant_other' }],
      ['the product has no price', { ...firstClass, variantId: add.variantId, unitPricePence: null as number }],
    ])("is undefined, and doesn't change the basket, when %s", async (_reason, product) => {
      productCatalogueService.getProduct.mockResolvedValue(product)

      expect(await service.changeQuantity(store, add)).toBeUndefined()
      expect(store.basket).toBeUndefined()
    })

    it('marks a product at the maximum quantity', async () => {
      store.basket = { [add.variantId]: { ...firstClass, quantity: MAX_QUANTITY - 1 } }

      const result = await service.changeQuantity(store, { ...add, action: 'increase' })

      expect(result.product.atMaxQuantity).toBe(true)
    })
  })

  describe('withQuantities', () => {
    it("adds each product's quantity in the basket, and 0 for a product without a variant", async () => {
      await service.changeQuantity(store, add)

      expect(
        await service.withQuantities(store, [
          { title: 'In basket', handle: 'in', variantId: firstClass.variantId },
          { title: 'Not in basket', handle: 'not-in', variantId: 'variant_other' },
          { title: 'No variant', handle: 'none', variantId: null },
        ]),
      ).toEqual([
        { title: 'In basket', handle: 'in', variantId: firstClass.variantId, quantity: 1, atMaxQuantity: false },
        { title: 'Not in basket', handle: 'not-in', variantId: 'variant_other', quantity: 0, atMaxQuantity: false },
        { title: 'No variant', handle: 'none', variantId: null, quantity: 0, atMaxQuantity: false },
      ])
    })
  })

  describe('getRows', () => {
    it("is each line, with its product's link, price and total", async () => {
      await service.changeQuantity(store, add)
      await service.changeQuantity(store, { ...add, action: 'increase' })

      expect(await service.getRows(store)).toEqual([
        {
          variantId: 'variant_1st-class-stamp',
          handle: '1st-class-stamp',
          title: '1st Class Stamp',
          quantity: 2,
          atMaxQuantity: false,
          href: '/canteen/product/1st-class-stamp',
          unitPrice: '£0.63',
          lineTotal: '£1.26',
        },
      ])
    })

    it('is empty with no basket', async () => {
      expect(await service.getRows(store)).toEqual([])
    })
  })

  describe('getSummary', () => {
    it("is the basket's item count and total", async () => {
      await service.changeQuantity(store, add)

      expect(await service.getSummary(store)).toEqual(expect.objectContaining({ itemCount: 1, total: '0.63' }))
    })
  })
})
