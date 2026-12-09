import { dataAccess } from '../data'
import AuditService from './auditService'
import CanteenService from './canteenService'
import TelemetryService from './telemetryService'
import MedusaBasketService from './medusaBasketService'
import ProductCatalogueService from './productCatalogueService'
import PreviousOrdersService from './previousOrdersService'

export const services = () => {
  const { applicationInfo, hmppsAuditClients, digitalCanteenApiClient } = dataAccess()

  return {
    applicationInfo,
    auditService: new AuditService(hmppsAuditClients),
    telemetryService: new TelemetryService(),
    canteenService: new CanteenService(digitalCanteenApiClient),
    medusaBasketService: new MedusaBasketService(digitalCanteenApiClient),
    productCatalogueService: new ProductCatalogueService(digitalCanteenApiClient),
    previousOrdersService: new PreviousOrdersService(digitalCanteenApiClient),
  }
}

export type Services = ReturnType<typeof services>
