import { Request, Response } from 'express'
import createError from 'http-errors'
import { LaunchpadUser } from '@ministryofjustice/hmpps-prisoner-auth'
import { Page } from '../../services/auditService'
import TelemetryService from '../../services/telemetryService'
import PreviousOrdersService, { PreviousOrderDetailsView } from '../../services/previousOrdersService'
import { PATHS } from '../../constants/paths'
import logger from '../../../logger'
import { PageHandler } from '../interfaces/pageHandler'

export default class PreviousOrderDetailsPageHandler implements PageHandler {
  constructor(
    private readonly telemetryService: TelemetryService,
    private readonly previousOrdersService: PreviousOrdersService,
  ) {}

  public PAGE_NAME = Page.PREVIOUS_ORDER_DETAILS_PAGE

  GET = async (req: Request, res: Response) => {
    const user = req.user as LaunchpadUser
    const orderId = req.params.id as string
    // The order viewed, in the audit outcome
    res.locals.auditDetails = { entityId: orderId }
    this.telemetryService.trackEvent('PREVIOUS_ORDER_DETAILS_PAGE', user, {
      prisonCode: user.establishment.agency_id,
    })

    return res.render('pages/previous-order-details-page', {
      userName: res.locals.user.displayName,
      previousOrdersHref: PATHS.PREVIOUS_ORDERS_PAGE,
      ...(await loadOrderDetails(this.previousOrdersService, user.userId, orderId)),
    })
  }
}

/**
 * The order's details. The API responds 404 for an order the prisoner doesn't have, e.g. from an edited link, so the
 * page is a 404. That includes where the API doesn't have the endpoint yet and mocks aren't used, i.e. preprod and prod,
 * where the previous orders can't be loaded either, so there's no View button to get here.
 * If the order can't be loaded for another reason, e.g. the API is down, the rest of the page is still shown, with a
 * message in place of the order
 */
async function loadOrderDetails(
  previousOrdersService: PreviousOrdersService,
  prisonerNumber: string,
  orderId: string,
): Promise<{ order?: PreviousOrderDetailsView; orderUnavailable?: true }> {
  try {
    return { order: await previousOrdersService.getPreviousOrderDetails(prisonerNumber, orderId) }
  } catch (error) {
    if (error.responseStatus === 404) {
      throw createError(404, 'Order not found')
    }
    const message = 'Previous order details unavailable'
    // An API error's status is enough. Anything else is unexpected, so it's logged with its stack trace
    if (error.responseStatus) {
      logger.warn(`${message}: ${error.message} (HTTP ${error.responseStatus})`)
    } else {
      logger.warn(message, error)
    }
    return { orderUnavailable: true }
  }
}
