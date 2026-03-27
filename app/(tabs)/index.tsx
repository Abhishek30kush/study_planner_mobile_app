import React, { useMemo } from 'react';
import { StyleSheet, View, Text, FlatList, Pressable, SafeAreaView, StatusBar, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { useStudyStore, StudySession } from '@/store/useStudyStore';
import { Colors, Shadows, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInRight, Layout } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

const PriorityBadge = ({ priority, theme }: { priority: string, theme: any }) => {
  if (priority === 'low') return null;
  const isHigh = priority === 'high';
  return (
    <View style={[
      styles.priorityBadge, 
      { backgroundColor: isHigh ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.1)' }
    ]}>
      <View style={[styles.priorityDot, { backgroundColor: isHigh ? '#EF4444' : '#F59E0B' }]} />
      <Text style={[styles.priorityLabel, { color: isHigh ? '#EF4444' : '#F59E0B' }]}>
        {priority.toUpperCase()}
      </Text>
    </View>
  );
};

export default function HomeScreen() {
  const { sessions, toggleSessionCompletion, deleteSession, dailyStats } = useStudyStore();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? 'light'];
  const isDark = colorScheme === 'dark';

  const stats = useMemo(() => {
    const total = sessions.length;
    const completed = sessions.filter(s => s.completed).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    const totalMinutes = sessions.reduce((acc, s) => acc + (s.completed ? s.durationMinutes : 0), 0);
    const totalPlannedMinutes = sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    
    // Productivity Score calculation
    const today = new Date().toISOString().split('T')[0];
    const todayStat = dailyStats.find(s => s.date === today);
    const productivityScore = Math.min(100, (todayStat?.tasksCompleted || 0) * 20 + Math.floor((todayStat?.minutesDone || 0) / 10));

    // Weekly consistency (last 7 days)
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const dateStr = d.toISOString().split('T')[0];
      const stat = dailyStats.find(s => s.date === dateStr);
      return { 
        dayName: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
        intensity: Math.min(1, (stat?.minutesDone || 0) / 120), // 2 hours for full intensity
        hasData: !!stat
      };
    });

    // Breakdown by subject
    const breakdown = sessions.reduce((acc: any, s) => {
      if (!acc[s.subject]) acc[s.subject] = { time: 0, color: s.color || theme.primary };
      acc[s.subject].time += s.durationMinutes;
      return acc;
    }, {});

    return { 
      total, completed, percent, totalMinutes, totalPlannedMinutes, productivityScore, last7Days,
      breakdown: Object.entries(breakdown).sort((a: any, b: any) => b[1].time - a[1].time).slice(0, 3) 
    };
  }, [sessions, dailyStats, theme.primary]);

  const sortedSessions = useMemo(() => {
    return [...sessions].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const priorityOrder = { high: 0, medium: 1, low: 2 };
      return (priorityOrder[a.priority as keyof typeof priorityOrder || 'medium'] ?? 1) - (priorityOrder[b.priority as keyof typeof priorityOrder || 'medium'] ?? 1);
    });
  }, [sessions]);

  const handleStartTimer = (duration: number) => {
    router.push({ pathname: '/(tabs)/timer', params: { duration: duration.toString() } });
  };

  const renderItem = ({ item, index }: { item: StudySession, index: number }) => (
    <Animated.View 
      entering={FadeInRight.delay(index * 100).springify()}
      layout={Layout.springify()}
      style={[
        styles.taskCard, 
        { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 },
        item.completed && { opacity: 0.6 },
        Shadows.sm
      ]}
    >
      <View style={[styles.accentStrip, { backgroundColor: item.color || theme.primary }]} />
      <View style={styles.taskContent}>
        <View style={styles.taskHeader}>
          <View style={styles.subjectContainer}>
            <Text style={[
              styles.taskSubject, 
              { color: theme.text },
              item.completed && { textDecorationLine: 'line-through' }
            ]}>{item.subject}</Text>
            <PriorityBadge priority={item.priority || 'medium'} theme={theme} />
          </View>
          <Pressable onPress={() => toggleSessionCompletion(item.id)}>
            <View style={[
              styles.checkbox, 
              { borderColor: item.completed ? theme.primary : theme.icon },
              item.completed && { backgroundColor: theme.primary }
            ]}>
              {item.completed && <FontAwesome name="check" size={10} color="#FFFFFF" />}
            </View>
          </Pressable>
        </View>
        
        <View style={styles.taskFooter}>
          <View style={styles.taskInfo}>
            <FontAwesome name="clock-o" size={14} color={theme.icon} />
            <Text style={[styles.taskDuration, { color: theme.icon }]}>{item.durationMinutes}m</Text>
          </View>
          <View style={styles.taskActions}>
            {!item.completed && (
              <Pressable 
                style={[styles.miniAction, { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.15)' : '#EEF2FF' }]}
                onPress={() => handleStartTimer(item.durationMinutes)}
              >
                <FontAwesome name="play" size={10} color={theme.primary} />
                <Text style={[styles.miniActionText, { color: theme.primary }]}>FOCUS</Text>
              </Pressable>
            )}
            <Pressable onPress={() => deleteSession(item.id)} style={styles.deleteBtn}>
              <FontAwesome name="trash-o" size={16} color={theme.error} />
            </Pressable>
          </View>
        </View>
      </View>
    </Animated.View>
  );

  const renderHeader = () => {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

    return (
      <View style={styles.headerWrapper}>
        <Animated.View entering={FadeInDown.duration(600)} style={styles.topHeader}>
          <View>
            <Text style={[styles.greetingText, { color: theme.icon }]}>{greeting}, Scholar</Text>
            <Text style={[styles.headerTitle, { color: theme.text }]}>Planner Dashboard</Text>
          </View>
          <Pressable 
            style={({ pressed }) => [
              styles.addBtn, 
              { backgroundColor: theme.primary, opacity: pressed ? 0.9 : 1 },
              Shadows.md
            ]}
            onPress={() => router.push('/add-task')}
          >
            <FontAwesome name="plus" size={18} color="#FFFFFF" />
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(600)}>
          <LinearGradient
            colors={isDark ? ['#4F46E5', '#7C3AED'] : ['#6366F1', '#A855F7']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.progressCard, Shadows.lg]}
          >
            <View style={styles.progressHeader}>
              <View>
                <Text style={styles.progressTitle}>Weekly Progress</Text>
                <Text style={styles.progressSubtitle}>{stats.completed} of {stats.total} sessions finished</Text>
              </View>
              <View style={styles.percentBadge}>
                <Text style={styles.percentText}>{stats.percent}%</Text>
              </View>
            </View>
            
            <View style={styles.progressBarBg}>
              <Animated.View 
                layout={Layout.springify()}
                style={[styles.progressBarFill, { width: `${stats.percent}%` }]} 
              />
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.totalMinutes}</Text>
                <Text style={styles.statLabel}>MINUTES DONE</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.productivityScore}</Text>
                <Text style={styles.statLabel}>DAILY SCORE</Text>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(250)} style={styles.heatmapSection}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Study Consistency</Text>
          <View style={[styles.heatmapCard, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }, Shadows.sm]}>
            <View style={styles.heatmapRow}>
              {stats.last7Days.map((day, i) => (
                <View key={i} style={styles.heatmapDay}>
                  <View style={[
                    styles.heatmapSquare, 
                    { backgroundColor: day.hasData ? theme.primary : theme.border, opacity: day.hasData ? Math.max(0.2, day.intensity) : 0.3 }
                  ]} />
                  <Text style={[styles.heatmapLabel, { color: theme.icon }]}>{day.dayName}</Text>
                </View>
              ))}
            </View>
          </View>
        </Animated.View>

        {stats.total > 0 && stats.breakdown.length > 0 && (
          <Animated.View entering={FadeInDown.delay(300)} style={styles.insightsSection}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Study Insights</Text>
            <View style={[styles.insightsCard, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }, Shadows.sm]}>
              {stats.breakdown.map(([subject, data]: [string, any], index) => (
                <View key={subject} style={[styles.breakdownRow, index !== stats.breakdown.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
                  <View style={[styles.breakdownColor, { backgroundColor: data.color }]} />
                  <Text style={[styles.breakdownSubject, { color: theme.text }]} numberOfLines={1}>{subject}</Text>
                  <Text style={[styles.breakdownTime, { color: theme.text }]}>{data.time}m</Text>
                </View>
              ))}
            </View>
          </Animated.View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Focus Sessions</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <View style={styles.container}>
        {sessions.length === 0 ? (
          <View style={styles.emptyContainer}>
            {renderHeader()}
            <Animated.View entering={FadeInDown.delay(500)} style={styles.emptyContent}>
              <FontAwesome name="book" size={48} color={theme.icon} style={{ marginBottom: 16, opacity: 0.3 }} />
              <Text style={[styles.emptyText, { color: theme.text }]}>No Sessions Planned</Text>
              <Text style={[styles.emptySubtext, { color: theme.icon }]}>Tap the plus button to start organizing your study goals.</Text>
            </Animated.View>
          </View>
        ) : (
          <FlatList
            data={sortedSessions}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            ListHeaderComponent={renderHeader}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  listContainer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  headerWrapper: {
    paddingTop: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  greetingText: {
    fontSize: 14,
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
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressCard: {
    padding: Spacing.lg,
    borderRadius: 24,
    marginBottom: Spacing.lg,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  progressTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 4,
  },
  progressSubtitle: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 13,
    fontWeight: '600',
  },
  percentBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  percentText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  progressBarBg: {
    height: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 5,
    marginBottom: 24,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 5,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statItem: {
    flex: 1,
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 2,
  },
  statLabel: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginHorizontal: 20,
  },
  insightsSection: {
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  heatmapSection: {
    marginBottom: Spacing.lg,
  },
  heatmapCard: {
    padding: 16,
    borderRadius: 24,
  },
  heatmapRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heatmapDay: {
    alignItems: 'center',
    gap: 8,
  },
  heatmapSquare: {
    width: 32,
    height: 32,
    borderRadius: 8,
  },
  heatmapLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  insightsCard: {
    padding: 8,
    borderRadius: 24,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  breakdownColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  breakdownSubject: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  breakdownTime: {
    fontSize: 13,
    fontWeight: '700',
  },
  taskCard: {
    flexDirection: 'row',
    borderRadius: 24,
    marginBottom: 16,
    overflow: 'hidden',
  },
  accentStrip: {
    width: 6,
    height: '100%',
  },
  taskContent: {
    flex: 1,
    padding: 18,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  subjectContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  taskSubject: {
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
  priorityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  priorityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  priorityLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taskInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  taskDuration: {
    fontSize: 13,
    fontWeight: '600',
  },
  taskActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  miniAction: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  miniActionText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  deleteBtn: {
    padding: 4,
  },
  emptyContainer: {
    flex: 1,
  },
  emptyContent: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 40,
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
});
