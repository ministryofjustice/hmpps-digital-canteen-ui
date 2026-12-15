import * as govukFrontend from 'govuk-frontend'
import * as mojFrontend from '@ministryofjustice/frontend'
import * as pfsComponents from '@ministryofjustice/hmpps-prisoner-facing-components/dist/assets/js/all'
import initBasketControls from './basketControls'

govukFrontend.initAll()
mojFrontend.initAll()
pfsComponents.initAll()
initBasketControls()
