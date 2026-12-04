import HmppsAuditClient, { AuditEvent } from '../data/hmppsAuditClient'

export enum Page {
  CANTEEN_HOME_PAGE = 'CANTEEN_HOME_PAGE',
  PRODUCT_DETAILS_PAGE = 'PRODUCT_DETAILS_PAGE',
  STAFF_CANTEEN_LANDING = 'STAFF_CANTEEN_LANDING',
  ORDER_SUBMITTED_CONFIRMATION_PAGE = 'ORDER_SUBMITTED_CONFIRMATION_PAGE',
}

export interface PageViewEventDetails {
  who: string
  subjectId?: string
  subjectType?: string
  correlationId?: string
  details?: object
}

export default class AuditService {
  constructor(private readonly hmppsAuditClient: HmppsAuditClient) {}

  async logAuditEvent(event: AuditEvent) {
    await this.hmppsAuditClient.sendMessage(event)
  }

  async logPageView(page: Page, eventDetails: PageViewEventDetails) {
    const event: AuditEvent = {
      ...eventDetails,
      what: `PAGE_VIEW_${page}`,
    }
    await this.hmppsAuditClient.sendMessage(event)
  }
}
