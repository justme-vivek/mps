import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useInfiniteList } from '../../hooks/useInfiniteList';
import { STALE } from '../queryPolicy';
import { api, buildUploadPayload } from '../../services/api';

const keys = {
  all: ['gallery'],
  list: () => ['gallery', 'list'],
};

const fetchAll = async ({ signal } = {}) => (await api.get('/gallery', { signal })).data;
const create = async ({ fields, file }) =>
  (await api.post('/gallery', buildUploadPayload(fields, 'imageFile', file))).data;
const update = async ({ id, fields, file }) =>
  (await api.put(`/gallery/${id}`, buildUploadPayload(fields, 'imageFile', file))).data;
const remove = async (id) => (await api.delete(`/gallery/${id}`)).data;

export const galleryService = { keys, fetchAll, create, update, remove };

export function useGallery() {
  return useQuery({ queryKey: keys.list(), staleTime: STALE.gallery, queryFn: fetchAll });
}

export function useGalleryInfinite() {
  return useInfiniteList({ key: keys.all, path: '/gallery', pageSize: 24, staleTime: STALE.gallery });
}
