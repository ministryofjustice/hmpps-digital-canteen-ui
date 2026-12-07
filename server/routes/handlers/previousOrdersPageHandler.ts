import { Request, Response } from 'express'
import { LaunchpadUser } from '@ministryofjustice/hmpps-prisoner-auth'
import { Page } from '../../services/auditService'
import TelemetryService from '../../services/telemetryService'
import PreviousOrdersService, { PreviousOrderRow } from '../../services/previousOrdersService'
import logger from '../../../logger'
import { PageHandler } from '../interfaces/pageHandler'

export default class PreviousOrdersPageHandler implements PageHandler {
  constructor(
    private readonly telemetryService: TelemetryService,
    private readonly previousOrdersService: PreviousOrdersService,
  ) {}

  public PAGE_NAME = Page.PREVIOUS_ORDERS_PAGE

  GET = async (req: Request, res: Response) => {
    const user = req.user as LaunchpadUser
    this.telemetryService.trackEvent('PREVIOUS_ORDERS_PAGE', user, {
      prisonCode: user.establishment.agency_id,
    })

    return res.render('pages/previous-orders-page', {
      userName: res.locals.user.displayName,
      ...(await loadPreviousOrders(this.previousOrdersService, user.userId)),
    })
  }
}

/**
 * The prisoner's previous orders. If they can't be loaded, e.g. as the API doesn't have the endpoint yet, the rest of
 * the page is still shown, with a message in place of the orders
 */
async function loadPreviousOrders(
  previousOrdersService: PreviousOrdersService,
  prisonerNumber: string,
): Promise<{ previousOrders?: PreviousOrderRow[]; previousOrdersUnavailable?: true }> {
  try {
    return { previousOrders: await previousOrdersService.getPreviousOrders(prisonerNumber) }
  } catch (error) {
    const message = 'Previous orders unavailable'
    // An API error, e.g. a 404 while the endpoint isn't built, is expected, so its status is enough. Anything else is
    // unexpected, so it's logged with its stack trace
    if (error.responseStatus) {
      logger.warn(`${message}: ${error.message} (HTTP ${error.responseStatus})`)
    } else {
      logger.warn(message, error)
    }
    return { previousOrdersUnavailable: true }
  }
}
