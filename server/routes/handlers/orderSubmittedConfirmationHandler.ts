import { Request, Response } from 'express'
import { LaunchpadUser } from '@ministryofjustice/hmpps-prisoner-auth'
import TelemetryService from '../../services/telemetryService'
import { PageHandler } from '../interfaces/pageHandler'
import { Page } from '../../services/auditService'

export default class OrderSubmittedConfirmationPageHandler implements PageHandler {
  constructor(private readonly telemetryService: TelemetryService) {}

  public PAGE_NAME = Page.ORDER_SUBMITTED_CONFIRMATION_PAGE

  GET = async (req: Request, res: Response) => {
    const user = req.user as LaunchpadUser
    this.telemetryService.trackEvent('ORDER_SUBMITTED_CONFIRMATION_PAGE', user, {
      prisonCode: user.establishment.agency_id,
    })

    // todo: implement retrieving order items, may be session, may be api call TBC
    const orderItems = [
      {
        name: 'Eco Orange Squash 1L (V)',
        description: 'Concentrate orange squash with 30% fruit from concentrate and puree with sweeteners',
        quantity: 1,
        price: '0.70',
      },
      {
        name: 'Banana',
        description: 'Its a banana',
        quantity: 1,
        price: '0.50',
      },
      {
        name: 'Apple',
        description: 'Also just an apple',
        quantity: 2,
        price: '0.50',
      },
    ]
    // todo: implement other order info, may come from same source as order items
    const orderDate = '20 Feb 2026 at 11:00'
    const orderTotal = 2.2
    // todo: implement spends, I suspect will need API calls, as we need accurate data (can be modified by other service etc)
    const spends = 30
    const spendsAfterOrder = spends - orderTotal

    // todo: update link "your order" placeholder currently /order-history

    return res.render('pages/order-submitted-page', {
      orderDate,
      orderItems,
      orderTotal: orderTotal.toFixed(2),
      spends: spends.toFixed(2),
      spendsAfterOrder: spendsAfterOrder.toFixed(2),
    })
  }
}
