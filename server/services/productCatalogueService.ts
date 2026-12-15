import type DigitalCanteenApiClient from '../data/digitalCanteenApiClient'
import { PATHS } from '../constants/paths'
import { PrisonProduct, PrisonProductCategory, Product } from '../model/medusa.product.model'

// The API client calls this service needs
export type ProductCatalogueClient = Pick<DigitalCanteenApiClient, 'getPrisonProducts' | 'getProduct'>

export const PRODUCTS_PER_PAGE = 12

interface CategoryNavigationItem {
  text: string
  href: string
  active: boolean
}

export interface ProductCard {
  title: string
  // The product's id, e.g. prod_01M9G6KTGC36AZZ5XC3KKH06F5, in its page's URL. The basket controls send it, so the server can look up the price
  productId: string
  href: string
  imageUrl: string | null
  // Empty if not known yet
  allergens: string
  price: string
  variantId: string | null
  // For the basket's totals, which are added up in pence so there are no rounding errors
  unitPricePence: number | null
}

// A product's page: its card, with its description
export interface ProductDetails extends ProductCard {
  description: string
}

export interface ProductCatalogue {
  heading: string
  totalCount: number
  categoryNavigation: CategoryNavigationItem[]
  products: ProductCard[]
  page: number
  totalPages: number
  // The selected category, e.g. 'BATTERIES', if a known category is selected
  category?: string
}

export interface ProductCatalogueRequest {
  prisonId: string
  // Selection category from the URL, e.g. 'BATTERIES'
  category?: string
  // 1-based page number from the URL
  page: number
}

const ALL_PRODUCTS = 'All products'

// The Canteen home page's URL for a category and page, e.g. /canteen?category=BATTERIES&page=2
export const canteenHref = ({ category, page }: { category?: string; page?: number } = {}): string => {
  const query = new URLSearchParams({
    ...(category && { category }),
    ...(page && { page: page.toString() }),
  }).toString()
  return query ? `${PATHS.LANDING_PAGE}?${query}` : PATHS.LANDING_PAGE
}

export const formatPrice = (amount: number | null | undefined): string =>
  amount === null || amount === undefined ? '' : `£${amount.toFixed(2)}`

// A selection category's name for people, e.g. 'HOT_DRINKS' is 'Hot drinks'
export const formatCategoryName = (category: string): string => {
  const words = category.replace(/_/g, ' ').trim().toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

// Empty if the allergens aren't known yet (null), so a product is never said to have none before it has been checked
export const formatAllergens = (allergens: string[] | null | undefined): string => {
  if (!allergens) return ''
  if (allergens.length === 0) return 'No allergens'
  return `Contains: ${allergens.join(', ')}`
}

export const productHref = (productId: string): string =>
  PATHS.PRODUCT_DETAILS_PAGE.replace(':id', encodeURIComponent(productId))

const toPence = (amount: number | null | undefined): number | null =>
  amount === null || amount === undefined ? null : Math.round(amount * 100)

// A product in the prison products list as a card
const toProductCard = (product: PrisonProduct): ProductCard => ({
  title: product.title,
  productId: product.id,
  href: productHref(product.id),
  imageUrl: product.thumbnail,
  allergens: formatAllergens(product.allergens),
  price: formatPrice(product.price),
  variantId: product.variantId,
  unitPricePence: toPence(product.price),
})

// A product from getProduct as a card
const productToCard = (product: Product): ProductCard => {
  const variant = product.variants[0]
  return {
    title: product.title,
    productId: product.id,
    href: productHref(product.id),
    imageUrl: product.thumbnail,
    allergens: formatAllergens(product.metadata?.allergens),
    price: formatPrice(variant?.calculatedPrice.calculatedAmount),
    variantId: variant?.id ?? null,
    unitPricePence: toPence(variant?.calculatedPrice.calculatedAmount),
  }
}

export default class ProductCatalogueService {
  constructor(private readonly productCatalogueClient: ProductCatalogueClient) {}

  /**
   * A product, by the id in its page's URL, e.g. prod_01M9G6KTGC36AZZ5XC3KKH06F5. Undefined if the prison doesn't sell it, e.g. from
   * an old or mistyped link. The basket uses it too, so a product's title and price come from the catalogue, never the
   * browser
   */
  async getProduct({
    prisonId,
    productId,
  }: {
    prisonId: string
    productId: string
  }): Promise<ProductDetails | undefined> {
    try {
      const { product } = await this.productCatalogueClient.getProduct({ prisonId, productId })
      return { ...productToCard(product), description: product.description ?? '' }
    } catch (error) {
      if (error.responseStatus === 404) return undefined
      throw error
    }
  }

  async getProductCatalogue({ prisonId, category, page }: ProductCatalogueRequest): Promise<ProductCatalogue> {
    const requestedPage = Number.isInteger(page) && page > 0 ? page : 1
    const getPrisonProducts = (selectionCategory?: string) =>
      this.productCatalogueClient.getPrisonProducts({
        prisonId,
        category: selectionCategory,
        limit: PRODUCTS_PER_PAGE,
        offset: (requestedPage - 1) * PRODUCTS_PER_PAGE,
      })

    // Categories are upper case, e.g. BATTERIES, but a link may have been typed or changed
    const requestedCategory = category?.trim().toUpperCase() || undefined
    let response = await getPrisonProducts(requestedCategory)

    // The response has every category, whichever was requested, so it shows if the requested one is known. If not,
    // e.g. from an old link, all products are shown, as with no category
    const isKnown = (name?: string) => response.categories.some(productCategory => productCategory.name === name)
    const selectedCategory = isKnown(requestedCategory) ? requestedCategory : undefined
    if (requestedCategory && !selectedCategory) {
      response = await getPrisonProducts()
    }

    const { products, count, categories } = response
    const allProductsCount = categories.reduce((total, productCategory) => total + productCategory.count, 0)

    return {
      heading: selectedCategory ? formatCategoryName(selectedCategory) : ALL_PRODUCTS,
      totalCount: count,
      categoryNavigation: [
        { text: `${ALL_PRODUCTS} (${allProductsCount})`, href: canteenHref(), active: !selectedCategory },
        ...categories.map((productCategory: PrisonProductCategory) => ({
          text: `${formatCategoryName(productCategory.name)} (${productCategory.count})`,
          href: canteenHref({ category: productCategory.name }),
          active: productCategory.name === selectedCategory,
        })),
      ],
      products: products.map(toProductCard),
      page: requestedPage,
      totalPages: Math.ceil(count / PRODUCTS_PER_PAGE),
      category: selectedCategory,
    }
  }
}
