/*
 * Product catalogue: the Digital Canteen API's GET /api/prison-products/{prisonId}, which returns a page of a prison's
 * products with the prison's prices, from Medusa's GET /internal/canteen/products/{id}/prison-products
 */

// A selection category, e.g. 'BATTERIES', with how many of the prison's products are in it. Products with no
// selection category are in 'UNCATEGORISED'
export interface PrisonProductCategory {
  name: string
  count: number
}

// A product, with its one variant's id and price on the product
export interface PrisonProduct {
  id: string
  title: string
  description: string | null
  thumbnail: string | null
  selectionCategory: string
  allergens: string[] | null
  variantId: string | null
  price: number | null
  currencyCode: string
}

export interface PrisonProductsRequest {
  prisonId: string
  category?: string
  limit: number
  offset: number
}

export interface PrisonProductsResponse {
  products: PrisonProduct[]
  // Every category of the prison's products, whatever category was requested, so the category navigation can be shown
  categories: PrisonProductCategory[]
  // How many products match the request, across all pages
  count: number
  limit: number
  offset: number
}

// GET /api/products/{productId}: one product, by the id in its page's URL, as the prison products list returns it. A
// 404 if the prison doesn't sell it. The proposed contract: the real endpoint doesn't exist yet
export interface ProductRequest {
  prisonId: string
  productId: string
}

export interface ProductResponse {
  product: PrisonProduct
}
