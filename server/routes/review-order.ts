import { Router } from 'express'
import { LaunchpadUser } from '@ministryofjustice/hmpps-prisoner-auth'
import AuditService, { Page } from '../services/auditService'
import { PATHS } from '../constants/paths'
import TelemetryService from '../services/telemetryService'

export default function reviewOrderRoute(
  router: Router,
  auditService: AuditService,
  telemetryService: TelemetryService,
): Router {
  router.get(PATHS.CHECKOUT_ORDER_PAGE, async (req, res, _next) => {
    await auditService.logPageView(Page.REVIEW_ORDER_PAGE, {
      who: res.locals.user.username,
      correlationId: req.id,
    })

    const user = req.user as LaunchpadUser
    const userName = user.idToken.name
    telemetryService.trackEvent('REVIEW_ORDER_PAGE', user, {
      prisonCode: user.establishment.agency_id,
    })

    const basketItems = [
      {
        id: 1,
        name: 'Eco Orange Squash 1L (V)',
        description: 'Concentrate orange squash with 30% fruit from concentrate and puree with sweeteners',
        image: '/assets/images/eco-orange-squash.png',
        quantity: 1,
        price: '0.70',
      },
      {
        id: 2,
        name: 'Apple Juice 1L',
        description: 'Pressed apple juice from concentrate',
        image: '/assets/images/eco-orange-squash.png',
        quantity: 2,
        price: '1.20',
      },
    ]

    const balance = {
      spendBalance: Number(30).toFixed(2),
      totalBasketAmount: Number(1.9).toFixed(2),
      spendsAfterOrder: Number(28.9).toFixed(2),
    }

    return res.render('pages/review-order-page', {
      userName,
      basketItems,
      balance,
    })
  })

  return router
}
