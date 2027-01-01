import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';

/** Total rows of a list, read from `X-Total-Count` with a one-row request (lists are capped, so length would lie). */
export function useTotalCount({ key, path, params = {}, staleTime }) {
  return useQuery({
    queryKey: [...key, 'count', params],
    staleTime,
    queryFn: async ({ signal }) => {
      const res = await api.get(path, { params: { ...params, page: 1, limit: 1 }, signal });
      const total = Number(res.headers?.['x-total-count']);
      return Number.isFinite(total) ? total : res.data.length;
    },
  });
}
