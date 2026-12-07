import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { hexToRgba } from '../src/theme';

type StevsSwitchProps = {
  value: boolean;
  onValueChange: (next: boolean) => void;
  activeColor?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
};

export function StevsSwitch({
  value,
  onValueChange,
  activeColor = '#e11d48',
  disabled = false,
  accessibilityLabel,
}: StevsSwitchProps) {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: value ? 1 : 0,
      speed: 22,
      bounciness: 5,
      useNativeDriver: false,
    }).start();
  }, [value, anim]);

  const translateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 22],
  });

  const trackBg = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#323540', activeColor],
  });

  return (
    <Pressable
      onPress={() => {
        if (!disabled) onValueChange(!value);
      }}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      style={({ pressed }) => [
        styles.wrap,
        disabled && { opacity: 0.45 },
        pressed && !disabled && { opacity: 0.88 },
      ]}
    >
      <Animated.View
        style={[
          styles.track,
          {
            backgroundColor: trackBg,
            shadowColor: value ? activeColor : '#000000',
            shadowOpacity: value ? 0.48 : 0.2,
            borderColor: value ? hexToRgba(activeColor, 0.55) : 'rgba(255,255,255,0.1)',
          },
        ]}
      >
        <Animated.View style={[styles.thumb, { transform: [{ translateX }] }]} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  track: {
    width: 50,
    height: 28,
    borderRadius: 14,
    padding: 3,
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  thumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
});
