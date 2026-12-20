import AsyncStorage from '@react-native-async-storage/async-storage'
import { openedSide } from '../side/openedSide'
import type { SettingKeys } from '../side/sides'

// The settings of one side of the data, each stored under the key that side gives it.
export const settingsOf = (side: SettingKeys) => {
  const ownKeys = async () => (await AsyncStorage.getAllKeys()).filter((key) => side.settingName(key) !== null)
  return {
    getItem: (name: string) => AsyncStorage.getItem(side.settingKey(name)),
    setItem: (name: string, value: string) => AsyncStorage.setItem(side.settingKey(name), value),
    removeItem: (name: string) => AsyncStorage.removeItem(side.settingKey(name)),
    // Every setting of the side, as [name, text].
    entries: async (): Promise<[string, string][]> =>
      (await AsyncStorage.multiGet(await ownKeys())).flatMap(([key, text]) => {
        const name = side.settingName(key)
        return name === null || text === null ? [] : [[name, text]]
      }),
    // Makes these the side's only settings.
    replaceAll: async (entries: readonly (readonly [string, string])[]): Promise<void> => {
      await AsyncStorage.multiRemove(await ownKeys())
      await AsyncStorage.multiSet(entries.map(([name, text]) => [side.settingKey(name), text]))
    },
  }
}

// Where every setting is stored: on the side of the data the app opened.
export const settingsStorage = settingsOf(openedSide)
