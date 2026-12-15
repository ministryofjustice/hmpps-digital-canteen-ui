import { Router } from 'express'

import type { Services } from '../services'
import { PATHS } from '../constants/paths'
import { requirePortal } from '../middleware/setUpPortals'
import pageRoute from './pageRoute'
import CanteenHomePageHandler from './handlers/canteenHomePageHandler'
import ProductDetailsPageHandler from './handlers/productDetailsPageHandler'
import StaffCanteenLandingHandler from './handlers/staffCanteenLandingHandler'
import OrderSubmittedConfirmationPage from './handlers/orderSubmittedConfirmationHandler'
import basketRoutes from './basketRoutes'
import sessionBasketRoutes from './basket'
import ReviewOrderPageHandler from './handlers/reviewOrderPageHandler'

export default function routes({
  auditService,
  telemetryService,
  medusaBasketService,
  productCatalogueService,
  canteenService,
  basketService,
}: Services): Router {
  const router = Router()

  // Every page must be added with route(), so that every request to it is audited
  const route = pageRoute(router, auditService)

  // Not a page: redirects to the landing page for the portal
  router.get('/', async (req, res, _next) => {
    res.redirect(req.portalType === 'staff' ? PATHS.STAFF_LANDING_PAGE : PATHS.LANDING_PAGE)
  })

  // Prisoner portal routes
  route(
    PATHS.LANDING_PAGE,
    new CanteenHomePageHandler(telemetryService, productCatalogueService, canteenService, basketService),
  )
  route(
    PATHS.PRODUCT_DETAILS_PAGE,
    new ProductDetailsPageHandler(telemetryService, productCatalogueService, basketService),
  )
  route(PATHS.ORDER_SUBMITTED_CONFIRMATION_PAGE, new OrderSubmittedConfirmationPage(telemetryService))
  route(
    PATHS.REVIEW_ORDER_PAGE,
    new ReviewOrderPageHandler(telemetryService, canteenService, productCatalogueService, basketService),
  )
  basketRoutes(router, auditService, medusaBasketService)
  sessionBasketRoutes(router, auditService, basketService)

  // Staff portal routes
  route(PATHS.STAFF_LANDING_PAGE, new StaffCanteenLandingHandler(telemetryService), requirePortal('staff'))

  return router
}
