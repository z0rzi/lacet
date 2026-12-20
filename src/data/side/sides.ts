// One side of the app's data: the database and every stored setting together, so that no part of the
// app reads one side while another reads the other.
export interface DataSide extends SettingKeys {
  name: 'owner' | 'copy'
  databaseName: string
  // The folder the database lies in, as a path; the engine's own when absent.
  databaseDirectory?: string
}

// How a side keeps its settings apart in the one store that holds every side's.
export interface SettingKeys {
  // The key a setting is stored under on this side.
  settingKey(name: string): string
  // The setting a stored key holds on this side; null for another side's key.
  settingName(key: string): string | null
}

// Ends the prefix another side puts before a setting's name. The owner's keys have none.
export const SIDE_PREFIX_END = ':'

export const ownersData: DataSide = {
  name: 'owner',
  databaseName: 'onfoot.db',
  settingKey: (name) => name,
  settingName: (key) => (key.includes(SIDE_PREFIX_END) ? null : key),
}
