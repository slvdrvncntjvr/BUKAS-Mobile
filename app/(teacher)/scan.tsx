import { useState } from 'react';
import { View, Text, Pressable, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import Animated, { FadeIn } from 'react-native-reanimated';
import { colors } from '@/lib/colors';
import { useAuthStore } from '@/lib/store';
import { saveQrSyncLog, getTeacherClasses } from '@/lib/api';

export default function ScanScreen() {
  const insets = useSafeAreaInsets();
  const profile = useAuthStore(s => s.profile);
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [lastStudent, setLastStudent] = useState<string | null>(null);

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);

    try {
      const payload = JSON.parse(data);
      if (!payload.student_id || !payload.student_name) {
        Alert.alert('Invalid QR', 'This QR code is not a valid student progress code.');
        return;
      }

      setLastStudent(payload.student_name);

      // Get teacher class
      const classes = await getTeacherClasses(profile!.id);
      const classId = classes[0]?.id;

      // Save sync log
      await saveQrSyncLog({
        teacher_id: profile!.id,
        student_id: payload.student_id,
        class_id: classId || payload.class_id,
        payload_json: payload,
      });

      Alert.alert(
        'Synced!',
        `${payload.student_name}\nStreak: ${payload.streak} days\nScores: ${payload.scores?.length || 0} attempts`,
        [{ text: 'OK' }]
      );
    } catch (e) {
      Alert.alert('Error', 'Could not read QR data.');
    } finally {
      setTimeout(() => setScanned(false), 2000);
    }
  };

  if (!permission) {
    return <View style={{ flex: 1, backgroundColor: colors.cream }} />;
  }

  if (!permission.granted) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
        <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16, color: colors.textPrimary, textAlign: 'center', marginBottom: 16 }}>
          Camera permission is needed to scan student QR codes
        </Text>
        <Pressable onPress={requestPermission} style={{ paddingVertical: 14, paddingHorizontal: 28, borderRadius: 16, backgroundColor: colors.forest }}>
          <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 14, color: 'white' }}>Grant Permission</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Animated.View entering={FadeIn.duration(300)} style={{ flex: 1, backgroundColor: colors.cream }}>
      <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 20, marginBottom: 16 }}>
        <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, color: colors.textPrimary }}>
          Scan QR
        </Text>
        <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 12, color: colors.textMuted, marginTop: 4 }}>
          Point camera at student progress QR code
        </Text>
      </View>

      <View style={{ flex: 1, marginHorizontal: 20, borderRadius: 24, overflow: 'hidden', marginBottom: 20 }}>
        <CameraView
          style={{ flex: 1 }}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        />
        {/* Overlay frame */}
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 220, height: 220, borderWidth: 3, borderColor: 'rgba(255,255,255,0.7)', borderRadius: 20 }} />
        </View>
      </View>

      {lastStudent && (
        <View style={{ marginHorizontal: 20, marginBottom: 20, padding: 14, borderRadius: 14, backgroundColor: 'rgba(45,90,63,0.08)' }}>
          <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 13, color: colors.forest }}>
            ✓ Last synced: {lastStudent}
          </Text>
        </View>
      )}
    </Animated.View>
  );
}
