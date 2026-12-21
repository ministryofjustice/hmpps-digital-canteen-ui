import { SuperAgentRequest } from 'superagent'
import { Page } from '@playwright/test'
import { stubFor } from './wiremock'

export default {
  stubPing: (httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPattern: '/digitalCanteenApi/health/ping',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: { status: httpStatus === 200 ? 'UP' : 'DOWN' },
      },
    }),

  stubCreateCart: (cartId = 'TEST_CART_ID', httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPattern: '/digitalCanteenApi/api/carts',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          cart: { id: cartId },
        },
      },
    }),

  stubAddLineItem: (httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPattern: '/digitalCanteenApi/api/add-line-item/.*',
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          cart: { id: 'TEST_CART_ID' },
        },
      },
    }),

  stubGetBalances: (prisonerNumber: string, httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'GET',
        urlPattern: `/digitalCanteenApi/api/prisoner-balance/${prisonerNumber}`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          spendsPence: 10000,
          cashPence: 0,
          savingsPence: 0,
          damageObligationsPence: 0,
          currency: 'GBP',
        },
      },
    }),

  stubCompletePayment: (cartId = 'TEST_CART_ID', httpStatus = 200): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPattern: `/digitalCanteenApi/api/carts/${cartId}/checkout`,
      },
      response: {
        status: httpStatus,
        headers: { 'Content-Type': 'application/json;charset=UTF-8' },
        jsonBody: {
          paymentSuccessful: true,
          orderStatusRecorded: true,
          orderId: 'order_123',
          cartId,
        },
      },
    }),

  stubCompletePaymentFailure: (cartId = 'TEST_CART_ID', httpStatus = 422): SuperAgentRequest =>
    stubFor({
      request: {
        method: 'POST',
        urlPattern: `/digitalCanteenApi/api/carts/${cartId}/checkout`,
      },
      response: {
        status: httpStatus,
      },
    }),
}

export const addBasketItems = async (page: Page) => {
  await page.goto('/canteen')

  await page
    .getByRole('button', {
      name: '10p Postage Stamp',
    })
    .click()

  await page
    .getByRole('button', {
      name: 'Apple Juice 1L',
    })
    .click()
}
