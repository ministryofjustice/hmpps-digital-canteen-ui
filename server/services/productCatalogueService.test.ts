import ProductCatalogueService, {
  canteenHref,
  formatAllergens,
  formatCategoryName,
  formatPrice,
  ProductCatalogueClient,
  PRODUCTS_PER_PAGE,
} from './productCatalogueService'
import { PrisonProduct, PrisonProductCategory, PrisonProductsResponse, Product } from '../model/medusa.product.model'

const categories: PrisonProductCategory[] = [
  { name: 'BATTERIES', count: 2 },
  { name: 'STAMPS_STATIONERY_AND_CARDS', count: 9 },
]

const stamp: PrisonProduct = {
  id: 'prod_1',
  title: '1st Class Stamp',
  description: '1st Class Stamp',
  thumbnail: '/assets/images/products/stamp.png',
  selectionCategory: 'STAMPS_STATIONERY_AND_CARDS',
  allergens: [],
  variantId: 'variant_1',
  price: 0.63,
  currencyCode: 'gbp',
}

// The same product, as getProduct returns it
const stampProduct: Product = {
  id: 'prod_1',
  title: '1st Class Stamp',
  description: '1st Class Stamp',
  thumbnail: '/assets/images/products/stamp.png',
  metadata: { allergens: [] },
  variants: [{ id: 'variant_1', calculatedPrice: { calculatedAmount: 0.63, currencyCode: 'gbp' } }],
}

const responseWith = (response: Partial<PrisonProductsResponse> = {}): PrisonProductsResponse => ({
  products: [stamp],
  categories,
  count: 11,
  offset: 0,
  limit: PRODUCTS_PER_PAGE,
  ...response,
})

