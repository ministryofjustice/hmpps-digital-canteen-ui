import type { Express } from 'express'
import request from 'supertest'
import { LaunchpadUser } from '@ministryofjustice/hmpps-prisoner-auth'
import { appWithAllRoutes, user } from '../testutils/appSetup'
import AuditService, {
  AuditAction,
  AuditedUserGroup,
  AuditOutcome,
  Page,
  SubjectType,
} from '../../services/auditService'
import TelemetryService from '../../services/telemetryService'

jest.mock('../../services/auditService')
jest.mock('../../services/telemetryService')

const auditService = new AuditService(null) as jest.Mocked<AuditService>
const telemetryService = new TelemetryService() as jest.Mocked<TelemetryService>

const prisonerUser = {
  ...user,
  authSource: 'prisoner-auth',
  username: 'A1234BC',
  userId: 'A1234BC',
  displayName: 'John Smith',
} as LaunchpadUser

const appFor = (signedInUser: LaunchpadUser): Express =>
  appWithAllRoutes({
    services: {
      auditService,
      telemetryService,
    },
    userSupplier: () => signedInUser,
  })

afterEach(() => {
  jest.resetAllMocks()
})

describe('GET /canteen/order-submitted', () => {
  it('renders the confirmation page with order details', async () => {
    const res = await request(appFor(prisonerUser)).get('/canteen/order-submitted').expect(200)

    expect(res.text).toContain('Canteen order submitted')
    expect(res.text).toContain('Order details')
    expect(res.text).toContain('Your money')
    expect(res.text).toContain('What happens next')
    expect(telemetryService.trackEvent).toHaveBeenCalledWith('ORDER_SUBMITTED_CONFIRMATION_PAGE', expect.anything(), {
      prisonCode: 'HEI',
    })
  })

  it('audits the view attempt and success for a prisoner user', async () => {
    await request(appFor(prisonerUser)).get('/canteen/order-submitted').expect(200)

    const expectedEventDetails = {
      who: 'A1234BC',
      subjectId: 'A1234BC',
      subjectType: SubjectType.PRISONER_ID,
      correlationId: expect.any(String),
    }

    expect(auditService.logEvent).toHaveBeenCalledTimes(2)
    expect(auditService.logEvent).toHaveBeenNthCalledWith(
      1,
      AuditAction.VIEW,
      Page.ORDER_SUBMITTED_CONFIRMATION_PAGE,
      AuditOutcome.ATTEMPT,
      expectedEventDetails,
      AuditedUserGroup.PRISONER,
    )
    expect(auditService.logEvent).toHaveBeenNthCalledWith(
      2,
      AuditAction.VIEW,
      Page.ORDER_SUBMITTED_CONFIRMATION_PAGE,
      AuditOutcome.SUCCESS,
      expectedEventDetails,
      AuditedUserGroup.PRISONER,
    )
  })

  it('audits the view attempt and failure when the page fails', async () => {
    telemetryService.trackEvent.mockImplementation(() => {
      throw new Error('Telemetry failed')
    })

    await request(appFor(prisonerUser)).get('/canteen/order-submitted').expect(500)

    expect(auditService.logEvent).toHaveBeenCalledTimes(2)
    expect(auditService.logEvent).toHaveBeenLastCalledWith(
      AuditAction.VIEW,
      Page.ORDER_SUBMITTED_CONFIRMATION_PAGE,
      AuditOutcome.FAILURE,
      expect.objectContaining({ details: { failureReason: 'Telemetry failed' } }),
      AuditedUserGroup.PRISONER,
    )
  })
})
