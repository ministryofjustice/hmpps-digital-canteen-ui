import { Request, Response } from 'express'
import { LaunchpadUser } from '@ministryofjustice/hmpps-prisoner-auth'
import TelemetryService from '../../services/telemetryService'
import { PageHandler } from '../interfaces/pageHandler'
import { Page } from '../../services/auditService'
import CanteenService from '../../services/canteenService'
import { toPounds } from '../../utils/utils'
import ProductCatalogueService from '../../services/productCatalogueService'
import BasketService from '../../services/basketService'

export default class ReviewOrderPageHandler implements PageHandler {
  constructor(
    private readonly telemetryService: TelemetryService,
    private readonly canteenService: CanteenService,
    private readonly productCatalogueService: ProductCatalogueService,
    private readonly basketService: BasketService,
  ) {}

  public PAGE_NAME = Page.REVIEW_ORDER_PAGE

  GET = async (req: Request, res: Response) => {
    const user = req.user as LaunchpadUser
    const userName = user.idToken.name
    this.telemetryService.trackEvent(Page.REVIEW_ORDER_PAGE, user, {
      prisonCode: user.establishment.agency_id,
    })

    const prisonerBalances = await this.canteenService.retrievePrisonerBalance(user.userId)
    const spendsBalanceInPounds = toPounds(prisonerBalances.spendsPence)

    const basketItems = await this.basketService.getSummary(req.session)
    const spendAfterOrder = prisonerBalances.spendsPence - Number(basketItems.total)

    const balance = {
      spendBalance: Number(spendsBalanceInPounds).toFixed(2),
      totalBasketAmount: Number(basketItems.total).toFixed(2),
      spendsAfterOrder: Number(toPounds(spendAfterOrder)).toFixed(2),
    }

    return res.render('pages/review-order-page', {
      userName,
      basketItems: basketItems.lines,
      balance,
      returnTo: req.originalUrl,
    })
  }
}
