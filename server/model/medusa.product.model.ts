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

/*
 * One product: the proposed Digital Canteen API contract, to agree with the API team. Based on Medusa's store API, with
 * camelCase field names
 */
export interface ProductVariant {
  id: string
  // In pounds, e.g. 0.63. Medusa v2 amounts are not in pence
  calculatedPrice: {
    calculatedAmount: number
    currencyCode: string
  }
}

export interface Product {
  id: string
  title: string
  description: string | null
  thumbnail: string | null
  metadata: {
    // Not a Medusa field: stored in product metadata until the allergen data model is agreed
    allergens?: string[]
  } | null
  variants: ProductVariant[]
}

// GET /api/products/{productId}: one product, by the id in its page's URL. A 404 if the prison doesn't sell it
export interface ProductRequest {
  prisonId: string
  productId: string
}

export interface ProductResponse {
  product: Product
}
