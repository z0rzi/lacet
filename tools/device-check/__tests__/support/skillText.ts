import { readRepoText } from '../../../../src/architecture/repoFiles'

// The text of one `## ` section of the device-check skill, under its heading.
export function skillSection(title: string): string {
  const heading = `${title}\n`
  const section = readRepoText('.claude/skills/device-check/SKILL.md').split(/^## /m).find((s) => s.startsWith(heading))
  if (!section) throw new Error(`no "## ${title}" in the device-check skill`)
  return section.slice(heading.length)
}
