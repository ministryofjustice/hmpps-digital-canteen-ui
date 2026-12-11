import { Request, Response } from 'express'
import { LaunchpadUser } from '@ministryofjustice/hmpps-prisoner-auth'
import TelemetryService from '../../services/telemetryService'
import { PageHandler } from '../interfaces/pageHandler'
import { Page } from '../../services/auditService'
import mockBasketItems from '../../constants/basket-data'

export default class ReviewOrderPageHandler implements PageHandler {
  constructor(private readonly telemetryService: TelemetryService) {}

  public PAGE_NAME = Page.REVIEW_ORDER_PAGE

  GET = async (req: Request, res: Response) => {
    const user = req.user as LaunchpadUser
    const userName = user.idToken.name
    this.telemetryService.trackEvent(Page.REVIEW_ORDER_PAGE, user, {
      prisonCode: user.establishment.agency_id,
    })

    const balance = {
      spendBalance: Number(30).toFixed(2),
      totalBasketAmount: Number(1.9).toFixed(2),
      spendsAfterOrder: Number(28.1).toFixed(2),
    }

    const basketItems = mockBasketItems

    return res.render('pages/review-order-page', {
      userName,
      basketItems,
      balance,
    })
  }
}
