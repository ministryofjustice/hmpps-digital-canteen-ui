document.addEventListener('DOMContentLoaded', () => {
  // Swap to enhanced UI: hide quantity selectors, show Add to basket buttons
  document.querySelectorAll('[data-quantity-selector]').forEach(selector => {
    selector.classList.add('quantity-selector--hidden')
  })
  document.querySelectorAll('[data-add-to-basket]').forEach(btn => {
    btn.classList.remove('quantity-selector--hidden')
  })

  document.querySelectorAll('[data-add-to-basket]').forEach(addBtn => {
    addBtn.addEventListener('click', event => {
      event.preventDefault()
      const variantId = addBtn.dataset.addToBasket
      const selector = document.querySelector(`[data-quantity-selector="${variantId}"]`)
      addBtn.classList.add('quantity-selector--hidden')
      selector.classList.remove('quantity-selector--hidden')
      // TODO: API call to add item
    })
  })

  document.addEventListener('click', event => {
    const button = event.target.closest('.js-quantity-btn')
    if (!button) return

    event.preventDefault()

    const selector = button.closest('[data-quantity-selector]')
    const quantityEl = selector.querySelector('[data-quantity]')
    let quantity = parseInt(quantityEl.textContent, 10) || 1
    quantity = Math.max(0, quantity + Number(button.dataset.change))
    quantityEl.textContent = quantity

    if (quantity === 0) {
      const variantId = selector.dataset.quantitySelector
      const addBtn = document.querySelector(`[data-add-to-basket="${variantId}"]`)
      selector.classList.add('quantity-selector--hidden')
      addBtn.classList.remove('quantity-selector--hidden')
    }

    // TODO: API call to update quantity
  })
})
