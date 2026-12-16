import { DigitalCanteenApiClient } from '../data'

export default class CanteenService {
  constructor(private readonly digitalCanteenApiClient: DigitalCanteenApiClient) {}

  retrievePrisonerBalance(prisonerNumber: string) {
    return this.digitalCanteenApiClient.retrievePrisonerBalances(prisonerNumber)
  }
}
