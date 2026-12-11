/*
 * Every page's basket controls (server/views/components/basket-control.njk), without reloading the page.
 *
 * Each control is a form that works without JavaScript. This submits it in the background instead, replaces the control
 * with the one the server returns, and updates the basket summary card. In review mode, e.g. at checkout
 * (server/views/components/basket-rows.njk), it also updates the row's total, and removes the row of a removed product.
 *
 * Changes are sent one at a time, in order. The basket is kept in the session, so two changes made at the same time
 * would each start from the same basket, and one would be lost
 */

const CONTROL = 'form[data-module="app-basket-control"]'

interface BasketChangeResponse {
  html: string
  quantity: number
  title: string
  // The product's total, e.g. '£1.26'
  lineTotal: string
  basket: { label: string; total: string }
}

const ROW = '[data-basket-row]'

// A change the server didn't make, so the form can be submitted normally without making it twice
class ChangeNotMadeError extends Error {}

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

// Keeps keyboard users on the control they were using
const focusAfterChange = (control: Element, change: string): void => {
  const preferred = change === 'decrease' ? 'decrease' : 'increase'
  const button =
    control.querySelector<HTMLButtonElement>(`[data-basket-action="${preferred}"]:not([disabled])`) ??
    control.querySelector<HTMLButtonElement>('[data-basket-action]:not([disabled])')
  button?.focus()
}

// The control's button to focus after the row it was in is removed: the next row's, or else the previous row's
const neighbouringControlButton = (row: Element): HTMLButtonElement | null => {
  const neighbour = row.nextElementSibling ?? row.previousElementSibling
  return neighbour?.querySelector<HTMLButtonElement>('[data-basket-action]:not([disabled])') ?? null
}

// A product removed from the basket's review: its row goes. The last row's removal reloads, to show the empty basket
const removeRow = (control: Element, wasFocused: boolean): void => {
  const row = control.closest(ROW)
  if (!row || row.parentElement.querySelectorAll(ROW).length <= 1) {
    window.location.reload()
    return
  }
  const nextFocus = neighbouringControlButton(row)
  row.remove()
  if (wasFocused) nextFocus?.focus()
}

// The normal form submission, with the button that was pressed
const submitNormally = (form: HTMLFormElement, change: string): void => {
  const input = document.createElement('input')
  input.type = 'hidden'
  input.name = 'change'
  input.value = change
  form.appendChild(input)
  HTMLFormElement.prototype.submit.call(form)
}

const sendChange = async (body: URLSearchParams, url: string): Promise<BasketChangeResponse> => {
  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      credentials: 'same-origin',
    })
  } catch {
    throw new ChangeNotMadeError('Basket change not sent')
  }
  if (!response.ok) {
    throw new ChangeNotMadeError(`Basket change rejected: HTTP ${response.status}`)
  }
  return response.json()
}

const changeBasket = async (formId: string, body: URLSearchParams, change: string): Promise<void> => {
  // The control may have been replaced while earlier changes were made, so it's found again by its id
  const form = document.getElementById(formId)
  if (!(form instanceof HTMLFormElement)) return

  try {
    // getAttribute, as form.action can be hidden by a field named "action"
    const result = await sendChange(body, form.getAttribute('action'))
    const current = document.getElementById(formId) ?? form
    const wasFocused = current.contains(document.activeElement) || document.activeElement === document.body

    if (current.hasAttribute('data-basket-review') && result.quantity === 0) {
      updateBasketSummary(result.basket)
      announce(result)
      removeRow(current, wasFocused)
      return
    }

    const template = document.createElement('template')
    template.innerHTML = result.html.trim()
    const control = template.content.firstElementChild
    if (!control) throw new Error('Basket change returned no control')

    const lineTotal = current.closest(ROW)?.querySelector('[data-basket-line-total]')
    if (lineTotal) lineTotal.textContent = result.lineTotal
    current.replaceWith(control)
    updateBasketSummary(result.basket)
    announce(result)
    if (wasFocused) focusAfterChange(control, change)
  } catch (error) {
    if (error instanceof ChangeNotMadeError) {
      // The server didn't make the change, so making it without JavaScript can't make it twice
      submitNormally((document.getElementById(formId) as HTMLFormElement) ?? form, change)
    } else {
      // The change was made, but couldn't be shown: reload to show the basket as it is
      window.location.reload()
    }
  }
}

export default function initBasketControls(): void {
  let queue: Promise<void> = Promise.resolve()

  // One listener for every control, including the ones that replace them after a change
  document.addEventListener('submit', event => {
    const form = event.target
    if (!(form instanceof HTMLFormElement) || !form.matches(CONTROL)) return
    event.preventDefault()

    const submitter = (event as SubmitEvent).submitter as HTMLButtonElement | null
    const change = submitter?.value ?? 'add'
    // Read now, as the form may be replaced before this change is sent
    const body = new URLSearchParams()
    new FormData(form).forEach((value, name) => body.append(name, String(value)))
    body.append('change', change)

    queue = queue.then(() => changeBasket(form.id, body, change))
  })
}
