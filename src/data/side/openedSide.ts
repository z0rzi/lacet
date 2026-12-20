import { ownersData, type DataSide } from './sides'

// The side this JS runtime works on, chosen once, as the first module that reads data loads: a
// background start reads it the same way. Only a build made with the flag has a choice to make: the
// bundler inlines the variable, and with it unset the branch and its require are dropped.
export const openedSide: DataSide =
  process.env.EXPO_PUBLIC_DEBUG_CHECK_HOOKS === '1'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports -- an import would put the choice in every build
      (require('../../checkHooks/chosenSide') as typeof import('../../checkHooks/chosenSide')).chosenSide()
    : ownersData
