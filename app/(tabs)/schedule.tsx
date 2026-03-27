import React from 'react';
import { StyleSheet, View, Text, SectionList, Pressable, SafeAreaView, StatusBar } from 'react-native';
import { useStudyStore, StudySession } from '@/store/useStudyStore';
import { Colors, Shadows, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';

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

export default function ScheduleScreen() {
  const { sessions } = useStudyStore();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? 'light'];
  const isDark = colorScheme === 'dark';

  const renderHeader = () => (
    <View style={styles.headerWrapper}>
      <Text style={[styles.greetingText, { color: theme.icon }]}>TIMELINE</Text>
      <Text style={[styles.headerTitle, { color: theme.text }]}>Study Schedule</Text>
    </View>
  );

  // Group sessions by date and format nicely
  const groupedSessions = sessions.reduce((acc, session) => {
    const dateStr = new Date(session.date).toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
    if (!acc[dateStr]) {
      acc[dateStr] = [];
    }
    acc[dateStr].push(session);
    return acc;
  }, {} as Record<string, StudySession[]>);

  const sections = Object.keys(groupedSessions).map((date) => ({
    title: date,
    data: groupedSessions[date],
  })).sort((a, b) => new Date(a.title).getTime() - new Date(b.title).getTime());

  const renderItem = ({ item, index, section }: { item: StudySession, index: number, section: any }) => {
    const isLast = index === section.data.length - 1;
    
    return (
      <Animated.View 
        entering={FadeInDown.delay(index * 100).springify()}
        style={styles.timelineRow}
      >
        <View style={styles.timelineIndicators}>
          <View style={[
            styles.dot, 
            { backgroundColor: item.completed ? theme.success : (item.color || theme.primary) },
            { borderColor: theme.background }
          ]} />
          {!isLast && <View style={[styles.line, { backgroundColor: theme.border }]} />}
        </View>

        <View style={[
          styles.card, 
          { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 },
          item.completed && { opacity: 0.6 },
          Shadows.sm
        ]}>
          <View style={[styles.accentStrip, { backgroundColor: item.color || theme.primary }]} />
          <View style={styles.cardContent}>
            <View style={styles.cardHeader}>
              <View style={styles.subjectRow}>
                <Text style={[
                  styles.cardTitle, 
                  { color: theme.text },
                  item.completed && { textDecorationLine: 'line-through' }
                ]}>{item.subject}</Text>
                <PriorityBadge priority={item.priority || 'medium'} theme={theme} />
              </View>
              {item.completed && <FontAwesome name="check-circle" size={18} color={theme.success} />}
            </View>
            
            <View style={styles.cardFooter}>
              <View style={[styles.timeTag, { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.1)' : '#EEF2FF' }]}>
                <FontAwesome name="clock-o" size={12} color={theme.primary} style={{ marginRight: 6 }} />
                <Text style={[styles.timeText, { color: theme.primary }]}>{item.durationMinutes}m</Text>
              </View>
              {item.notes ? (
                <Text style={[styles.notesText, { color: theme.icon }]} numberOfLines={1}>{item.notes}</Text>
              ) : null}
            </View>
          </View>
        </View>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <View style={styles.container}>
        {sections.length === 0 ? (
          <View style={styles.emptyContainer}>
            {renderHeader()}
            <View style={[styles.emptyIconCircle, { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.1)' : '#EEF2FF' }]}>
              <FontAwesome name="calendar-times-o" size={40} color={theme.primary} />
            </View>
            <Text style={[styles.emptyText, { color: theme.text }]}>Clear Skies Ahead</Text>
            <Text style={[styles.emptySubText, { color: theme.icon }]}>Your schedule is wonderfully clear. Add some study sessions to see your elegant timeline here.</Text>
          </View>
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            ListHeaderComponent={renderHeader}
            renderSectionHeader={({ section: { title } }) => (
              <Animated.View entering={FadeInRight} style={styles.sectionHeader}>
                <View style={[styles.datePill, { backgroundColor: theme.primary }, Shadows.sm]}>
                  <Text style={styles.dateText}>{title}</Text>
                </View>
              </Animated.View>
            )}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            stickySectionHeadersEnabled={false}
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
    paddingBottom: Spacing.xxl,
    paddingHorizontal: Spacing.lg,
  },
  headerWrapper: {
    paddingTop: Spacing.sm,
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
  sectionHeader: {
    marginBottom: Spacing.md,
    marginTop: Spacing.sm,
    alignItems: 'flex-start',
  },
  datePill: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  dateText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.5,
  },
  timelineRow: {
    flexDirection: 'row',
    marginBottom: Spacing.md,
  },
  timelineIndicators: {
    alignItems: 'center',
    marginRight: 16,
    width: 20,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginTop: 8,
    borderWidth: 3,
    zIndex: 2,
  },
  line: {
    width: 2,
    flex: 1,
    marginTop: -4,
    marginBottom: -Spacing.lg,
    zIndex: 1,
  },
  card: {
    flex: 1,
    borderRadius: 20,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  accentStrip: {
    width: 4,
    height: '100%',
  },
  cardContent: {
    flex: 1,
    padding: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  subjectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  cardTitle: {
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
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  timeText: {
    fontWeight: '700',
    fontSize: 12,
  },
  notesText: {
    fontSize: 12,
    flex: 1,
    marginLeft: 12,
    fontStyle: 'italic',
    opacity: 0.7,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xxl,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  emptyText: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubText: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
});
