import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useInfiniteList } from '../../hooks/useInfiniteList';
import { STALE } from '../queryPolicy';
import { api, buildUploadPayload } from '../../services/api';

const keys = {
  all: ['banners'],
  list: () => ['banners', 'list'],
};

const fetchAll = async ({ signal } = {}) => (await api.get('/banners', { signal })).data;
const create = async ({ fields, file }) =>
  (await api.post('/banners', buildUploadPayload(fields, 'imageFile', file))).data;
const update = async ({ id, fields, file }) =>
  (await api.put(`/banners/${id}`, buildUploadPayload(fields, 'imageFile', file))).data;
const remove = async (id) => (await api.delete(`/banners/${id}`)).data;

export const bannerService = { keys, fetchAll, create, update, remove };

export function useBanners() {
  return useQuery({ queryKey: keys.list(), staleTime: STALE.banners, queryFn: fetchAll });
}

export function useBannersInfinite() {
  return useInfiniteList({ key: keys.all, path: '/banners', pageSize: 24, staleTime: STALE.banners });
}
