import React, { useState } from 'react';
import { View, ScrollView, Text, TextInput, StyleSheet, Pressable, Platform, StatusBar, KeyboardAvoidingView, TouchableOpacity, SafeAreaView } from 'react-native';
import { router } from 'expo-router';
import { useStudyStore } from '@/store/useStudyStore';
import { Colors, Spacing, Shadows } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import FontAwesome from '@expo/vector-icons/FontAwesome';

const PRESET_COLORS = ['#6366F1', '#EC4899', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6'];
const PRIORITIES = ['low', 'medium', 'high'] as const;

export default function AddTaskScreen() {
  const [subject, setSubject] = useState('');
  const [duration, setDuration] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0]);
  const [selectedPriority, setSelectedPriority] = useState<'low' | 'medium' | 'high'>('medium');

  const { addSession } = useStudyStore();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? 'light'];
  const isDark = colorScheme === 'dark';

  const handleSave = () => {
    if (!subject.trim() || !duration.trim()) {
      alert('Subject and duration are required.');
      return;
    }

    addSession({
      subject,
      durationMinutes: parseInt(duration, 10) || 60,
      notes,
      date: new Date().toISOString(),
      completed: false,
      color: selectedColor,
      priority: selectedPriority,
    });

    router.back();
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <ScrollView 
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
          
          <View style={styles.headerWrapper}>
            <Pressable onPress={() => router.back()} style={styles.backBtn}>
              <FontAwesome name="chevron-left" size={16} color={theme.text} />
            </Pressable>
            <View>
              <Text style={[styles.greetingText, { color: theme.icon }]}>NEW GOAL</Text>
              <Text style={[styles.headerTitle, { color: theme.text }]}>Plan Session</Text>
            </View>
          </View>
          
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: theme.icon }]}>SUBJECT</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
              placeholder="e.g., Quantum Physics"
              placeholderTextColor={theme.icon}
              value={subject}
              onChangeText={setSubject}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: theme.icon }]}>SUBJECT COLOR</Text>
            <View style={styles.colorGrid}>
              {PRESET_COLORS.map(color => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorCircle,
                    { backgroundColor: color },
                    selectedColor === color && { borderWidth: 3, borderColor: theme.text }
                  ]}
                  onPress={() => setSelectedColor(color)}
                />
              ))}
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: theme.icon }]}>PRIORITY</Text>
            <View style={[styles.priorityToggle, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }]}>
              {PRIORITIES.map(priority => (
                <TouchableOpacity
                  key={priority}
                  style={[
                    styles.priorityOption,
                    selectedPriority === priority && { backgroundColor: theme.card },
                    selectedPriority === priority && Shadows.sm
                  ]}
                  onPress={() => setSelectedPriority(priority)}
                >
                  <Text style={[
                    styles.priorityText,
                    { color: selectedPriority === priority ? (priority === 'high' ? theme.error : theme.text) : theme.icon },
                    selectedPriority === priority && { fontWeight: '700' }
                  ]}>
                    {priority.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: theme.icon }]}>DURATION (MINUTES)</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
              placeholder="60"
              placeholderTextColor={theme.icon}
              keyboardType="numeric"
              value={duration}
              onChangeText={setDuration}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: theme.icon }]}>NOTES</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text, height: 100, textAlignVertical: 'top' }]}
              placeholder="Write some details..."
              placeholderTextColor={theme.icon}
              multiline
              value={notes}
              onChangeText={setNotes}
            />
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.saveBtn, 
              { backgroundColor: theme.primary, opacity: pressed ? 0.9 : 1 },
              Shadows.md
            ]}
            onPress={handleSave}
          >
            <Text style={styles.saveBtnText}>Plan Session</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
    flexGrow: 1,
  },
  headerWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Spacing.sm,
    marginBottom: Spacing.lg,
    gap: 16,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  greetingText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  formGroup: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 10,
    marginLeft: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
  },
  colorGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  colorCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  priorityToggle: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 16,
  },
  priorityOption: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 12,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
  },
  saveBtn: {
    marginTop: Spacing.md,
    padding: 18,
    borderRadius: 20,
    alignItems: 'center',
  },
  saveBtnText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '800',
  },
});
