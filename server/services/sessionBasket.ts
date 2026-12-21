/*
 * The prisoner's basket, kept in their session. It's the UI's basket until the basket API is used (a later story): it
 * holds what the page needs to show, and isn't used for ordering or payment.
 * Pages and routes don't use this directly: they use BasketService (basketService.ts), so only BasketService changes
 * when the basket moves to the API
 */

// A sanity limit on one product's quantity. Real purchase limits come from the purchase policy later
export const MAX_QUANTITY = 99

// A limit on the number of different products, so a basket, and the session it's kept in, can't grow without limit
export const MAX_PRODUCTS = 100

// The basket controls' buttons: Add to basket, + and −, and Remove (on the basket's review, e.g. checkout)
export const BASKET_ACTIONS = ['add', 'increase', 'decrease', 'remove'] as const

export type BasketAction = (typeof BASKET_ACTIONS)[number]

export interface BasketLine {
  variantId: string
  // The product's id, for its page's URL
  productId: string
  title: string
  // From the product catalogue when the product was added, never from the browser
  unitPricePence: number
  quantity: number
  // The basket API's id for the line, needed to change its quantity there. Not set until the basket API is used
  lineItemId?: string
  image?: string
}

// What the basket needs to know about a product to add it
export type BasketProduct = Pick<BasketLine, 'variantId' | 'productId' | 'title' | 'unitPricePence' | 'image'>

// By variant id
export type SessionBasket = Record<string, BasketLine>

export interface BasketSummary {
  itemCount: number
  totalPence: number
  // In pounds, e.g. '0.70'
  total: string
  // e.g. 'Basket total (1 item)'
  label: string
  items: BasketLine[]
}

const newQuantity = (quantity: number, action: BasketAction): number => {
  switch (action) {
    // Only shown when the product isn't in the basket, so adding it again (e.g. from a stale page) changes nothing
    case 'add':
      return Math.max(quantity, 1)
    case 'increase':
      return Math.min(quantity + 1, MAX_QUANTITY)
    case 'decrease':
      return Math.max(quantity - 1, 0)
    case 'remove':
      return 0
    default:
      return quantity
  }
}

export const quantityOf = (basket: SessionBasket | undefined, variantId: string): number =>
  basket?.[variantId]?.quantity ?? 0

/**
 * The basket after adding, or removing one or all of, a product. A product whose quantity reaches 0 is removed. A new
 * product isn't added to a basket that already has MAX_PRODUCTS products
 */
export const changeQuantity = (
  basket: SessionBasket | undefined,
  product: BasketProduct,
  action: BasketAction,
): SessionBasket => {
  const { [product.variantId]: line, ...otherLines } = basket ?? {}
  if (!line && Object.keys(otherLines).length >= MAX_PRODUCTS) {
    return basket
  }
  const quantity = newQuantity(line?.quantity ?? 0, action)
  return quantity > 0 ? { ...otherLines, [product.variantId]: { ...line, ...product, quantity } } : otherLines
}

export const basketSummary = (basket: SessionBasket | undefined): BasketSummary => {
  const lines = Object.values(basket ?? {})
  const itemCount = lines.reduce((total, line) => total + line.quantity, 0)
  const totalPence = lines.reduce((total, line) => total + line.quantity * line.unitPricePence, 0)
  return {
    items: lines,
    itemCount,
    totalPence,
    total: (totalPence / 100).toFixed(2),
    label: `Basket total (${itemCount} ${itemCount === 1 ? 'item' : 'items'})`,
  }
}
