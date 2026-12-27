import React, { useState } from 'react';
import Text from '../../src/components/ui/Text';
import Screen from '../../src/components/ui/Screen';
import EmptyState from '../../src/components/ui/EmptyState';
import ConfirmDialog from '../../src/components/ui/ConfirmDialog';
import Input from '../../src/components/ui/Input';
import AdminList from '../../src/components/admin/AdminList';
import EntityCard from '../../src/components/admin/EntityCard';
import AdminAddFab from '../../src/components/admin/AdminAddFab';
import FormModal from '../../src/components/admin/FormModal';
import DateTimeField from '../../src/components/ui/DateTimeField';
import { Field, FormRow } from '../../src/components/admin/Field';
import ImagePickerField from '../../src/components/admin/ImagePickerField';
import { useEventsInfinite, eventService } from '../../src/features/events/eventService';
import { useEntityMutations } from '../../src/hooks/useEntityMutations';
import { useToast } from '../../src/components/ui/Toast';
import { formatDateTime, fromPickerState, toPickerState, today } from '../../src/utils/format';

const EMPTY = {
  title: '',
  description: '',
  date: today(),
  time: null,
  location: '',
  media: { url: null, file: null },
};

export default function AdminEvents() {
  const list = useEventsInfinite();
  const events = list.data || [];
  const { create, update, remove } = useEntityMutations({
    service: eventService,
    keys: eventService.keys,
    noun: 'Event',
  });
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleting, setDeleting] = useState(null);

  const openCreate = () => {
    setForm({ ...EMPTY, date: today(), media: { url: null, file: null } });
    setEditingId(null);
    setModalOpen(true);
  };

  const openEdit = (event) => {
    setForm({
      title: event.title || '',
      description: event.description || '',
      ...toPickerState(event.date),
      location: event.location || '',
      media: { url: event.bannerUrl || null, file: null },
    });
    setEditingId(event._id);
    setModalOpen(true);
  };

  const submit = () => {
    if (!form.title.trim() || !form.description.trim() || !form.date) {
      toast.show('Title, description and date are required', 'error');
      return;
    }
    const fields = {
      title: form.title.trim(),
      description: form.description.trim(),
      date: fromPickerState(form.date, form.time),
      location: form.location,
      ...(form.media.file ? {} : { bannerUrl: form.media.url || '' }),
    };
    const payload = { fields, file: form.media.file };
    if (editingId) {
      update.mutate({ id: editingId, ...payload }, { onSuccess: () => setModalOpen(false) });
    } else {
      create.mutate(payload, { onSuccess: () => setModalOpen(false) });
    }
  };

  return (
    <Screen scroll={false} maxWidth={960}>
      <AdminList
        list={list}
        thumb
        renderItem={({ item }) => (
          <EntityCard
            title={item.title}
            subtitle={item.description}
            imageUrl={item.bannerUrl}
            meta={`${formatDateTime(item.date)}${item.location ? ` · ${item.location}` : ''}`}
            onEdit={() => openEdit(item)}
            onDelete={() => setDeleting(item)}
          />
        )}
        empty={<EmptyState title="No events yet" message="Tap + to schedule your first event." />}
      />

      <AdminAddFab label="New event" onPress={openCreate} />

      <FormModal
        visible={modalOpen}
        title={editingId ? 'Edit event' : 'New event'}
        onClose={() => setModalOpen(false)}
        onSubmit={submit}
        submitting={create.isPending || update.isPending}
      >
        <Field label="Title *">
          <Input
            placeholder="Event title"
            value={form.title}
            onChangeText={(v) => setForm((f) => ({ ...f, title: v }))}
          />
        </Field>
        <Field label="Description *">
          <Input
            placeholder="What is happening?"
            multiline
            style={{ minHeight: 90, textAlignVertical: 'top' }}
            value={form.description}
            onChangeText={(v) => setForm((f) => ({ ...f, description: v }))}
          />
        </Field>
        <FormRow>
          <DateTimeField
            label="Date"
            required
            mode="date"
            value={form.date}
            onChange={(d) => setForm((f) => ({ ...f, date: d }))}
          />
          <DateTimeField
            label="Time"
            mode="time"
            clearable
            placeholder="Optional"
            value={form.time}
            onChange={(t) => setForm((f) => ({ ...f, time: t }))}
          />
        </FormRow>
        <Field label="Location">
          <Input
            placeholder="School auditorium"
            value={form.location}
            onChangeText={(v) => setForm((f) => ({ ...f, location: v }))}
          />
        </Field>
        <ImagePickerField
          label="Banner image (optional)"
          value={form.media}
          onChange={(media) => setForm((f) => ({ ...f, media }))}
        />
      </FormModal>

      <ConfirmDialog
        visible={!!deleting}
        title="Delete event?"
        message={`"${deleting?.title}" will be removed along with its banner.`}
        confirmLabel="Delete"
        danger
        loading={remove.isPending}
        onConfirm={() => remove.mutate(deleting._id, { onSettled: () => setDeleting(null) })}
        onCancel={() => setDeleting(null)}
      />
    </Screen>
  );
}
