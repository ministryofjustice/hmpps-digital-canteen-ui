import { Router } from 'express'

import type { Services } from '../services'
import { PATHS } from '../constants/paths'
import { requirePortal } from '../middleware/setUpPortals'
import pageRoute from './pageRoute'
import CanteenHomePageHandler from './handlers/canteenHomePageHandler'
import ProductDetailsPageHandler from './handlers/productDetailsPageHandler'
import PreviousOrdersPageHandler from './handlers/previousOrdersPageHandler'
import PreviousOrderDetailsPageHandler from './handlers/previousOrderDetailsPageHandler'
import StaffCanteenLandingHandler from './handlers/staffCanteenLandingHandler'
import basketRoutes from './basketRoutes'
import sessionBasketRoutes from './basket'

export default function routes({
  auditService,
  telemetryService,
  medusaBasketService,
  productCatalogueService,
  previousOrdersService,
}: Services): Router {
  const router = Router()

  // Every page must be added with route(), so that every request to it is audited
  const route = pageRoute(router, auditService)

  // Not a page: redirects to the landing page for the portal
  router.get('/', async (req, res, _next) => {
    res.redirect(req.portalType === 'staff' ? PATHS.STAFF_LANDING_PAGE : PATHS.LANDING_PAGE)
  })

  // Prisoner portal routes
  route(PATHS.LANDING_PAGE, new CanteenHomePageHandler(telemetryService, productCatalogueService))
  route(PATHS.PRODUCT_DETAILS_PAGE, new ProductDetailsPageHandler(telemetryService))
  route(PATHS.PREVIOUS_ORDERS_PAGE, new PreviousOrdersPageHandler(telemetryService, previousOrdersService))
  route(PATHS.PREVIOUS_ORDER_DETAILS_PAGE, new PreviousOrderDetailsPageHandler(telemetryService, previousOrdersService))
  basketRoutes(router, auditService, medusaBasketService)
  sessionBasketRoutes(router, auditService)

  // Staff portal routes
  route(PATHS.STAFF_LANDING_PAGE, new StaffCanteenLandingHandler(telemetryService), requirePortal('staff'))

  return router
}
