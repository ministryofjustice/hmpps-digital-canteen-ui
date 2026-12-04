// eslint-disable-next-line import/prefer-default-export
export const PATHS = {
  LANDING_PAGE: '/canteen',
  PRODUCT_DETAILS_PAGE: '/canteen/product/:id',
  STAFF_LANDING_PAGE: '/staff-canteen',
  REVIEW_ORDER_PAGE: '/canteen/review-order',
  SHUTTER_PAGE: 'pages/shutter-page.njk',
  BASKET_UPDATE: '/api/update-basket',

  // BACKEND API
  CREATE_MEDUSA_USER: '/api/create-medusa-user',
  CREATE_CART: '/api/carts',
  RETRIEVE_CURRENT_BASKET: '/api/get-basket',
  ADD_LINE_ITEM: '/api/add-line-item',
  REMOVE_LINE_ITEM: '/api/remove-line-item',
  REMOVE_BASKET: '/api/remove-basket',
  RETRIEVE_CONTACTS: '/api/prisoner-contacts/:prisonerNumber',
}
