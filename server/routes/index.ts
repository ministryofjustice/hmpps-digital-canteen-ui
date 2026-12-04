import { Router } from 'express'

import type { Services } from '../services'
import canteenRoutes from './canteen-home-page'
import basketRoutes from './basket'
import staffCanteenRoutes from './staff-canteen-landing'
import { PATHS } from '../constants/paths'
import { requirePortal } from '../middleware/setUpPortals'
import productDetailsPage from './product-details-page'
import previousOrdersRoutes from './previous-orders'

export default function routes({
  auditService,
  telemetryService,
  productCatalogueService,
  previousOrdersService,
}: Services): Router {
  const router = Router()

  router.get('/', async (req, res, _next) => {
    res.redirect(req.portalType === 'staff' ? PATHS.STAFF_LANDING_PAGE : PATHS.LANDING_PAGE)
  })

  // Prisoner portal routes
  canteenRoutes(router, auditService, telemetryService, productCatalogueService)
  basketRoutes(router)
  productDetailsPage(router, auditService, telemetryService)
  previousOrdersRoutes(router, auditService, telemetryService, previousOrdersService)

  // Staff portal routes
  staffCanteenRoutes(router, auditService, telemetryService, requirePortal('staff'))

  return router
}
