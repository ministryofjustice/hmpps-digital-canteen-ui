import request from 'supertest'
import { appWithAllRoutes, user } from '../testutils/appSetup'
import AuditService, {
  AuditAction,
  AuditedUserGroup,
  AuditOutcome,
  Page,
  SubjectType,
} from '../../services/auditService'
import TelemetryService from '../../services/telemetryService'
import PreviousOrdersService, { PreviousOrdersClient } from '../../services/previousOrdersService'
import digitalCanteenApiMocks from '../../data/mocks/digitalCanteenApiMocks'
import { HmppsUser } from '../../interfaces/hmppsUser'

jest.mock('../../services/auditService')
jest.mock('../../services/telemetryService')

// As Launchpad signs prisoners in: username and userId are the prisoner number
const prisonerUser = {
  ...user,
  authSource: 'prisoner-auth',
  username: 'A1234BC',
  userId: 'A1234BC',
  displayName: 'John Smith',
} as HmppsUser

const auditService = new AuditService(null) as jest.Mocked<AuditService>
const telemetryService = new TelemetryService() as jest.Mocked<TelemetryService>

// The mock API responses' orders, so the tests use the same data as dev
const mockOrdersClient: PreviousOrdersClient = {
  getPreviousOrders: digitalCanteenApiMocks.getPreviousOrders.mock,
  getPreviousOrderDetails: digitalCanteenApiMocks.getPreviousOrderDetails.mock,
}

const appWith = (client: PreviousOrdersClient = mockOrdersClient) =>
  appWithAllRoutes({
    services: { auditService, telemetryService, previousOrdersService: new PreviousOrdersService(client) },
    userSupplier: () => prisonerUser,
  })

const ORDER_URL = '/canteen/previous-orders/order_01MOCK0008'

const getPage = async (client?: PreviousOrdersClient) =>
  (await request(appWith(client)).get(ORDER_URL).expect(200)).text

const textOf = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()

const orderInformation = (html: string) =>
  [
    ...html.matchAll(
      /<dt class="govuk-summary-list__key">([\s\S]*?)<\/dt>\s*<dd class="govuk-summary-list__value">([\s\S]*?)<\/dd>/g,
    ),
  ].map(([, key, value]) => [textOf(key), textOf(value)])

const itemsTable = (html: string) => html.match(/<table[^>]*data-qa="order-items"[\s\S]*?<\/table>/)[0]

const itemRows = (html: string) =>
  [...itemsTable(html).matchAll(/<tr class="govuk-table__row">([\s\S]*?)<\/tr>/g)].map(([, row]) => row).slice(1)

afterEach(() => {
  jest.resetAllMocks()
})

