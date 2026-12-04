import { Router } from 'express'
import { LaunchpadUser } from '@ministryofjustice/hmpps-prisoner-auth'
import AuditService, { Page } from '../services/auditService'
import { PATHS } from '../constants/paths'
import TelemetryService from '../services/telemetryService'
import mockBasketItems from '../constants/basket-data'

export default function reviewOrderRoute(
  router: Router,
  auditService: AuditService,
  telemetryService: TelemetryService,
): Router {
  router.get(PATHS.REVIEW_ORDER_PAGE, async (req, res, _next) => {
    await auditService.logPageView(Page.REVIEW_ORDER_PAGE, {
      who: res.locals.user.username,
      correlationId: req.id,
    })

    const user = req.user as LaunchpadUser
    const userName = user.idToken.name
    telemetryService.trackEvent('REVIEW_ORDER_PAGE', user, {
      prisonCode: user.establishment.agency_id,
    })

    const balance = {
      spendBalance: Number(30).toFixed(2),
      totalBasketAmount: Number(1.9).toFixed(2),
      spendsAfterOrder: Number(28.1).toFixed(2),
    }

    const basketItems = mockBasketItems.filter(item => item.quantity > 0)

    return res.render('pages/review-order-page', {
      userName,
      basketItems,
      balance,
    })
  })

  return router
}
