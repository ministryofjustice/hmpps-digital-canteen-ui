export interface CreateMedusaUserRequest {
  metadata: {
    prisonId: string
    offenderNo: string
  }
}

export interface BalanceResponse {
  spendsPence: number
  cashPence: number
  savingsPence: number
  damageObligationsPence: number
  currency: string
}
