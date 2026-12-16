import { dataAccess } from '../data'
import AuditService from './auditService'
import CanteenService from './canteenService'
import TelemetryService from './telemetryService'
import MedusaBasketService from './medusaBasketService'
import ProductCatalogueService from './productCatalogueService'
import BasketService from './basketService'

export const services = () => {
  const { applicationInfo, hmppsAuditClients, digitalCanteenApiClient } = dataAccess()

  const productCatalogueService = new ProductCatalogueService(digitalCanteenApiClient)

  return {
    applicationInfo,
    auditService: new AuditService(hmppsAuditClients),
    telemetryService: new TelemetryService(),
    canteenService: new CanteenService(digitalCanteenApiClient),
    medusaBasketService: new MedusaBasketService(digitalCanteenApiClient),
    productCatalogueService,
    basketService: new BasketService(productCatalogueService),
  }
}

export type Services = ReturnType<typeof services>
