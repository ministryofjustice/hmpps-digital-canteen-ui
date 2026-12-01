function updateQuantity(button, change) {
  const component = button.closest('.quantity-component')
  const quantityElement = component.querySelector('.quantity-value')
  const addToBasketBtn = component.querySelector('.js-add-to-basket-btn')
  const quantitySelector = component.querySelector('.quantity-selector')

  let quantity = parseInt(quantityElement.textContent, 10) || 1

  // If user is trying to go below 1
  if (quantity === 1 && change === -1) {
    if (addToBasketBtn) {
      quantitySelector.classList.add('quantity-selector--hidden')
      addToBasketBtn.classList.remove('is-hidden')
    }
    return
  }

  quantity += change
  quantityElement.textContent = quantity
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.js-quantity-btn').forEach(button => {
    button.addEventListener('click', () => {
      updateQuantity(button, Number(button.dataset.change))
    })
  })

  document.querySelectorAll('.js-add-to-basket-btn').forEach(button => {
    button.addEventListener('click', () => {
      const component = button.closest('.quantity-component')
      const quantitySelector = component.querySelector('.quantity-selector')

      button.classList.add('is-hidden')
      quantitySelector.classList.remove('quantity-selector--hidden')
    })
  })
})
