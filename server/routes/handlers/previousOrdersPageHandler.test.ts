import request from 'supertest'
import { appWithAllRoutes, user } from '../testutils/appSetup'
import AuditService from '../../services/auditService'
import TelemetryService from '../../services/telemetryService'
import PreviousOrdersService, { PreviousOrdersClient } from '../../services/previousOrdersService'
import digitalCanteenApiMocks from '../../data/mocks/digitalCanteenApiMocks'
import { HmppsUser } from '../../interfaces/hmppsUser'

jest.mock('../../services/auditService')
jest.mock('../../services/telemetryService')

const prisonerUser = { ...user, displayName: 'John Smith' } as HmppsUser

// The mock API responses' previous orders (8 orders), so the tests use the same data as dev
const mockOrdersClient: PreviousOrdersClient = {
  getPreviousOrders: digitalCanteenApiMocks.getPreviousOrders.mock,
  getPreviousOrderDetails: digitalCanteenApiMocks.getPreviousOrderDetails.mock,
}

const appWith = (client: PreviousOrdersClient) =>
  appWithAllRoutes({
    services: {
      auditService: new AuditService(null) as jest.Mocked<AuditService>,
      telemetryService: new TelemetryService() as jest.Mocked<TelemetryService>,
      previousOrdersService: new PreviousOrdersService(client),
    },
    userSupplier: () => prisonerUser,
  })

const getPage = async (client = mockOrdersClient) =>
  (await request(appWith(client)).get('/canteen/previous-orders').expect(200)).text

const textOf = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()

const tableRows = (html: string) =>
  [...html.matchAll(/<tr class="govuk-table__row">([\s\S]*?)<\/tr>/g)].map(([, row]) => row).slice(1)

describe('GET /canteen/previous-orders', () => {
  it("shows the prisoner's name, and the Previous orders tab as selected", async () => {
    const html = await getPage()

    expect(html).toMatch(/<h1 class="govuk-heading-l">John Smith&#39;s Canteen<\/h1>/)
    expect(html).toMatch(/<a class="moj-sub-navigation__link" aria-current="page" href="\/canteen\/previous-orders">/)
    expect(html.match(/aria-current="page"/g)).toHaveLength(1)
    expect(html).toMatch(/<title>\s*Previous orders - John Smith&#39;s Canteen - GOV.UK\s*<\/title>/)
  })

  it('links back to Launchpad', async () => {
    const app = appWith(mockOrdersClient)
    // Set by app.ts in the real app, from LAUNCHPAD_URL
    app.locals.launchpadHome = 'https://launchpad.example/'

    const html = (await request(app).get('/canteen/previous-orders').expect(200)).text

    expect(html).toMatch(/<a href="https:\/\/launchpad.example\/" class="govuk-back-link">Back to Launchpad<\/a>/)
  })

  it('shows the Previous orders heading and the column headings', async () => {
    const html = await getPage()

    expect(html).toMatch(/<h2 class="govuk-heading-m" id="previous-orders-heading">Previous orders<\/h2>/)
    const headings = [...html.matchAll(/<th scope="col" class="govuk-table__header[^"]*">([\s\S]*?)<\/th>/g)].map(
      ([, heading]) => textOf(heading),
    )
    expect(headings).toEqual(['Order date', 'Order status', 'Action'])
    // The table is named by the heading, for screen reader users moving between tables
    expect(html).toMatch(/<table[^>]*aria-labelledby="previous-orders-heading"/)
  })

  it('shows each order, newest first, with its date, status and View button', async () => {
    const rows = tableRows(await getPage())

    expect(rows).toHaveLength(8)
    expect(rows.map(textOf)).toEqual([
      '22 April 2026 In progress View order CAN-1008 from 22 April 2026',
      '22 April 2026 In progress View order CAN-1007 from 22 April 2026',
      '15 April 2026 Delivered View order CAN-1006 from 15 April 2026',
      '14 April 2026 Delivered View order CAN-1005 from 14 April 2026',
      '7 April 2026 Delivered View order CAN-1004 from 7 April 2026',
      '6 April 2026 Cancelled View order CAN-1003 from 6 April 2026',
      '5 April 2026 Delivered View order CAN-1002 from 5 April 2026',
      '1 April 2026 Delivered View order CAN-1001 from 1 April 2026',
    ])
    expect(rows[0]).toMatch(
      /<a href="\/canteen\/previous-orders\/order_01MOCK0008" role="button"[^>]*class="govuk-button govuk-button--secondary/,
    )
  })

  it('says there are no previous orders when there are none', async () => {
    const html = await getPage({ ...mockOrdersClient, getPreviousOrders: async () => ({ orders: [] }) })

    expect(html).toContain('You have no previous orders.')
    expect(html).not.toContain('data-qa="previous-orders"')
  })

  it.each([
    ['the API returns 404', Object.assign(new Error('Not Found'), { responseStatus: 404 })],
    ['the API times out', new Error('Timeout')],
  ])('still shows the page, with a message in place of the orders, when %s', async (_when, error) => {
    const html = await getPage({ ...mockOrdersClient, getPreviousOrders: () => Promise.reject(error) })

    expect(textOf(html)).toContain("Previous orders can't be shown at the moment")
    expect(html).toMatch(/<h2 class="govuk-heading-m" id="previous-orders-heading">Previous orders<\/h2>/)
    expect(html).not.toContain('data-qa="previous-orders"')
  })
})
