import React, { useRef } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import Text from '../ui/Text';
import Button from '../ui/Button';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { colors } from '../../theme/tokens';

/**
 * Form modal used by all admin CRUD screens.
 *  Phones:            bottom sheet up to 92% of the screen, content scrolls, Save stays pinned
 *  Tablets / laptops: centred dialog (max 640px) that always fits the window height
 * The sheet rises with the keyboard on Android and iOS (edge-to-edge safe).
 */
export default function FormModal({
  visible,
  title,
  onClose,
  onSubmit,
  submitLabel = 'Save',
  submitting = false,
  children,
}) {
  const { isMedium, height } = useBreakpoint();
  const insets = useSafeAreaInsets();
  // A second press within 800 ms is a double tap: the button only disables after React re-renders.
  // shortcut: time-based, so a validation failure can be retried after 800 ms; upgrade to server idempotency keys if needed.
  const lastPress = useRef(0);
  const press = () => {
    const now = Date.now();
    if (submitting || now - lastPress.current < 800) return;
    lastPress.current = now;
    onSubmit?.();
  };
  const maxHeight = isMedium ? Math.max(320, height - 48) : Math.round(height * 0.92);

  return (
    <Modal
      visible={visible}
      animationType={isMedium ? 'fade' : 'slide'}
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior="padding"
        className={`flex-1 bg-primary-900/60 ${isMedium ? 'items-center justify-center px-6' : 'justify-end'}`}
      >
        {!isMedium ? <Pressable className="flex-1" onPress={onClose} accessibilityLabel="Close form" /> : null}
        <View
          className={`w-full overflow-hidden border-line bg-surface ${
            isMedium ? 'rounded-card border-[1.5px]' : 'rounded-t-[28px] border-t-[1.5px]'
          }`}
          style={{ maxWidth: isMedium ? 640 : undefined, maxHeight }}
        >
          <View className="flex-row items-center justify-between px-5 pb-1 pt-4">
            <Text accessibilityRole="header" className="flex-1 pr-2 font-serif text-[22px] text-ink">
              {title}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close"
              className="h-11 w-11 items-center justify-center"
            >
              <X size={22} color={colors.inkMuted} />
            </Pressable>
          </View>

          <ScrollView
            style={{ flexGrow: 0, flexShrink: 1 }}
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8 }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>

          <View
            className="border-t-[1.5px] border-line px-5 pt-3"
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}
          >
            <Button title={submitLabel} onPress={press} loading={submitting} size="lg" />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
