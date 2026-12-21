import { RequestHandler, Router } from 'express'
import createError from 'http-errors'
import { LaunchpadUser } from '@ministryofjustice/hmpps-prisoner-auth'
import { PATHS } from '../constants/paths'
import AuditService, { AuditAction } from '../services/auditService'
import auditMiddleware from '../middleware/auditMiddleware'
import BasketService from '../services/basketService'
import { BASKET_ACTIONS, BasketAction } from '../services/sessionBasket'

// The id of a product's basket control on the page, so the browser can return to it after a change
export const basketControlId = (variantId: string): string => `basket-control-${variantId}`

/**
 * Where to go back to after changing the basket: the Canteen page that was shown, e.g. the home page with its category
 * and page, or a product's page. Anything else, e.g. another site, goes to the Canteen home page, so the form can't be
 * used to redirect elsewhere
 */
export const safeReturnTo = (returnTo: unknown): string => {
  if (typeof returnTo !== 'string') return PATHS.LANDING_PAGE
  const base = 'http://canteen.invalid'
  try {
    const url = new URL(returnTo, base)
    const canteenPage =
      url.pathname === PATHS.LANDING_PAGE ||
      (url.pathname.startsWith(`${PATHS.LANDING_PAGE}/`) && url.pathname !== PATHS.BASKET)
    return url.origin === base && canteenPage ? `${url.pathname}${url.search}` : PATHS.LANDING_PAGE
  } catch {
    return PATHS.LANDING_PAGE
  }
}

const ID = /^[A-Za-z0-9_-]{1,200}$/

interface BasketChangeForm {
  action: BasketAction
  variantId: string
  productId: string
  // The basket's review, e.g. checkout: its controls have a Remove button
  review: boolean
}

// Only the product and the change: the product's title and price come from the catalogue, never the form
const parseBasketChange = (body: Record<string, unknown>): BasketChangeForm | undefined => {
  const { change, variantId, productId, mode } = body ?? {}
  const valid =
    BASKET_ACTIONS.includes(change as BasketAction) &&
    typeof variantId === 'string' &&
    ID.test(variantId) &&
    typeof productId === 'string' &&
    ID.test(productId)
  return valid
    ? {
        action: change as BasketAction,
        variantId: variantId as string,
        productId: productId as string,
        review: mode === 'review',
      }
    : undefined
}

/**
 * Adding a product to the basket, changing its quantity, and removing it, from any page's basket controls
 * (server/views/components/basket-control.njk).
 * A form post: the browser returns to the control. With JavaScript, the page asks for JSON instead, and replaces the
 * control with the returned HTML, so the page doesn't reload.
 * Not a page, so not added with route(), but each change is still audited as EDIT_BASKET_ITEM_*, with the quantity
 */
export default function basketRoutes(router: Router, auditService: AuditService, basketService: BasketService): Router {
  const { logAttempt, logError } = auditMiddleware(auditService, {
    action: AuditAction.EDIT,
    target: 'BASKET_ITEM',
    details: req => (typeof req.body?.variantId === 'string' ? { entityId: req.body.variantId } : {}),
  })

  const changeBasket: RequestHandler = async (req, res, next) => {
    const form = parseBasketChange(req.body)
    if (!form) {
      return next(createError(400, 'Invalid basket change'))
    }

    const user = req.user as LaunchpadUser
    const result = await basketService.changeQuantity(req.session, {
      prisonId: user.establishment.agency_id,
      productId: form.productId,
      variantId: form.variantId,
      action: form.action,
    })
    if (!result) {
      return next(createError(400, 'Unknown product'))
    }

    const { product, previousQuantity, quantity, lineTotal, summary } = result
    res.locals.auditDetails = { changes: [{ field: 'quantity', oldValue: previousQuantity, newValue: quantity }] }
    const returnTo = safeReturnTo(req.body.returnTo)

    if (req.accepts(['html', 'json']) !== 'json') {
      // A product removed from the basket's review has no control to return to
      const anchor = form.review && quantity === 0 ? '' : `#${basketControlId(product.variantId)}`
      return res.redirect(303, `${returnTo}${anchor}`)
    }

    return res.render('partials/basket-control', { product, returnTo, review: form.review }, (error, html) =>
      error ? next(error) : res.json({ html, quantity, title: product.title, lineTotal, basket: summary }),
    )
  }

  router.post(PATHS.BASKET, logAttempt, changeBasket, logError)

  return router
}
