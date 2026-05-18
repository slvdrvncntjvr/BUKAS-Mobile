import { ReactNode } from 'react';
import { View, ScrollView, ViewStyle, StyleProp } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import { colors } from '@/lib/colors';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  showsVerticalScrollIndicator?: boolean;
};

export function Screen({
  children,
  scroll = true,
  padded = true,
  contentStyle,
  showsVerticalScrollIndicator = false,
}: Props) {
  const insets = useSafeAreaInsets();

  if (!scroll) {
    return (
      <Animated.View
        entering={FadeIn.duration(300)}
        style={[
          { flex: 1, backgroundColor: colors.cream, paddingTop: insets.top },
          padded && { paddingHorizontal: 20 },
          contentStyle,
        ]}
      >
        {children}
      </Animated.View>
    );
  }

  return (
    <Animated.View
      entering={FadeIn.duration(300)}
      style={{ flex: 1, backgroundColor: colors.cream }}
    >
      <ScrollView
        contentContainerStyle={[
          {
            paddingTop: insets.top + 8,
            paddingBottom: 24,
          },
          padded && { paddingHorizontal: 20 },
          contentStyle,
        ]}
        showsVerticalScrollIndicator={showsVerticalScrollIndicator}
      >
        {children}
      </ScrollView>
    </Animated.View>
  );
}

export function BackButtonRow({ onPress, children }: { onPress?: () => void; children?: ReactNode }) {
  return <View style={{ marginBottom: 8 }}>{children}</View>;
}
