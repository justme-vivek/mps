import React, { useState } from 'react';
import { Modal, Platform, Pressable, View } from 'react-native';
import { CalendarDays, Clock, X } from 'lucide-react-native';
import Text from './Text';
import { colors } from '../../theme/tokens';
import { formatClock } from '../../utils/format';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pad = (n) => String(n).padStart(2, '0');
const toWebDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toWebTime = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

let NativePicker = null;
let AndroidPicker = null;
if (Platform.OS !== 'web') {
  const mod = require('@react-native-community/datetimepicker');
  NativePicker = mod.default;
  AndroidPicker = mod.DateTimePickerAndroid;
}

/**
 * Tap-to-pick date or time field (no typing).
 *  Android: the system calendar / clock dialog
 *  iOS:     a bottom sheet with the system picker
 *  Web:     the browser's own date / time control
 * value is a Date (or null); onChange receives a Date (or null when cleared).
 */
export default function DateTimeField({
  label,
  mode = 'date', // 'date' | 'time'
  value,
  onChange,
  placeholder,
  error,
  required = false,
  clearable = false,
  minimumDate,
  maximumDate,
  className = '',
}) {
  const [iosOpen, setIosOpen] = useState(false);
  const [draft, setDraft] = useState(null);
  const isTime = mode === 'time';
  const Icon = isTime ? Clock : CalendarDays;
  const empty = placeholder || (isTime ? 'Select time' : 'Select date');
  const text = value
    ? isTime
      ? formatClock(value)
      : `${value.getDate()} ${MONTHS[value.getMonth()]} ${value.getFullYear()}`
    : empty;
  const border = error ? 'border-danger' : 'border-line';
  const a11y = `${label || (isTime ? 'Time' : 'Date')}: ${value ? text : 'not set'}. Double tap to change.`;

  // Merge a picked value into the current one so date and time can share one Date.
  const merge = (picked) => {
    const base = value ? new Date(value) : new Date();
    if (isTime) base.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
    else base.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate());
    return base;
  };

  const open = () => {
    const start = value || new Date();
    if (Platform.OS === 'android') {
      AndroidPicker.open({
        value: start,
        mode,
        is24Hour: false,
        minimumDate,
        maximumDate,
        onChange: (event, picked) => {
          if (event.type === 'set' && picked) onChange(merge(picked));
        },
      });
    } else {
      setDraft(start);
      setIosOpen(true);
    }
  };

  const webProps =
    Platform.OS === 'web'
      ? {
          value: value ? (isTime ? toWebTime(value) : toWebDate(value)) : '',
          min: minimumDate && !isTime ? toWebDate(minimumDate) : undefined,
          max: maximumDate && !isTime ? toWebDate(maximumDate) : undefined,
        }
      : null;

  return (
    <View className={`mb-4 ${className}`}>
      {label ? (
        <Text className="mb-1.5 text-[14px] font-bold text-ink-soft">
          {label}
          {required ? ' *' : ''}
        </Text>
      ) : null}

      {Platform.OS === 'web' ? (
        <View className={`h-12 flex-row items-center rounded-xl border-[1.5px] bg-surface px-4 ${border}`}>
          <Icon size={20} color={colors.inkMuted} />
          {React.createElement('input', {
            type: isTime ? 'time' : 'date',
            'aria-label': label || (isTime ? 'Time' : 'Date'),
            ...webProps,
            onChange: (e) => {
              const v = e.target.value;
              if (!v) return onChange(null);
              const [a, b, c] = v.split(/[-:]/).map(Number);
              onChange(merge(isTime ? new Date(2000, 0, 1, a, b) : new Date(a, b - 1, c)));
            },
            style: {
              flex: 1,
              minWidth: 0,
              marginLeft: 12,
              height: '100%',
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: 16,
              fontFamily: 'inherit',
              color: value ? colors.ink : colors.inkFaint,
            },
          })}
        </View>
      ) : (
        <View className={`h-12 flex-row items-center rounded-xl border-[1.5px] bg-surface ${border}`}>
          <Pressable
            onPress={open}
            accessibilityRole="button"
            accessibilityLabel={a11y}
            className="h-full flex-1 flex-row items-center px-4"
            style={{ gap: 12 }}
          >
            <Icon size={20} color={colors.inkMuted} />
            <Text className={`text-[16px] ${value ? 'text-ink' : 'text-ink-faint'}`}>{text}</Text>
          </Pressable>
          {clearable && value ? (
            <Pressable
              onPress={() => onChange(null)}
              accessibilityRole="button"
              accessibilityLabel={`Clear ${label || 'value'}`}
              className="h-11 w-11 items-center justify-center"
            >
              <X size={18} color={colors.inkMuted} />
            </Pressable>
          ) : null}
        </View>
      )}

      {Platform.OS === 'web' && clearable && value ? (
        <Pressable
          onPress={() => onChange(null)}
          accessibilityRole="button"
          className="mt-1 min-h-[44px] justify-center self-start"
        >
          <Text className="text-[13px] font-bold text-primary-600">Clear {label?.toLowerCase() || 'value'}</Text>
        </Pressable>
      ) : null}

      {error ? <Text className="mt-1.5 text-[13px] text-danger">{error}</Text> : null}

      {Platform.OS === 'ios' ? (
        <Modal visible={iosOpen} transparent animationType="slide" onRequestClose={() => setIosOpen(false)}>
          <Pressable
            className="flex-1 bg-primary-900/60"
            onPress={() => setIosOpen(false)}
            accessibilityLabel="Close picker"
          />
          <View className="bg-surface px-5 pb-8 pt-3">
            <View className="mb-1 flex-row items-center justify-between">
              <Text className="font-serif text-[20px] text-ink">
                {label || (isTime ? 'Select time' : 'Select date')}
              </Text>
              <Pressable
                onPress={() => {
                  onChange(merge(draft));
                  setIosOpen(false);
                }}
                accessibilityRole="button"
                className="min-h-[44px] justify-center px-2"
              >
                <Text className="text-[16px] font-bold text-primary-600">Done</Text>
              </Pressable>
            </View>
            <NativePicker
              value={draft || new Date()}
              mode={mode}
              display="spinner"
              minimumDate={minimumDate}
              maximumDate={maximumDate}
              onChange={(_, picked) => picked && setDraft(picked)}
            />
          </View>
        </Modal>
      ) : null}
    </View>
  );
}
