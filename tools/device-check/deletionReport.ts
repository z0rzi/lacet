// A clean-up's printed outcome: how many it deleted and which, then, indented under their heading,
// those it could not; complete when none is left.
export function deletionReport(deleted: string[], failed: string[], said: { deleted: string; failed: string }): { report: string; complete: boolean } {
  const lines = [
    `${said.deleted} ${deleted.length}${deleted.length > 0 ? `: ${deleted.join(', ')}` : ''}`,
    ...(failed.length > 0 ? [said.failed, ...failed.map((line) => `  ${line}`)] : []),
  ]
  return { report: lines.join('\n'), complete: failed.length === 0 }
}
