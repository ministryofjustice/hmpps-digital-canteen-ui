import { Request, Response } from 'express'
import { LaunchpadUser } from '@ministryofjustice/hmpps-prisoner-auth'
import { Page } from '../../services/auditService'
import TelemetryService from '../../services/telemetryService'
import { PageHandler } from '../interfaces/pageHandler'

export default class CanteenHomePageHandler implements PageHandler {
  constructor(private readonly telemetryService: TelemetryService) {}

  public PAGE_NAME = Page.CANTEEN_HOME_PAGE

  GET = async (req: Request, res: Response) => {
    const user = req.user as LaunchpadUser
    this.telemetryService.trackEvent('CANTEEN_HOME_PAGE', user, {
      prisonCode: user.establishment.agency_id,
    })

    const basket = {
      total: '10.00',
      itemCount: 10,
    }

    return res.render('pages/canteen-home-page', {
      userName: res.locals.user.displayName,
      basket,
      hoursRemaining: 24,
      spendBalance: '30.00',
    })
  }
}
