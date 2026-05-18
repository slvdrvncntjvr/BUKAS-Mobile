import { Pressable, Text } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { colors } from '@/lib/colors';

type Props = {
  onPress?: () => void;
  label?: string;
};

export function BackButton({ onPress, label = 'Back' }: Props) {
  const router = useRouter();
  return (
    <Pressable
      onPress={onPress ?? (() => router.back())}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        minHeight: 48,
        marginBottom: 12,
      }}
      hitSlop={8}
    >
      <ArrowLeft size={20} color={colors.textSecondary} />
      <Text
        style={{
          fontFamily: 'PlusJakartaSans_500Medium',
          fontSize: 14,
          color: colors.textSecondary,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
