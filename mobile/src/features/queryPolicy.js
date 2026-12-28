/** How long each feature's data counts as fresh (ms). Every query hook reads from here. */
const MIN = 60_000;
export const STALE = {
  notices: MIN,
  events: 5 * MIN,
  gallery: 5 * MIN,
  banners: 5 * MIN,
  downloads: 5 * MIN,
  faculty: 30 * MIN,
  content: 30 * MIN,
  settings: 30 * MIN,
};
