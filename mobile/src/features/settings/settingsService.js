import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { STALE } from '../queryPolicy';
import { api } from '../../services/api';

const keys = { all: ['settings'] };

const fetchSettings = async ({ signal } = {}) => (await api.get('/settings', { signal })).data;
const updateSettings = async (payload) => (await api.put('/settings', payload)).data;

export const settingsService = { keys, fetchSettings, updateSettings };

export function useSettings() {
  return useQuery({ queryKey: keys.all, staleTime: STALE.settings, queryFn: fetchSettings });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateSettings,
    onSuccess: (data) => qc.setQueryData(keys.all, data),
  });
}
