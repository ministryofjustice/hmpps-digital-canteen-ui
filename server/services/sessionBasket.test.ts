import { basketSummary, changeQuantity, MAX_PRODUCTS, MAX_QUANTITY, quantityOf, SessionBasket } from './sessionBasket'

const stamp = { variantId: 'variant_stamp', productId: '1st-class-stamp', title: '1st Class Stamp', unitPricePence: 63 }
const chocolate = {
  variantId: 'variant_chocolate',
  productId: 'milk-chocolate-bar',
  title: 'Milk Chocolate Bar',
  unitPricePence: 75,
}

describe('sessionBasket', () => {
  describe('changeQuantity', () => {
    it('adds a product to an empty basket with a quantity of 1', () => {
      expect(changeQuantity(undefined, stamp, 'add')).toEqual({ variant_stamp: { ...stamp, quantity: 1 } })
    })

    it("doesn't change the quantity when a product already in the basket is added again, e.g. from a stale page", () => {
      const basket = changeQuantity(changeQuantity(undefined, stamp, 'add'), stamp, 'increase')

      expect(quantityOf(changeQuantity(basket, stamp, 'add'), stamp.variantId)).toEqual(2)
    })

    it('increases and decreases the quantity by 1', () => {
      let basket = changeQuantity(undefined, stamp, 'add')
      basket = changeQuantity(basket, stamp, 'increase')
      basket = changeQuantity(basket, stamp, 'increase')
      expect(quantityOf(basket, stamp.variantId)).toEqual(3)

      basket = changeQuantity(basket, stamp, 'decrease')
      expect(quantityOf(basket, stamp.variantId)).toEqual(2)
    })

    it('removes a product when its quantity reaches 0, leaving other products', () => {
      let basket = changeQuantity(changeQuantity(undefined, stamp, 'add'), chocolate, 'add')
      basket = changeQuantity(basket, stamp, 'decrease')

      expect(basket).toEqual({ variant_chocolate: { ...chocolate, quantity: 1 } })
    })

    it("doesn't change the basket when a product that isn't in it is decreased or removed", () => {
      expect(changeQuantity({}, stamp, 'decrease')).toEqual({})
      expect(changeQuantity({}, stamp, 'remove')).toEqual({})
    })

    it('removes a product, whatever its quantity, leaving other products', () => {
      const basket: SessionBasket = {
        variant_stamp: { ...stamp, quantity: 5 },
        variant_chocolate: { ...chocolate, quantity: 1 },
      }

      expect(changeQuantity(basket, stamp, 'remove')).toEqual({ variant_chocolate: { ...chocolate, quantity: 1 } })
    })

    it("keeps a line's basket API id when its quantity changes", () => {
      const basket: SessionBasket = { variant_stamp: { ...stamp, quantity: 1, lineItemId: 'item_1' } }

      expect(changeQuantity(basket, stamp, 'increase').variant_stamp).toEqual({
        ...stamp,
        quantity: 2,
        lineItemId: 'item_1',
      })
    })

    it(`doesn't increase a quantity past ${MAX_QUANTITY}`, () => {
      const basket: SessionBasket = { variant_stamp: { ...stamp, quantity: MAX_QUANTITY } }

      expect(quantityOf(changeQuantity(basket, stamp, 'increase'), stamp.variantId)).toEqual(MAX_QUANTITY)
    })

    it(`doesn't add a new product to a basket that already has ${MAX_PRODUCTS} products, but still changes those in it`, () => {
      const full: SessionBasket = Object.fromEntries(
        Array.from({ length: MAX_PRODUCTS }, (_, index) => [
          `variant_${index}`,
          {
            variantId: `variant_${index}`,
            productId: `product-${index}`,
            title: `Product ${index}`,
            unitPricePence: 10,
            quantity: 1,
          },
        ]),
      )

      expect(changeQuantity(full, stamp, 'add')).toBe(full)
      expect(quantityOf(changeQuantity(full, { ...stamp, variantId: 'variant_0' }, 'increase'), 'variant_0')).toEqual(2)
    })

    it("doesn't change the basket it's given", () => {
      const basket: SessionBasket = { variant_stamp: { ...stamp, quantity: 1 } }

      changeQuantity(basket, stamp, 'increase')

      expect(basket.variant_stamp.quantity).toEqual(1)
    })
  })

  describe('quantityOf', () => {
    it('is 0 for a product not in the basket, or with no basket', () => {
      expect(quantityOf(undefined, stamp.variantId)).toEqual(0)
      expect(quantityOf({}, stamp.variantId)).toEqual(0)
    })
  })

  describe('basketSummary', () => {
    it('is empty with no basket', () => {
      expect(basketSummary(undefined)).toEqual({
        itemCount: 0,
        totalPence: 0,
        total: '0.00',
        label: 'Basket total (0 items)',
        items: [],
      })
    })

    it('counts 1 item in the singular', () => {
      expect(basketSummary(changeQuantity(undefined, stamp, 'add')).label).toEqual('Basket total (1 item)')
    })

    it('adds up the quantities and prices of every product, in pence', () => {
      const basket: SessionBasket = {
        variant_stamp: { ...stamp, quantity: 2 },
        variant_chocolate: { ...chocolate, quantity: 1 },
      }

      expect(basketSummary(basket)).toEqual({
        itemCount: 3,
        totalPence: 201,
        total: '2.01',
        label: 'Basket total (3 items)',
        items: [
          {
            productId: '1st-class-stamp',
            quantity: 2,
            title: '1st Class Stamp',
            unitPricePence: 63,
            variantId: 'variant_stamp',
          },
          {
            productId: 'milk-chocolate-bar',
            quantity: 1,
            title: 'Milk Chocolate Bar',
            unitPricePence: 75,
            variantId: 'variant_chocolate',
          },
        ],
      })
    })

    it('has no rounding errors, e.g. 3 × £0.10', () => {
      const basket: SessionBasket = {
        variant_ten: { variantId: 'variant_ten', productId: '10p', title: '10p', unitPricePence: 10, quantity: 3 },
      }

      expect(basketSummary(basket).total).toEqual('0.30')
    })
  })
})
