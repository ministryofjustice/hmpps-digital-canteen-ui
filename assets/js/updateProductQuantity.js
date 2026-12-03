function updateQuantity(change) {
  const quantityElement = document.getElementById('quantity')
  if (!quantityElement) return

  let quantity = parseInt(quantityElement.textContent, 10) || 1
  quantity = Math.max(1, quantity + change)
  quantityElement.textContent = quantity
}

document.addEventListener('DOMContentLoaded', () => {

  // With JS: intercept form submit, show quantity selector instead
  document.querySelectorAll('[data-add-to-basket]').forEach(addBtn => {
    addBtn.addEventListener('click', (event) => {
      event.preventDefault()
      const variantId = addBtn.dataset.addToBasket
      const selector = document.querySelector(`[data-quantity-selector="${variantId}"]`)
      addBtn.style.display = 'none'
      selector.style.display = 'inline-flex'
      // TODO: API call to add item
    })
  })

  // Quantity +/- buttons (JS-only, not in the no-JS path)
  document.addEventListener('click', (event) => {
    const button = event.target.closest('.js-quantity-btn')
    if (!button) return

    const selector = button.closest('[data-quantity-selector]')
    const quantityEl = selector.querySelector('[data-quantity]')
    let quantity = parseInt(quantityEl.textContent, 10) || 1
    quantity = Math.max(0, quantity + Number(button.dataset.change))
    quantityEl.textContent = quantity

    if (quantity === 0) {
      const variantId = selector.dataset.quantitySelector
      const addBtn = document.querySelector(`[data-add-to-basket="${variantId}"]`)
      selector.style.display = 'none'
      addBtn.style.display = ''
    }

    // TODO: API call to update quantity
  })
})
