import { Request, Response } from 'express'
import createError from 'http-errors'
import { LaunchpadUser } from '@ministryofjustice/hmpps-prisoner-auth'
import { Page } from '../../services/auditService'
import TelemetryService from '../../services/telemetryService'
import ProductCatalogueService from '../../services/productCatalogueService'
import BasketService from '../../services/basketService'
import { PageHandler } from '../interfaces/pageHandler'

export default class ProductDetailsPageHandler implements PageHandler {
  constructor(
    private readonly telemetryService: TelemetryService,
    private readonly productCatalogueService: ProductCatalogueService,
    private readonly basketService: BasketService,
  ) {}

  public PAGE_NAME = Page.PRODUCT_DETAILS_PAGE

  GET = async (req: Request, res: Response) => {
    const user = req.user as LaunchpadUser
    this.telemetryService.trackEvent('PRODUCT_DETAILS_PAGE', user, {
      prisonCode: user.establishment.agency_id,
    })

    const product = await this.productCatalogueService.getProduct({
      prisonId: user.establishment.agency_id,
      productId: req.params.id as string,
    })
    if (!product) {
      // E.g. an old or mistyped link, or a product the prison doesn't sell
      throw createError(404, 'Product not found')
    }
    const [productWithQuantity] = await this.basketService.withQuantities(req.session, [product])

    const productDetails = {
      ...productWithQuantity,
      ingredients: product.ingredients,
      nutrition: product.nutrition,
    }

    return res.render('pages/product-details-page', {
      userName: res.locals.user.displayName,
      productDetails,
      basket: await this.basketService.getSummary(req.session),
      // Where the basket control returns to after a change: this page
      returnTo: req.originalUrl,
    })
  }
}
