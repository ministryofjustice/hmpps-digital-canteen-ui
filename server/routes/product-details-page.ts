import { Router } from 'express'
import { LaunchpadUser } from '@ministryofjustice/hmpps-prisoner-auth'
import AuditService, { Page } from '../services/auditService'
import { PATHS } from '../constants/paths'
import TelemetryService from '../services/telemetryService'
import mockBasketItems from '../constants/basket-data'

export default function productDetailsPage(
  router: Router,
  auditService: AuditService,
  telemetryService: TelemetryService,
): Router {
  router.get(PATHS.PRODUCT_DETAILS_PAGE, async (req, res, _next) => {
    await auditService.logPageView(Page.PRODUCT_DETAILS_PAGE, {
      who: res.locals.user.username,
      correlationId: req.id,
    })

    const user = req.user as LaunchpadUser
    const variantId = req.params.id
    const userName = user.idToken.name
    telemetryService.trackEvent('PRODUCT_DETAILS_PAGE', user, {
      prisonCode: user.establishment.agency_id,
    })

    const basket = {
      total: '0.70',
      itemCount: 1,
    }

    const productDetails = mockBasketItems.find((item: { id: number }) => item.id === Number(variantId))

    // added for now, remove it later.
    if (!productDetails) {
      return res.redirect(PATHS.LANDING_PAGE)
    }

    return res.render('pages/product-details-page', {
      userName,
      productDetails,
      basket,
    })
  })

  return router
}