describe('ProductCatalogueService', () => {
  let client: jest.Mocked<ProductCatalogueClient>
  let service: ProductCatalogueService

  beforeEach(() => {
    client = {
      getPrisonProducts: jest.fn().mockResolvedValue(responseWith()),
      getProduct: jest.fn().mockResolvedValue({ product: stampProduct }),
    }
    service = new ProductCatalogueService(client)
  })

  describe('with no category selected', () => {
    it("requests the first page of all the prison's products, once", async () => {
      await service.getProductCatalogue({ prisonId: 'HEI', page: 1 })

      expect(client.getPrisonProducts).toHaveBeenCalledTimes(1)
      expect(client.getPrisonProducts).toHaveBeenCalledWith({
        prisonId: 'HEI',
        category: undefined,
        limit: PRODUCTS_PER_PAGE,
        offset: 0,
      })
    })

    it('shows all products, with the total count', async () => {
      const catalogue = await service.getProductCatalogue({ prisonId: 'HEI', page: 1 })

      expect(catalogue.heading).toEqual('All products')
      expect(catalogue.totalCount).toEqual(11)
      expect(catalogue.category).toBeUndefined()
    })

    it('lists All products first, then each category with its count, with All products active', async () => {
      const catalogue = await service.getProductCatalogue({ prisonId: 'HEI', page: 1 })

      expect(catalogue.categoryNavigation).toEqual([
        { text: 'All products (11)', href: '/canteen', active: true },
        { text: 'Batteries (2)', href: '/canteen?category=BATTERIES', active: false },
        {
          text: 'Stamps stationery and cards (9)',
          href: '/canteen?category=STAMPS_STATIONERY_AND_CARDS',
          active: false,
        },
      ])
    })

    it('maps each product to a card', async () => {
      const catalogue = await service.getProductCatalogue({ prisonId: 'HEI', page: 1 })

      expect(catalogue.products).toEqual([
        {
          title: '1st Class Stamp',
          productId: 'prod_1',
          href: '/canteen/product/prod_1',
          imageUrl: '/assets/images/products/stamp.png',
          allergens: 'No allergens',
          price: '£0.63',
          variantId: 'variant_1',
          unitPricePence: 63,
        },
      ])
    })

    it('shows no price for a product without one', async () => {
      client.getPrisonProducts.mockResolvedValue(responseWith({ products: [{ ...stamp, price: null }] }))

      const catalogue = await service.getProductCatalogue({ prisonId: 'HEI', page: 1 })

      expect(catalogue.products[0]).toMatchObject({ price: '', unitPricePence: null })
    })

    it('shows No allergens for a product with no allergen data', async () => {
      client.getPrisonProducts.mockResolvedValue(responseWith({ products: [{ ...stamp, allergens: null }] }))

      const catalogue = await service.getProductCatalogue({ prisonId: 'HEI', page: 1 })

      expect(catalogue.products[0].allergens).toEqual('No allergens')
    })
  })

  describe('getProduct', () => {
    it("requests the prison's product by its productId, and maps it to its card and description", async () => {
      const product = await service.getProduct({ prisonId: 'HEI', productId: 'prod_1' })

      expect(client.getProduct).toHaveBeenCalledWith({ prisonId: 'HEI', productId: 'prod_1' })
      expect(product).toEqual({
        title: '1st Class Stamp',
        productId: 'prod_1',
        href: '/canteen/product/prod_1',
        imageUrl: '/assets/images/products/stamp.png',
        allergens: 'No allergens',
        price: '£0.63',
        variantId: 'variant_1',
        unitPricePence: 63,
        description: '1st Class Stamp',
      })
    })

    it("is undefined for a product the prison doesn't sell", async () => {
      client.getProduct.mockRejectedValue(Object.assign(new Error('Not Found'), { responseStatus: 404 }))

      expect(await service.getProduct({ prisonId: 'HEI', productId: 'unknown' })).toBeUndefined()
    })

    it('passes on any other error', async () => {
      client.getProduct.mockRejectedValue(Object.assign(new Error('Server Error'), { responseStatus: 500 }))

      await expect(service.getProduct({ prisonId: 'HEI', productId: 'prod_1' })).rejects.toThrow('Server Error')
    })
  })

  describe('with a category selected', () => {
    beforeEach(() => {
      client.getPrisonProducts.mockResolvedValue(responseWith({ count: 2 }))
    })

    it('requests the products in that category, once, and makes it active', async () => {
      const catalogue = await service.getProductCatalogue({ prisonId: 'HEI', category: 'BATTERIES', page: 1 })

      expect(client.getPrisonProducts).toHaveBeenCalledTimes(1)
      expect(client.getPrisonProducts).toHaveBeenCalledWith(expect.objectContaining({ category: 'BATTERIES' }))
      expect(catalogue.heading).toEqual('Batteries')
      expect(catalogue.totalCount).toEqual(2)
      expect(catalogue.category).toEqual('BATTERIES')
      expect(catalogue.categoryNavigation.filter(item => item.active).map(item => item.text)).toEqual(['Batteries (2)'])
    })

    it('still counts all products in All products', async () => {
      const catalogue = await service.getProductCatalogue({ prisonId: 'HEI', category: 'BATTERIES', page: 1 })

      expect(catalogue.categoryNavigation[0]).toEqual({ text: 'All products (11)', href: '/canteen', active: false })
    })

    it('accepts the category in any case', async () => {
      const catalogue = await service.getProductCatalogue({ prisonId: 'HEI', category: ' batteries ', page: 1 })

      expect(client.getPrisonProducts).toHaveBeenCalledWith(expect.objectContaining({ category: 'BATTERIES' }))
      expect(catalogue.category).toEqual('BATTERIES')
    })

    it('shows all products for an unknown category', async () => {
      client.getPrisonProducts
        .mockResolvedValueOnce(responseWith({ products: [], count: 0 }))
        .mockResolvedValueOnce(responseWith())

      const catalogue = await service.getProductCatalogue({ prisonId: 'HEI', category: 'UNKNOWN', page: 1 })

      expect(client.getPrisonProducts).toHaveBeenNthCalledWith(1, expect.objectContaining({ category: 'UNKNOWN' }))
      expect(client.getPrisonProducts).toHaveBeenNthCalledWith(2, expect.objectContaining({ category: undefined }))
      expect(catalogue.heading).toEqual('All products')
      expect(catalogue.totalCount).toEqual(11)
      expect(catalogue.category).toBeUndefined()
    })
  })

  describe('paging', () => {
    it('requests the products for the page', async () => {
      const catalogue = await service.getProductCatalogue({ prisonId: 'HEI', page: 3 })

      expect(client.getPrisonProducts).toHaveBeenCalledWith(expect.objectContaining({ offset: 2 * PRODUCTS_PER_PAGE }))
      expect(catalogue.page).toEqual(3)
    })

    it.each([0, -1, Number.NaN])('requests the first page for page %s', async page => {
      const catalogue = await service.getProductCatalogue({ prisonId: 'HEI', page })

      expect(client.getPrisonProducts).toHaveBeenCalledWith(expect.objectContaining({ offset: 0 }))
      expect(catalogue.page).toEqual(1)
    })

    it.each([
      [0, 0],
      [12, 1],
      [13, 2],
      [159, 14],
    ])('has %s products on %s pages', async (count, totalPages) => {
      client.getPrisonProducts.mockResolvedValue(responseWith({ products: [], count }))

      const catalogue = await service.getProductCatalogue({ prisonId: 'HEI', page: 1 })

      expect(catalogue.totalPages).toEqual(totalPages)
    })
  })
})

describe('canteenHref', () => {
  it.each([
    [{}, '/canteen'],
    [{ category: 'BATTERIES' }, '/canteen?category=BATTERIES'],
    [{ page: 2 }, '/canteen?page=2'],
    [{ category: 'BATTERIES', page: 2 }, '/canteen?category=BATTERIES&page=2'],
    [{ category: 'TEA & COFFEE' }, '/canteen?category=TEA+%26+COFFEE'],
  ])('builds the URL for %j', (params, expected) => {
    expect(canteenHref(params)).toEqual(expected)
  })
})

describe('formatPrice', () => {
  it.each([
    [0.1, '£0.10'],
    [0.01, '£0.01'],
    [3.5, '£3.50'],
    [12, '£12.00'],
    [null, ''],
    [undefined, ''],
  ])('formats %s as %s', (amount, expected) => {
    expect(formatPrice(amount)).toEqual(expected)
  })
})

describe('formatAllergens', () => {
  it.each([
    [['Milk', 'Soya'], 'Contains: Milk, Soya'],
    [[], 'No allergens'],
    [null, 'No allergens'],
    [undefined, 'No allergens'],
  ])('formats %j as %j', (allergens, expected) => {
    expect(formatAllergens(allergens)).toEqual(expected)
  })
})

describe('formatCategoryName', () => {
  it.each([
    ['BATTERIES', 'Batteries'],
    ['HOT_DRINKS', 'Hot drinks'],
    ['UNCATEGORISED', 'Uncategorised'],
    ['SUPPLEMENTS', 'Supplements'],
  ])('formats %s as %s', (category, expected) => {
    expect(formatCategoryName(category)).toEqual(expected)
  })
})
