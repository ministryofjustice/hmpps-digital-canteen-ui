import { Request, Response } from 'express'
import { LaunchpadUser } from '@ministryofjustice/hmpps-prisoner-auth'
import { PageHandler } from '../interfaces/pageHandler'
import TelemetryService from '../../services/telemetryService'
import { Page } from '../../services/auditService'
import mockBasketItems from '../../constants/basket-data'

export default class CurrentOrderPageHandler implements PageHandler {
  constructor(private readonly telemetryService: TelemetryService) {}

  PAGE_NAME: Page.CURRENT_ORDER_PAGE

  GET = async (req: Request, res: Response) => {
    const user = req.user as LaunchpadUser
    this.telemetryService.trackEvent('CURRENT_ORDER_PAGE', user, {
      prisonCode: user.establishment.agency_id,
    })

    const orderItems = mockBasketItems
    const totalOrderPrice = (Number(orderItems[0].price) + Number(orderItems[1].price)).toFixed(2)

    return res.render('pages/current-order-page', {
      orderItems,
      totalOrderPrice,
    })
  }
}