describe('GET /canteen/previous-orders/:id', () => {
  it("shows the prisoner's name, and the Previous orders tab as selected", async () => {
    const html = await getPage()

    expect(html).toMatch(/<h1 class="govuk-heading-l">John Smith&#39;s Canteen<\/h1>/)
    expect(html).toMatch(/<a class="moj-sub-navigation__link" aria-current="page" href="\/canteen\/previous-orders">/)
    expect(html).toMatch(/<title>\s*Order details - John Smith&#39;s Canteen - GOV.UK\s*<\/title>/)
    expect(telemetryService.trackEvent).toHaveBeenCalledWith('PREVIOUS_ORDER_DETAILS_PAGE', expect.anything(), {
      prisonCode: 'HEI',
    })
  })

  it('shows the Order details heading, and the order information', async () => {
    const html = await getPage()

    expect(html).toMatch(/<h2 class="govuk-heading-m" id="order-details-heading">Order details<\/h2>/)
    expect(html).toMatch(/<h3 class="govuk-summary-card__title">\s*Order information\s*<\/h3>/)
    expect(orderInformation(html)).toEqual([
      ['Order date', '22 April 2026'],
      ['Order status', 'In progress'],
      ['Order total', '£6.04'],
    ])
  })

  it('shows the Item, Quantity and Price column headings', async () => {
    const headings = [
      ...itemsTable(await getPage()).matchAll(
        /<th scope="col" class="govuk-table__header[^"]*"[^>]*>([\s\S]*?)<\/th>/g,
      ),
    ].map(([, heading]) => textOf(heading))

    expect(headings).toEqual(['Item', 'Quantity', 'Price'])
  })

  it('shows each product with its image, name, description, quantity and price for that quantity', async () => {
    const rows = itemRows(await getPage())

    expect(rows.map(textOf)).toEqual([
      'Blackcurrant Squash 1L Concentrated blackcurrant squash with no added sugar 1 £ 1.45',
      'Chocolate Chip Cookies Crunchy cookies with milk chocolate chips 2 £ 2.00',
      '1st Class Stamp Royal Mail first class stamp 3 £ 1.89',
      'Cotton Buds 100 Pack Cotton buds with paper stems 1 £ 0.70',
    ])
    expect(rows[0]).toContain(
      '<img class="app-order-item__image" src="/assets/images/products/placeholder.svg" alt="" loading="lazy">',
    )
    expect(rows[0]).toContain(
      '<a class="govuk-link" href="/canteen/product/blackcurrant-squash-1l">Blackcurrant Squash 1L</a>',
    )
  })

  it('can be sorted by item, quantity or price, with price sorted by its amount', async () => {
    const table = itemsTable(await getPage())

    expect(table).toMatch(/<table class="govuk-table app-order-items"[^>]*data-module="moj-sortable-table"/)
    expect(table.match(/<th scope="col" class="govuk-table__header"[^>]*aria-sort="none"/g)).toHaveLength(3)
    expect(itemRows(table)[0]).toMatch(/<td class="govuk-table__cell"[^>]*data-sort-value="145">\s*£ 1.45/)
  })

  it('has a Go back button to the previous orders', async () => {
    const html = await getPage()

    expect(html).toMatch(
      /<a href="\/canteen\/previous-orders" role="button"[^>]*class="govuk-button govuk-button--secondary"[^>]*data-qa="go-back"[^>]*>\s*Go back\s*<\/a>/,
    )
  })

  it('audits the view, with the order viewed, against the prisoner audit queue', async () => {
    await request(appWith()).get(ORDER_URL).expect(200)

    const subject = { who: 'A1234BC', subjectId: 'A1234BC', subjectType: SubjectType.PRISONER_ID }
    expect(auditService.logEvent.mock.calls).toEqual([
      [
        AuditAction.VIEW,
        Page.PREVIOUS_ORDER_DETAILS_PAGE,
        AuditOutcome.ATTEMPT,
        { ...subject, correlationId: expect.any(String) },
        AuditedUserGroup.PRISONER,
      ],
      [
        AuditAction.VIEW,
        Page.PREVIOUS_ORDER_DETAILS_PAGE,
        AuditOutcome.SUCCESS,
        { ...subject, correlationId: expect.any(String), details: { entityId: 'order_01MOCK0008' } },
        AuditedUserGroup.PRISONER,
      ],
    ])
  })

  it("responds 404, and audits the failure, for an order the prisoner doesn't have", async () => {
    await request(appWith()).get('/canteen/previous-orders/order_unknown').expect(404)

    expect(auditService.logEvent).toHaveBeenLastCalledWith(
      AuditAction.VIEW,
      Page.PREVIOUS_ORDER_DETAILS_PAGE,
      AuditOutcome.FAILURE,
      expect.objectContaining({ details: { entityId: 'order_unknown', failureReason: 'Order not found' } }),
      AuditedUserGroup.PRISONER,
    )
  })

  it.each([
    ['the API returns 500', Object.assign(new Error('Internal Server Error'), { responseStatus: 500 })],
    ['the API times out', new Error('Timeout')],
  ])('still shows the page, with a message in place of the order, when %s', async (_when, error) => {
    const html = await getPage({ ...mockOrdersClient, getPreviousOrderDetails: () => Promise.reject(error) })

    expect(textOf(html)).toContain("This order can't be shown at the moment")
    expect(html).toMatch(/<h2 class="govuk-heading-m" id="order-details-heading">Order details<\/h2>/)
    expect(html).not.toContain('data-qa="order-information"')
    expect(html).not.toContain('data-qa="order-items"')
    expect(html).toContain('data-qa="go-back"')
  })
})
