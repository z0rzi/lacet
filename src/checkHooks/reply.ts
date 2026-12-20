import type { LinksField } from '../fields/storedFields'

// What the app is still loading at launch, each named as the toolkit prints it; a links field's
// names as the field calls them.
export type Loading = 'launch' | 'trails' | 'activities' | LinksField['noun']['several'] | 'offline packs' | 'recording'

// A hook's one answer: done with its data, refused with the reason, or not yet loaded. `restarts`
// says the app restarts once the answer is delivered, on the other side of the data.
export type HookReply =
  | { reply: 'ok'; data: unknown; restarts?: true }
  | { reply: 'refused'; reason: string }
  | { reply: 'not-ready'; loading: Loading[] }

// The broadcast's result data, read by the toolkit's parser (tools/device-check/hookReply.ts); the
// cross-check test holds the two together.
export const replyText = (reply: HookReply): string => JSON.stringify(reply)
