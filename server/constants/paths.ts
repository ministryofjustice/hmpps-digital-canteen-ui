// eslint-disable-next-line import/prefer-default-export
export const PATHS = {
  LANDING_PAGE: '/canteen',
  BASKET: '/canteen/basket',
  PRODUCT_DETAILS_PAGE: '/canteen/product/:id',
  STAFF_LANDING_PAGE: '/staff-canteen',
  SHUTTER_PAGE: 'pages/shutter-page.njk',
  ORDER_SUBMITTED_CONFIRMATION_PAGE: '/canteen/order-submitted',
  REVIEW_ORDER_PAGE: '/canteen/review-order',

  // BACKEND API
  CREATE_MEDUSA_USER: '/api/create-medusa-user',
  CREATE_CART: '/api/carts',
  RETRIEVE_CURRENT_BASKET: '/api/get-basket',
  ADD_LINE_ITEM: '/api/add-line-item',
  REMOVE_LINE_ITEM: '/api/remove-line-item',
  REMOVE_BASKET: '/api/remove-basket',
  PRODUCT_CATEGORIES: '/api/product-categories',
  PRODUCTS: '/api/products',
  PRODUCT: '/api/products/:handle',
  RETRIEVE_CONTACTS: '/api/prisoner-contacts/:prisonerNumber',
  RETRIEVE_PRISONER_BALANCES: '/api/prisoner-balance/:prisonNumber',
}
