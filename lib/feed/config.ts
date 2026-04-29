export const FEED_WEIGHTS = {
  W_FOLLOW: 1.0,
  W_OWN: 1.5,
  W_EVENT: 0.8,
  W_ENGAGEMENT: 0.6,
  W_SOCIAL: 0.4,
} as const;

export const FEED_RATIO = {
  following: 5,
  own: 1,
} as const;

export const FEED_CANDIDATE_LIMIT = 500;
