import { Request, Response } from 'express'
import { LaunchpadUser } from '@ministryofjustice/hmpps-prisoner-auth'
import { Page } from '../../services/auditService'
import TelemetryService from '../../services/telemetryService'
import ProductCatalogueService, {
  canteenHref,
  ProductCatalogue,
  ProductCatalogueRequest,
} from '../../services/productCatalogueService'
import buildPagination, { GovukPagination } from '../../utils/pagination'
import logger from '../../../logger'
import { PageHandler } from '../interfaces/pageHandler'
import { toPounds } from '../../utils/utils'
import CanteenService from '../../services/canteenService'
import BasketService from '../../services/basketService'

export default class CanteenHomePageHandler implements PageHandler {
  constructor(
    private readonly telemetryService: TelemetryService,
    private readonly productCatalogueService: ProductCatalogueService,
    private readonly canteenService: CanteenService,
    private readonly basketService: BasketService,
  ) {}

  public PAGE_NAME = Page.CANTEEN_HOME_PAGE

  GET = async (req: Request, res: Response) => {
    const user = req.user as LaunchpadUser
    this.telemetryService.trackEvent('CANTEEN_HOME_PAGE', user, {
      prisonCode: user.establishment.agency_id,
    })

    const prisonerBalances = await this.canteenService.retrievePrisonerBalance(user.userId)
    const spendsBalanceInPounds = toPounds(prisonerBalances.spendsPence)

    const catalogue = await loadProductCatalogue(this.productCatalogueService, {
      prisonId: user.establishment.agency_id,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      page: Number.parseInt(req.query.page as string, 10) || 1,
    })

    // A page past the last, e.g. from an old link: show the last page
    const { productCatalogue } = catalogue
    if (productCatalogue && productCatalogue.totalPages > 0 && productCatalogue.page > productCatalogue.totalPages) {
      return res.redirect(canteenHref({ category: productCatalogue.category, page: productCatalogue.totalPages }))
    }

    return res.render('pages/canteen-home-page', {
      userName: res.locals.user.displayName,
      basket: await this.basketService.getSummary(req.session),
      hoursRemaining: 24,
      spendBalance: spendsBalanceInPounds,
      ...catalogue,
      // Each product's quantity in the basket, for its basket control
      productCatalogue: productCatalogue && {
        ...productCatalogue,
        products: await this.basketService.withQuantities(req.session, productCatalogue.products),
      },
      // Where the basket controls return to after a change: this page, with its category and page
      returnTo: req.originalUrl,
    })
  }
}

/**
 * The product catalogue and its page links. If the catalogue can't be loaded, e.g. as the API doesn't have the product
 * endpoints yet, the rest of the page is still shown, with a message in place of the products
 */
async function loadProductCatalogue(
  productCatalogueService: ProductCatalogueService,
  request: ProductCatalogueRequest,
): Promise<{ productCatalogue?: ProductCatalogue; pagination?: GovukPagination; productCatalogueUnavailable?: true }> {
  try {
    const productCatalogue = await productCatalogueService.getProductCatalogue(request)
    const pagination = buildPagination(productCatalogue.page, productCatalogue.totalPages, page =>
      canteenHref({ category: productCatalogue.category, page }),
    )
    return { productCatalogue, pagination }
  } catch (error) {
    const message = `Product catalogue unavailable for prison ${request.prisonId}`
    // An API error, e.g. a 404 while the endpoints aren't built, is expected, so its status is enough. Anything else
    // is unexpected, so it's logged with its stack trace
    if (error.responseStatus) {
      logger.warn(`${message}: ${error.message} (HTTP ${error.responseStatus})`)
    } else {
      logger.warn(message, error)
    }
    return { productCatalogueUnavailable: true }
  }
}
