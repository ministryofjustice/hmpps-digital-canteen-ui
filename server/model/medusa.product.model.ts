/*
 * Product catalogue: the proposed Digital Canteen API contract, to agree with the API team. Based on Medusa's store API
 * (GET /store/product-categories and GET /store/products), with camelCase field names
 */
export interface ProductCategory {
  id: string
  name: string
  handle: string
  // Not returned by Medusa: the Digital Canteen API is expected to add it
  productCount: number
}

export interface ProductCategoriesResponse {
  productCategories: ProductCategory[]
}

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
  handle: string
  description: string | null
  thumbnail: string | null
  metadata: {
    // Not a Medusa field: stored in product metadata until the allergen data model is agreed
    allergens?: string[]
  } | null
  variants: ProductVariant[]
}

export interface ProductsRequest {
  prisonId: string
  categoryId?: string
  limit: number
  offset: number
}

export interface ProductsResponse {
  products: Product[]
  count: number
  offset: number
  limit: number
}

// GET /api/products/{handle}: one product, by the handle in its page's URL. A 404 if the prison doesn't sell it
export interface ProductRequest {
  prisonId: string
  handle: string
}

export interface ProductResponse {
  product: Product
}
