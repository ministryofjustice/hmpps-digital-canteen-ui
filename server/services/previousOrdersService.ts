import type DigitalCanteenApiClient from '../data/digitalCanteenApiClient'
import { OrderStatus, PreviousOrder, PreviousOrderItem } from '../canteen.model'
import { PATHS } from '../constants/paths'
import { formatPrice } from './productCatalogueService'

// The API client calls this service needs
export type PreviousOrdersClient = Pick<DigitalCanteenApiClient, 'getPreviousOrders' | 'getPreviousOrderDetails'>

export interface PreviousOrderRow {
  // e.g. 22 April 2026
  date: string
  // e.g. In progress
  status: string
  // For screen readers, as two orders can have the same date and status, e.g. CAN-1048
  reference: string
  href: string
}

export interface PreviousOrderItemRow {
  title: string
  // The product's page. Undefined if the product is no longer sold
  href?: string
  description: string | null
  imageUrl: string | null
  quantity: number
  // The price of this many of the product, e.g. £ 1.26 for 2 at £0.63, as the order's items table shows it
  price: string
  // The same, in pence, for sorting by price
  pricePence: number
}

// A previous order, as its details page shows it
export interface PreviousOrderDetailsView {
  reference: string
  date: string
  status: string
  // e.g. £4.61
  total: string
  items: PreviousOrderItemRow[]
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  IN_PROGRESS: 'In progress',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
}

// In UK time, so an order placed just after midnight shows the right day
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/London',
})

// A date that can't be read shows as 'Date not known', rather than stopping every order being shown
export const formatOrderDate = (isoDate: string): string => {
  const date = new Date(isoDate)
  return Number.isNaN(date.getTime()) ? 'Date not known' : dateFormat.format(date)
}

// Newest first. Orders without a readable date go last
const orderTime = (order: PreviousOrder): number => {
  const time = Date.parse(order.orderDate)
  return Number.isNaN(time) ? -Infinity : time
}

// A status the UI doesn't know yet is shown as it comes, e.g. NEW_STATUS as New status, rather than failing
export const formatOrderStatus = (status: string): string =>
  STATUS_LABELS[status as OrderStatus] ??
  status.charAt(0).toUpperCase() + status.slice(1).toLowerCase().replace(/_/g, ' ')

const toRow = (order: PreviousOrder): PreviousOrderRow => ({
  date: formatOrderDate(order.orderDate),
  status: formatOrderStatus(order.status),
  reference: order.reference,
  href: PATHS.PREVIOUS_ORDER_DETAILS_PAGE.replace(':id', encodeURIComponent(order.id)),
})

const toItemRow = (item: PreviousOrderItem): PreviousOrderItemRow => ({
  title: item.title,
  href: item.productHandle
    ? PATHS.PRODUCT_DETAILS_PAGE.replace(':id', encodeURIComponent(item.productHandle))
    : undefined,
  description: item.description,
  imageUrl: item.thumbnail,
  quantity: item.quantity,
  // With a space after the £, as the Canteen's tables show prices in the designs
  price: `£ ${item.total.toFixed(2)}`,
  pricePence: Math.round(item.total * 100),
})

export default class PreviousOrdersService {
  constructor(private readonly previousOrdersClient: PreviousOrdersClient) {}

  // The prisoner's previous orders, newest first
  async getPreviousOrders(prisonerNumber: string): Promise<PreviousOrderRow[]> {
    const { orders } = await this.previousOrdersClient.getPreviousOrders(prisonerNumber)
    return [...orders].sort((a, b) => orderTime(b) - orderTime(a) || 0).map(toRow)
  }

  // One of the prisoner's previous orders, with its products
  async getPreviousOrderDetails(prisonerNumber: string, orderId: string): Promise<PreviousOrderDetailsView> {
    const { order } = await this.previousOrdersClient.getPreviousOrderDetails(prisonerNumber, orderId)
    return {
      reference: order.reference,
      date: formatOrderDate(order.orderDate),
      status: formatOrderStatus(order.status),
      total: formatPrice(order.total),
      items: order.items.map(toItemRow),
    }
  }
}
