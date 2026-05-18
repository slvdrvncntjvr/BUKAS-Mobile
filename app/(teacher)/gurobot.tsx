import { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, Pressable, FlatList, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Send } from 'lucide-react-native';
import { Image } from 'expo-image';
import Animated, { FadeIn } from 'react-native-reanimated';
import { colors } from '@/lib/colors';
import { owlHardworking } from '@/lib/assets';
import { useAuthStore } from '@/lib/store';
import { getChatHistory, saveChatMessage } from '@/lib/api';
import { askTommy, type ChatMessage } from '@/lib/groq';

type DisplayMessage = { id: string; role: 'user' | 'bot'; content: string };

export default function GurobotScreen() {
  const insets = useSafeAreaInsets();
  const profile = useAuthStore(s => s.profile);
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const flatRef = useRef<FlatList>(null);

  useEffect(() => {
    loadHistory();
  }, [profile]);

  const loadHistory = async () => {
    if (!profile) return;
    const history = await getChatHistory(profile.id);
    setMessages(history.map((m, i) => ({ id: `${i}`, role: m.role, content: m.content })));
  };

  const handleSend = async () => {
    if (!input.trim() || sending || !profile) return;
    const text = input.trim();
    setInput('');

    const userMsg: DisplayMessage = { id: `${Date.now()}`, role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);
    setSending(true);

    // Save user message
    await saveChatMessage(profile.id, 'user', text);

    // Build history for context
    const history: ChatMessage[] = messages.slice(-10).map(m => ({ role: m.role, content: m.content }));
    history.push({ role: 'user', content: text });

    try {
      const reply = await askTommy(text, history);
      const botMsg: DisplayMessage = { id: `${Date.now() + 1}`, role: 'bot', content: reply };
      setMessages(prev => [...prev, botMsg]);
      await saveChatMessage(profile.id, 'bot', reply);
    } catch (e) {
      const errMsg: DisplayMessage = { id: `${Date.now() + 1}`, role: 'bot', content: 'Sorry, I had trouble responding. Try again!\n\n— Tommy 🦉' };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setSending(false);
    }
  };

  const renderItem = ({ item }: { item: DisplayMessage }) => {
    const isBot = item.role === 'bot';
    return (
      <View style={{ flexDirection: 'row', justifyContent: isBot ? 'flex-start' : 'flex-end', marginBottom: 12, paddingHorizontal: 16 }}>
        {isBot && (
          <Image source={owlHardworking} style={{ width: 28, height: 28, borderRadius: 8, marginRight: 8, marginTop: 4 }} contentFit="cover" />
        )}
        <View style={{ maxWidth: '75%', padding: 12, borderRadius: 16, backgroundColor: isBot ? 'white' : colors.forest, borderWidth: isBot ? 1 : 0, borderColor: colors.borderLight }}>
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 13, color: isBot ? colors.textPrimary : 'white', lineHeight: 19 }}>
            {item.content}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <Animated.View entering={FadeIn.duration(300)} style={{ flex: 1, backgroundColor: colors.cream }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={0}>
        {/* Header */}
        <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.borderLight, backgroundColor: 'white' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Image source={owlHardworking} style={{ width: 36, height: 36, borderRadius: 10 }} contentFit="cover" />
            <View>
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 16, color: colors.textPrimary }}>Tommy AI</Text>
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 11, color: colors.textMuted }}>Your teaching assistant</Text>
            </View>
          </View>
        </View>

        {/* Messages */}
        <FlatList
          ref={flatRef}
          data={messages}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          contentContainerStyle={{ paddingVertical: 16 }}
          onContentSizeChange={() => flatRef.current?.scrollToEnd()}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 60 }}>
              <Image source={owlHardworking} style={{ width: 80, height: 80, borderRadius: 16, marginBottom: 16 }} contentFit="cover" />
              <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14, color: colors.textMuted, textAlign: 'center' }}>
                Hi Guro! Ask me to generate lessons,{'\n'}quizzes, or teaching tips.
              </Text>
            </View>
          }
        />

        {/* Input */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, paddingBottom: insets.bottom + 10, borderTopWidth: 1, borderTopColor: colors.borderLight, backgroundColor: 'white' }}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Ask Tommy anything..."
            placeholderTextColor={colors.textMuted}
            multiline
            style={{ flex: 1, fontFamily: 'PlusJakartaSans_400Regular', fontSize: 14, color: colors.textPrimary, maxHeight: 100, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16, backgroundColor: colors.creamDark }}
          />
          <Pressable onPress={handleSend} disabled={!input.trim() || sending} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: input.trim() ? colors.forest : colors.creamDark, alignItems: 'center', justifyContent: 'center' }}>
            {sending ? <ActivityIndicator color="white" size="small" /> : <Send size={18} color={input.trim() ? 'white' : colors.textMuted} />}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}
