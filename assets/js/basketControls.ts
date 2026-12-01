/*
 * The product cards' basket controls (server/views/components/basket-control.njk), without reloading the page.
 *
 * Each control is a form that works without JavaScript. This submits it in the background instead, replaces the control
 * with the one the server returns, and updates the basket summary card. If that fails, the form is submitted normally
 */

const CONTROL = 'form[data-module="app-basket-control"]'

interface BasketChangeResponse {
  html: string
  quantity: number
  title: string
  basket: { label: string; total: string }
}

const updateBasketSummary = ({ label, total }: BasketChangeResponse['basket']): void => {
  document.querySelectorAll('[data-basket-label]').forEach(element => {
    // eslint-disable-next-line no-param-reassign
    element.textContent = label
  })
  document.querySelectorAll('[data-basket-total]').forEach(element => {
    // eslint-disable-next-line no-param-reassign
    element.textContent = `£ ${total}`
  })
}

// Read out by screen readers, as the quantity and basket total change without the page reloading
const announce = ({ quantity, title, basket }: BasketChangeResponse): void => {
  const status = document.querySelector('[data-basket-status]')
  if (status) {
    const product = quantity > 0 ? `${title}: ${quantity} in basket.` : `${title} removed from basket.`
    status.textContent = `${product} ${basket.label}, £${basket.total}.`
  }
}

// Keeps focus on the control the user was using, so keyboard users don't lose their place
const focusAfterChange = (control: Element, change: string): void => {
  const preferred = change === 'decrease' ? 'decrease' : 'increase'
  const button =
    control.querySelector<HTMLButtonElement>(`[data-basket-action="${preferred}"]:not([disabled])`) ??
    control.querySelector<HTMLButtonElement>('[data-basket-action]:not([disabled])')
  button?.focus()
}

// The normal form submission, with the button that was pressed, if the change couldn't be made in the background
const submitNormally = (form: HTMLFormElement, change: string): void => {
  const input = document.createElement('input')
  input.type = 'hidden'
  input.name = 'change'
  input.value = change
  form.appendChild(input)
  HTMLFormElement.prototype.submit.call(form)
}

const changeBasket = async (form: HTMLFormElement, change: string): Promise<void> => {
  const body = new URLSearchParams()
  new FormData(form).forEach((value, name) => body.append(name, String(value)))
  body.append('change', change)

  // getAttribute, as form.action can be hidden by a field named "action"
  const response = await fetch(form.getAttribute('action'), {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
    credentials: 'same-origin',
  })
  if (!response.ok) {
    throw new Error(`Basket change failed: HTTP ${response.status}`)
  }
  const result: BasketChangeResponse = await response.json()

  const template = document.createElement('template')
  template.innerHTML = result.html.trim()
  const control = template.content.firstElementChild
  if (!control) {
    throw new Error('Basket change returned no control')
  }

  form.replaceWith(control)
  updateBasketSummary(result.basket)
  announce(result)
  focusAfterChange(control, change)
}

export default function initBasketControls(): void {
  // One listener for every control, including the ones that replace them after a change
  document.addEventListener('submit', event => {
    const form = event.target
    if (!(form instanceof HTMLFormElement) || !form.matches(CONTROL)) return

    event.preventDefault()
    // Ignores clicks while a change is being made, so a double click doesn't change the quantity twice
    if (form.dataset.pending) return
    form.dataset.pending = 'true'

    const submitter = (event as SubmitEvent).submitter as HTMLButtonElement | null
    const change = submitter?.value ?? 'add'

    changeBasket(form, change).catch(() => submitNormally(form, change))
  })
}
