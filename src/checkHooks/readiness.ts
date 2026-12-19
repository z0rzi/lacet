import { LINKS_FIELDS, type NamedLinksPairCode } from '../fields/storedFields'
import type { Loading } from './reply'

interface LaunchSteps {
  launchResolved: boolean
  trails: boolean
  activities: boolean
  // Whether a named-links pair's names have loaded.
  namesLoaded(pair: NamedLinksPairCode): boolean
  offlinePacks: boolean
  resumeSettled: boolean
}

// Until each has settled a hook would act on a half-launched app.
export function stillLoading(steps: LaunchSteps): Loading[] {
  const named: [boolean, Loading][] = [
    [steps.launchResolved, 'launch'],
    [steps.trails, 'trails'],
    [steps.activities, 'activities'],
    ...LINKS_FIELDS.map((field): [boolean, Loading] => [steps.namesLoaded(field.pair), field.noun.several]),
    [steps.offlinePacks, 'offline packs'],
    [steps.resumeSettled, 'recording'],
  ]
  return named.filter(([settled]) => !settled).map(([, name]) => name)
}
