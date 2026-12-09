import type DigitalCanteenApiClient from '../data/digitalCanteenApiClient'
import { OrderStatus, PreviousOrder } from '../canteen.model'
import { PATHS } from '../constants/paths'

// The API client calls this service needs
export type PreviousOrdersClient = Pick<DigitalCanteenApiClient, 'getPreviousOrders'>

export interface PreviousOrderRow {
  // e.g. 22 April 2026
  date: string
  // e.g. In progress
  status: string
  // For screen readers, as two orders can have the same date and status, e.g. CAN-1048
  reference: string
  href: string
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

export default class PreviousOrdersService {
  constructor(private readonly previousOrdersClient: PreviousOrdersClient) {}

  // The prisoner's previous orders, newest first
  async getPreviousOrders(prisonerNumber: string): Promise<PreviousOrderRow[]> {
    const { orders } = await this.previousOrdersClient.getPreviousOrders(prisonerNumber)
    return [...orders].sort((a, b) => orderTime(b) - orderTime(a) || 0).map(toRow)
  }
}
