import React from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBreakpoint } from '../../hooks/useBreakpoint';

/**
 * Shared frame for login, OTP, forgot / new / change password.
 * Scrolls when the screen is short or the keyboard is open, rises with the keyboard,
 * and keeps the form in a column that is comfortable on phones, tablets and laptops.
 */
export default function AuthLayout({ children, center = false, maxWidth = 440 }) {
  const { isMedium } = useBreakpoint();
  return (
    <SafeAreaView className="flex-1 bg-surface-alt">
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: center ? 'center' : isMedium ? 'center' : 'flex-start',
            paddingHorizontal: isMedium ? 32 : 24,
            paddingVertical: 16,
          }}
        >
          <View style={{ width: '100%', maxWidth, alignSelf: 'center' }}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
