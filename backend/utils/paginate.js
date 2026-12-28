/**
 * Optional, backward-compatible pagination for list endpoints.
 *   GET /api/notices                → first MAX_LIMIT rows
 *   GET /api/notices?page=2&limit=12 → that page
 * Total is always in `X-Total-Count`. `limit` is capped so a client can never request an unbounded page.
 * shortcut: no limit means 50 (not 20) because the app has no "load more" yet; lower it when it does.
 */
const MAX_LIMIT = 50;

async function findPaged(model, filter, sort, req, res) {
  const requested = parseInt(req.query.limit, 10);
  const limit = requested >= 1 ? Math.min(requested, MAX_LIMIT) : MAX_LIMIT;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const [items, total] = await Promise.all([
    model
      .find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(), // read-only list: plain objects, no Mongoose document overhead
    model.countDocuments(filter),
  ]);
  res.set('X-Total-Count', String(total));
  return items;
}

module.exports = { findPaged };
