import { deepFreeze } from '../shared/deep-freeze.js';

/** Service worker tunables. No secrets here: API keys come from storage. */
export const WORKER_CONFIG = deepFreeze({
  /** Chrome stops a worker whose fetch waits over 30 s, so stay well below. */
  requestTimeoutMs: 20000,
  optionsCount: 3,
  /** How many recently used comments to show the model so it avoids repeats. */
  recentCommentsInPrompt: 15,
  /** Includes "thinking" tokens on reasoning models, so keep headroom. */
  maxOutputTokens: 4096,
  limits: {
    maxPostChars: 3000,
    maxAuthorChars: 80,
    maxComments: 10,
    maxCommentChars: 300,
    maxPreviousOptions: 6,
    maxOptionChars: 1200,
    maxErrorDetailChars: 200,
  },
});
