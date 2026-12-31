import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import { useIsFetching } from '@tanstack/react-query';
import { useUploadProgress } from '../../services/uploadProgress';
import useReducedMotion from '../../hooks/useReducedMotion';

/**
 * Thin indeterminate bar at the very top while anything is fetching. It only
 * appears after 350ms, so quick loads (and cached screens) never flash it.
 */
export default function TopProgress() {
  const fetching = useIsFetching() > 0;
  const [visible, setVisible] = useState(false);
  const [width, setWidth] = useState(0);
  const run = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();

  useEffect(() => {
    const t = setTimeout(() => setVisible(fetching), fetching ? 350 : 150);
    return () => clearTimeout(t);
  }, [fetching]);

  useEffect(() => {
    if (!visible || reduced) return undefined;
    const loop = Animated.loop(
      Animated.timing(run, {
        toValue: 1,
        duration: 1100,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      })
    );
    loop.start();
    return () => loop.stop();
  }, [visible, run, reduced]);

  const upload = useUploadProgress();
  if (!visible && upload === null) return null;
  // A real upload shows true progress; other loading stays indeterminate.
  const bar = upload === null ? (reduced ? width : width * 0.35) : width * upload;
  return (
    <View
      pointerEvents="none"
      accessibilityRole="progressbar"
      accessibilityLabel="Uploading"
      accessibilityValue={upload === null ? undefined : { min: 0, max: 100, now: Math.round(upload * 100) }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, zIndex: 90, overflow: 'hidden' }}
    >
      <Animated.View
        style={{
          width: bar,
          height: 3,
          backgroundColor: '#2A44B8',
          borderRadius: 2,
          transform:
            upload === null && !reduced
              ? [{ translateX: run.interpolate({ inputRange: [0, 1], outputRange: [-bar, width] }) }]
              : [],
        }}
      />
    </View>
  );
}
