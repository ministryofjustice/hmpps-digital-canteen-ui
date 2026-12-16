import express, { Express } from 'express'
import createError, { NotFound } from 'http-errors'

import { randomUUID } from 'crypto'
import { LaunchpadUser } from '@ministryofjustice/hmpps-prisoner-auth'
import routes from '../index'
import nunjucksSetup from '../../utils/nunjucksSetup'
import errorHandler from '../../errorHandler'
import type { Services } from '../../services'
import AuditService, { HmppsAuditClients } from '../../services/auditService'
import { HmppsUser, PrisonUser } from '../../interfaces/hmppsUser'
import setUpWebSession from '../../middleware/setUpWebSession'
import { DigitalCanteenApiClient } from '../../data'
import CanteenService from '../../services/canteenService'
import TelemetryService from '../../services/telemetryService'
import BasketService from '../../services/basketService'
import { ApplicationInfo } from '../../applicationInfo'
import { PortalType } from '../../@types/portalTypes'

jest.mock('../../services/auditService')
jest.mock('../../data/digitalCanteenApiClient')
jest.mock('../../services/telemetryService')

const testAppInfo: ApplicationInfo = {
  applicationName: 'test',
  buildNumber: '1',
  gitRef: 'long ref',
  gitShortHash: 'short ref',
  productId: '1',
  branchName: 'main',
}

export const user: HmppsUser = {
  name: 'FIRST LAST',
  userId: 'id',
  token: 'token',
  username: 'user1',
  userUuid: '11111111-1111-1111-1111-111111111111',
  displayName: 'First Last',
  authSource: 'nomis',
  staffId: 1234,
  userRoles: [],
  establishment: {
    agency_id: 'HEI',
    name: 'Hewell',
    display_name: 'Hewell',
    youth: false,
  },
  givenName: 'FIRST',
  familyName: 'LAST',
} as PrisonUser | LaunchpadUser

export const flashProvider = jest.fn()

function appSetup(
  services: Services,
  production: boolean,
  userSupplier: () => HmppsUser,
  portalType: PortalType,
): Express {
  const app = express()

  app.set('view engine', 'njk')

  nunjucksSetup(app, testAppInfo)
  app.use(setUpWebSession())
  app.use((req, res, next) => {
    req.user = userSupplier() as Express.User
    req.flash = flashProvider
    req.portalType = portalType
    res.locals = {
      user: { ...req.user } as HmppsUser,
      isStaffPortal: portalType === 'staff',
      isPrisonerPortal: portalType === 'prisoner',
      cspNonce: '',
      csrfToken: '',
      asset_path: '',
      applicationName: '',
      environmentName: '',
      environmentNameColour: '',
    }
    next()
  })
  app.use((req, _res, next) => {
    req.id = randomUUID()
    next()
  })
  app.use(express.json())
  app.use(express.urlencoded({ extended: true }))
  app.use(routes(services))
  app.get('/error', (_req, _res, next) => next(createError(500, 'Test Error')))
  app.get('/medusa-error', (_req, _res, next) => {
    const error = createError(400, 'Bad Request')
    error.data = { status: 400, userMessage: 'Medusa service is currently unavailable' }
    next(error)
  })
  app.use((_req, _res, next) => next(new NotFound()))
  app.use(errorHandler(production))

  return app
}

export function appWithAllRoutes({
  production = false,
  services = {
    auditService: new AuditService({} as HmppsAuditClients) as jest.Mocked<AuditService>,
    canteenService: new CanteenService({} as DigitalCanteenApiClient) as jest.Mocked<CanteenService>,
    telemetryService: new TelemetryService() as jest.Mocked<TelemetryService>,
  },
  userSupplier = () => user,
  portalType = 'prisoner' as PortalType,
}: {
  production?: boolean
  services?: Partial<Services>
  userSupplier?: () => HmppsUser
  portalType?: PortalType
}): Express {
  // The session basket, with the test's product catalogue, unless the test gives its own
  const basketService = services.basketService ?? new BasketService(services.productCatalogueService)
  return appSetup({ ...services, basketService } as Services, production, userSupplier, portalType)
}
