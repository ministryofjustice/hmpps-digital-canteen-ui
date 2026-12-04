import { Router } from 'express'
import { PATHS } from '../constants/paths'
import mockBasketItems from '../constants/basket-data'

export default function UpdateBasket(router: Router): Router {
  router.post(PATHS.BASKET_UPDATE, (req, res) => {
    const { variantId, action, returnUrl } = req.body

    const basketItem = mockBasketItems.find(item => item.id === Number(variantId))

    if (basketItem) {
      switch (action) {
        case 'add':
          basketItem.quantity = 1
          break

        case 'increase':
          basketItem.quantity += 1
          break

        case 'decrease':
          basketItem.quantity = Math.max(0, basketItem.quantity - 1)
          break

        default:
          break
      }
    }

    res.redirect(returnUrl)
  })

  return router
}
