import { RequestHandler, Router } from 'express'
import createError from 'http-errors'
import { PATHS } from '../constants/paths'
import AuditService, { AuditAction } from '../services/auditService'
import auditMiddleware from '../middleware/auditMiddleware'
import {
  BASKET_ACTIONS,
  BasketAction,
  basketSummary,
  changeQuantity,
  MAX_QUANTITY,
  quantityOf,
} from '../services/sessionBasket'

// The id of a product's basket control on the page, so the browser can return to it after a change
export const basketControlId = (variantId: string): string => `basket-control-${variantId}`

/**
 * Where to go back to after changing the basket: the Canteen home page that was shown, with its category and page.
 * Anything else, e.g. another site, goes to the Canteen home page, so the form can't be used to redirect elsewhere
 */
export const safeReturnTo = (returnTo: unknown): string => {
  if (typeof returnTo !== 'string') return PATHS.LANDING_PAGE
  const base = 'http://canteen.invalid'
  try {
    const url = new URL(returnTo, base)
    return url.origin === base && url.pathname === PATHS.LANDING_PAGE
      ? `${url.pathname}${url.search}`
      : PATHS.LANDING_PAGE
  } catch {
    return PATHS.LANDING_PAGE
  }
}

interface BasketChange {
  change: BasketAction
  variantId: string
  title: string
  unitPricePence: number
}

const parseBasketChange = (body: Record<string, unknown>): BasketChange | undefined => {
  const { change, variantId, title, unitPricePence } = body ?? {}
  const valid =
    BASKET_ACTIONS.includes(change as BasketAction) &&
    typeof variantId === 'string' &&
    /^[A-Za-z0-9_-]{1,100}$/.test(variantId) &&
    typeof title === 'string' &&
    title.trim().length > 0 &&
    title.length <= 200 &&
    typeof unitPricePence === 'string' &&
    /^\d{1,7}$/.test(unitPricePence)
  return valid
    ? {
        change: change as BasketAction,
        variantId: variantId as string,
        title: (title as string).trim(),
        unitPricePence: Number(unitPricePence),
      }
    : undefined
}

/**
 * Adding a product to the basket, and changing its quantity, from the product cards on the Canteen home page.
 * A form post: the browser returns to the card. With JavaScript, the page asks for JSON instead, and replaces the card's
 * control with the returned HTML, so the page doesn't reload.
 * Not a page, so not added with route(), but each change is still audited as EDIT_BASKET_ITEM_*, with the quantity
 */
export default function basketRoutes(router: Router, auditService: AuditService): Router {
  const { logAttempt, logError } = auditMiddleware(auditService, {
    action: AuditAction.EDIT,
    target: 'BASKET_ITEM',
    details: req => (typeof req.body?.variantId === 'string' ? { entityId: req.body.variantId } : {}),
  })

  const changeBasket: RequestHandler = (req, res, next) => {
    const basketChange = parseBasketChange(req.body)
    if (!basketChange) {
      return next(createError(400, 'Invalid basket change'))
    }

    const { change, ...product } = basketChange
    const previousQuantity = quantityOf(req.session.basket, product.variantId)
    req.session.basket = changeQuantity(req.session.basket, product, change)
    const quantity = quantityOf(req.session.basket, product.variantId)
    res.locals.auditDetails = { changes: [{ field: 'quantity', oldValue: previousQuantity, newValue: quantity }] }
    const returnTo = safeReturnTo(req.body.returnTo)

    if (req.accepts(['html', 'json']) !== 'json') {
      return res.redirect(303, `${returnTo}#${basketControlId(product.variantId)}`)
    }

    return res.render(
      'partials/basket-control',
      { product: { ...product, quantity, atMaxQuantity: quantity >= MAX_QUANTITY }, returnTo },
      (error, html) =>
        error
          ? next(error)
          : res.json({ html, quantity, title: product.title, basket: basketSummary(req.session.basket) }),
    )
  }

  router.post(PATHS.BASKET, logAttempt, changeBasket, logError)

  return router
}
