import { Request, Response } from 'express'
import createError from 'http-errors'
import { LaunchpadUser } from '@ministryofjustice/hmpps-prisoner-auth'
import { Page } from '../../services/auditService'
import TelemetryService from '../../services/telemetryService'
import ProductCatalogueService from '../../services/productCatalogueService'
import BasketService from '../../services/basketService'
import { PageHandler } from '../interfaces/pageHandler'

// Ingredients and nutrition aren't in the product catalogue API yet, so every product shows this example until they are
const EXAMPLE_INGREDIENTS =
  'Water, Orange Fruit from Concentrate (20%), Acid (Citric Acid), Acidity Regulator (Sodium Citrate),' +
  ' Natural Orange Flavouring with other Natural Flavourings, Sweeteners (Acesulfame K, Sucralose), ' +
  'Stabilisers (Cellulose Gum, Sucrose Acetate Isobutyrate), Preservatives (Potassium Sorbate, ' +
  'Sodium Metabisulphite), Emulsifier (Glycerol Esters of Wood Rosins), Natural Colour (Carotenes)'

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

    const nutritionDetails = {
      description: 'per 250ml serving (diluted) Typical Values',
      nutritionData: [
        {
          title: 'Energy',
          value1: '16kJ',
          value2: '4kcal',
          percentage: '<1%',
          isEnergy: true,
        },
        {
          title: 'Fat',
          value1: '<0.5g',
          value2: 'Low',
          percentage: '<1%',
        },
        {
          title: 'Saturates',
          value1: '<0.1g',
          value2: 'Low',
          percentage: '<1%',
        },
        {
          title: 'Sugars',
          value1: '<0.5g',
          value2: 'Low',
          percentage: '1%',
        },
        {
          title: 'Salt',
          value1: '<0.05g',
          value2: 'Low',
          percentage: '1%',
        },
      ],
    }

    const productDetails = {
      ...productWithQuantity,
      ingredients: EXAMPLE_INGREDIENTS,
      nutritionDetails,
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
