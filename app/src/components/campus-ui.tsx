import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing, FadeIn, FadeInDown, FadeOut, useAnimatedStyle, useReducedMotion,
  useSharedValue, withRepeat, withTiming,
} from 'react-native-reanimated';

import { universityName } from '@/data/campus';

export const colors = {
  ink: '#092D36', muted: '#526B71', teal: '#007765', mint: '#5FE8C1',
  paper: '#FFFFFF', mist: '#E7F5F1', amber: '#FFB737', glass: 'rgba(6, 33, 41, 0.91)',
};

export const pin = require('@/assets/brand/campus-pin.png');
export const shadow = '0 4px 18px rgba(5, 40, 48, 0.17)';

const icons = {
  back: { ios: 'chevron.left', android: 'arrow_back' },
  next: { ios: 'chevron.right', android: 'chevron_right' },
  previous: { ios: 'chevron.left', android: 'chevron_left' },
  plus: { ios: 'plus', android: 'add' },
  minus: { ios: 'minus', android: 'remove' },
  fit: { ios: 'viewfinder', android: 'center_focus_strong' },
  locate: { ios: 'scope', android: 'my_location' },
  walk: { ios: 'figure.walk', android: 'directions_walk' },
  building: { ios: 'building.columns.fill', android: 'account_balance' },
  tour: { ios: 'pano.fill', android: 'panorama' },
  expand: { ios: 'arrow.up.right', android: 'north_east' },
  direction: { ios: 'location.north.fill', android: 'navigation' },
  route: { ios: 'arrow.turn.up.right', android: 'turn_right' },
  retry: { ios: 'arrow.clockwise', android: 'refresh' },
} satisfies Record<string, SymbolViewProps['name']>;

type IconName = keyof typeof icons;
export function Icon({ name, color = colors.ink, size = 22 }: {
  name: IconName; color?: string; size?: number;
}) {
  return <SymbolView name={icons[name]} tintColor={color} size={size} />;
}

export function Control({ icon, label, onPress, dark = false }: {
  icon: IconName; label: string; onPress: () => void; dark?: boolean;
}) {
  return (
    <Pressable accessibilityLabel={label} accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [styles.control, pressed && styles.pressed]}>
      <Icon name={icon} color={dark ? colors.mint : colors.ink} />
    </Pressable>
  );
}

export function Action({ label, icon, onPress }: {
  label: string; icon: IconName; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
      <Icon name={icon} color={colors.paper} size={20} />
      <Text style={styles.buttonLabel}>{label}</Text>
    </Pressable>
  );
}

export function Loader({ label }: { label: string }) {
  const rotation = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!reduced) {
      rotation.set(withRepeat(withTiming(360, { duration: 1100, easing: Easing.linear }), -1));
    }
  }, [rotation, reduced]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: rotation.get() + 'deg' }] }));
  return (
    <Animated.View exiting={FadeOut.duration(200)} style={styles.loading} pointerEvents="none">
      <View style={styles.pill}>
        <Animated.View style={[styles.ring, spin]} />
        <Text accessibilityLiveRegion="polite" style={styles.buttonLabel}>{label}</Text>
      </View>
    </Animated.View>
  );
}

export function LaunchScreen({ onFinish }: { onFinish: () => void }) {
  const reduced = useReducedMotion();
  useEffect(() => {
    const timeout = setTimeout(onFinish, reduced ? 450 : 1250);
    return () => clearTimeout(timeout);
  }, [onFinish, reduced]);

  return (
    <Animated.View style={styles.launch} exiting={FadeOut.duration(300)}>
      {[200, 320, 480, 680].map((diameter, i) => (
        <Animated.View key={diameter} entering={FadeIn.delay(i * 100).duration(450)}
          style={[styles.orbit, { width: diameter, height: diameter, borderRadius: diameter / 2 }]} />
      ))}
      <Image source={pin} style={styles.pin} />
      <Animated.View entering={FadeInDown.duration(520)} style={styles.wordmark}>
        <Text style={styles.brand}>Campus <Text style={styles.mint}>360°</Text></Text>
        <Text style={styles.university}>{universityName}</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  launch: { ...StyleSheet.absoluteFill, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  orbit: { position: 'absolute', borderColor: 'rgba(95,232,193,0.10)', borderWidth: 1 },
  pin: { width: 108, height: 108 },
  wordmark: { position: 'absolute', top: '50%', marginTop: 74, alignItems: 'center', paddingHorizontal: 22, gap: 9 },
  brand: { fontSize: 38, fontWeight: '800', letterSpacing: -1.5, color: colors.paper },
  mint: { color: colors.mint },
  university: { color: '#C1DDD9', fontSize: 14, textAlign: 'center', fontWeight: '500' },
  loading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.glass, padding: 17, gap: 12, borderRadius: 32 },
  ring: { width: 20, height: 20, borderRadius: 10, borderWidth: 2.5, borderColor: '#326068', borderTopColor: colors.mint, borderRightColor: colors.mint },
  control: { width: 46, height: 46, justifyContent: 'center', alignItems: 'center', borderRadius: 23 },
  pressed: { opacity: 0.65, transform: [{ scale: 0.96 }] },
  action: { backgroundColor: colors.teal, borderRadius: 15, paddingVertical: 14, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 9 },
  buttonLabel: { color: colors.paper, fontWeight: '700', fontSize: 15 },
});
