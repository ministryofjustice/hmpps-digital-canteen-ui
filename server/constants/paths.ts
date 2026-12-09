// eslint-disable-next-line import/prefer-default-export
export const PATHS = {
  LANDING_PAGE: '/canteen',
  BASKET: '/canteen/basket',
  PRODUCT_DETAILS_PAGE: '/canteen/product/:id',
  PREVIOUS_ORDERS_PAGE: '/canteen/previous-orders',
  PREVIOUS_ORDER_DETAILS_PAGE: '/canteen/previous-orders/:id',
  STAFF_LANDING_PAGE: '/staff-canteen',
  SHUTTER_PAGE: 'pages/shutter-page.njk',

  // BACKEND API
  CREATE_MEDUSA_USER: '/api/create-medusa-user',
  CREATE_CART: '/api/carts',
  RETRIEVE_CURRENT_BASKET: '/api/get-basket',
  ADD_LINE_ITEM: '/api/add-line-item',
  REMOVE_LINE_ITEM: '/api/remove-line-item',
  REMOVE_BASKET: '/api/remove-basket',
  PRODUCT_CATEGORIES: '/api/product-categories',
  PRODUCTS: '/api/products',
  PREVIOUS_ORDERS: '/api/prisoner-orders/:prisonerNumber',
  PREVIOUS_ORDER_DETAILS: '/api/prisoner-orders/:prisonerNumber/:orderId',
  RETRIEVE_CONTACTS: '/api/prisoner-contacts/:prisonerNumber',
}
