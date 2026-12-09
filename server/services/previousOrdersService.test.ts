import PreviousOrdersService, {
  formatOrderDate,
  formatOrderStatus,
  PreviousOrdersClient,
} from './previousOrdersService'
import { PreviousOrder } from '../canteen.model'

const order = (overrides: Partial<PreviousOrder>): PreviousOrder => ({
  id: 'order_1',
  reference: 'CAN-1001',
  orderDate: '2026-04-01T09:30:00Z',
  status: 'DELIVERED',
  ...overrides,
})

describe('PreviousOrdersService', () => {
  it("requests the prisoner's orders, and shows them newest first", async () => {
    const client: jest.Mocked<PreviousOrdersClient> = {
      getPreviousOrderDetails: jest.fn(),
      getPreviousOrders: jest.fn().mockResolvedValue({
        orders: [
          order({ id: 'order_1', orderDate: '2026-04-01T09:30:00Z' }),
          order({ id: 'order_3', orderDate: '2026-04-22T15:40:00Z' }),
          order({ id: 'order_2', orderDate: '2026-04-15T08:55:00Z' }),
        ],
      }),
    }

    const rows = await new PreviousOrdersService(client).getPreviousOrders('A1234BC')

    expect(client.getPreviousOrders).toHaveBeenCalledWith('A1234BC')
    expect(rows.map(row => row.date)).toEqual(['22 April 2026', '15 April 2026', '1 April 2026'])
  })

  it('shows each order with its date, status, reference and link to its details', async () => {
    const client: jest.Mocked<PreviousOrdersClient> = {
      getPreviousOrderDetails: jest.fn(),
      getPreviousOrders: jest.fn().mockResolvedValue({
        orders: [order({ id: 'order_01MOCK0007', reference: 'CAN-1007', status: 'IN_PROGRESS' })],
      }),
    }

    expect(await new PreviousOrdersService(client).getPreviousOrders('A1234BC')).toEqual([
      {
        date: '1 April 2026',
        status: 'In progress',
        reference: 'CAN-1007',
        href: '/canteen/previous-orders/order_01MOCK0007',
      },
    ])
  })

  it("still shows every order when one has a date that can't be read, putting it last", async () => {
    const client: jest.Mocked<PreviousOrdersClient> = {
      getPreviousOrderDetails: jest.fn(),
      getPreviousOrders: jest.fn().mockResolvedValue({
        orders: [
          order({ id: 'order_1', orderDate: 'not-a-date' }),
          order({ id: 'order_2', orderDate: '2026-04-01T09:30:00Z' }),
          order({ id: 'order_3', orderDate: '2026-04-22T09:15:00Z' }),
        ],
      }),
    }

    const rows = await new PreviousOrdersService(client).getPreviousOrders('A1234BC')

    expect(rows.map(row => row.date)).toEqual(['22 April 2026', '1 April 2026', 'Date not known'])
  })

  it("doesn't change the API's order list", async () => {
    const orders = [order({ id: 'order_1' }), order({ id: 'order_2', orderDate: '2026-04-22T09:15:00Z' })]
    const client: jest.Mocked<PreviousOrdersClient> = {
      getPreviousOrders: jest.fn().mockResolvedValue({ orders }),
      getPreviousOrderDetails: jest.fn(),
    }

    await new PreviousOrdersService(client).getPreviousOrders('A1234BC')

    expect(orders.map(o => o.id)).toEqual(['order_1', 'order_2'])
  })
})

describe('PreviousOrdersService.getPreviousOrderDetails', () => {
  const orderDetails = {
    id: 'order_1',
    reference: 'CAN-1001',
    orderDate: '2026-04-22T09:15:00Z',
    status: 'IN_PROGRESS' as const,
    total: 2.36,
    items: [
      {
        id: 'item_1',
        title: '1st Class Stamp',
        productHandle: '1st-class-stamp',
        description: 'Royal Mail first class stamp',
        thumbnail: '/assets/images/products/placeholder.svg',
        quantity: 2,
        unitPrice: 0.63,
        total: 1.26,
      },
      {
        id: 'item_2',
        title: 'Apple Juice 1L',
        productHandle: null,
        description: null,
        thumbnail: null,
        quantity: 1,
        unitPrice: 1.1,
        total: 1.1,
      },
    ],
  }

  it("requests the prisoner's order, and shows its date, status, total and products, linked to their pages", async () => {
    const client: jest.Mocked<PreviousOrdersClient> = {
      getPreviousOrders: jest.fn(),
      getPreviousOrderDetails: jest.fn().mockResolvedValue({ order: orderDetails }),
    }

    const details = await new PreviousOrdersService(client).getPreviousOrderDetails('A1234BC', 'order_1')

    expect(client.getPreviousOrderDetails).toHaveBeenCalledWith('A1234BC', 'order_1')
    expect(details).toEqual({
      reference: 'CAN-1001',
      date: '22 April 2026',
      status: 'In progress',
      total: '£2.36',
      items: [
        {
          title: '1st Class Stamp',
          href: '/canteen/product/1st-class-stamp',
          description: 'Royal Mail first class stamp',
          imageUrl: '/assets/images/products/placeholder.svg',
          quantity: 2,
          price: '£ 1.26',
          pricePence: 126,
        },
        // A product no longer sold has no product page to link to
        {
          title: 'Apple Juice 1L',
          href: undefined,
          description: null,
          imageUrl: null,
          quantity: 1,
          price: '£ 1.10',
          pricePence: 110,
        },
      ],
    })
  })
})

describe('formatOrderDate', () => {
  it.each([
    ['2026-04-22T09:15:00Z', '22 April 2026'],
    ['2026-01-05T12:00:00Z', '5 January 2026'],
    // 23:30 UTC on 21 April is 00:30 on 22 April in UK summer time
    ['2026-04-21T23:30:00Z', '22 April 2026'],
    // In winter, UK time is UTC
    ['2026-12-31T23:30:00Z', '31 December 2026'],
  ])('shows %s as %s, in UK time', (isoDate, expected) => {
    expect(formatOrderDate(isoDate)).toEqual(expected)
  })
})

describe('formatOrderStatus', () => {
  it.each([
    ['IN_PROGRESS', 'In progress'],
    ['DELIVERED', 'Delivered'],
    ['CANCELLED', 'Cancelled'],
    ['READY_FOR_COLLECTION', 'Ready for collection'],
  ])('shows %s as %s', (status, expected) => {
    expect(formatOrderStatus(status)).toEqual(expected)
  })
})
