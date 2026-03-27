import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, Pressable, ScrollView, Dimensions, TouchableOpacity, Vibration, StatusBar, SafeAreaView } from 'react-native';
import { useAudioPlayer } from 'expo-audio';
import { useLocalSearchParams } from 'expo-router';
import { useStudyStore } from '@/store/useStudyStore';
import { Colors, Shadows, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import Animated, { FadeInDown, FadeInUp, useAnimatedStyle, withSpring } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

type WatchFace = 'Ring' | 'Digital' | 'Minimalist';

export default function TimerScreen() {
  const params = useLocalSearchParams<{ duration?: string }>();
  const [seconds, setSeconds] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [watchFace, setWatchFace] = useState<WatchFace>('Ring');
  
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? 'light'];
  const isDark = colorScheme === 'dark';
  const { addDailyMinutes } = useStudyStore();
  const [initialSeconds, setInitialSeconds] = useState(25 * 60);

  useEffect(() => {
    if (params.duration) {
      const durationMins = parseInt(params.duration, 10);
      if (!isNaN(durationMins)) {
        setSeconds(durationMins * 60);
        setInitialSeconds(durationMins * 60);
        setIsActive(false);
      }
    }
  }, [params.duration]);

  const player = useAudioPlayer('https://actions.google.com/sounds/v1/alarms/beep_short.ogg');

  async function playAlarmSound() {
    try {
      player.play();
      Vibration.vibrate([500, 500, 500, 500]);
    } catch (e) {
      console.log('Error playing sound:', e);
      Vibration.vibrate([1000, 1000, 1000]);
    }
  }

  useEffect(() => {
    let interval: any = null;
    if (isActive && seconds > 0) {
      interval = setInterval(() => {
        setSeconds(prev => prev - 1);
      }, 1000);
    } else if (seconds === 0 && isActive) {
      setIsActive(false);
      playAlarmSound();
      const minutesCompleted = Math.floor(initialSeconds / 60);
      addDailyMinutes(minutesCompleted);
      alert('Time is up! Great job focusing.');
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, seconds]);

  const toggleTimer = () => setIsActive(!isActive);
  
  const adjustTimer = (amountMinutes: number) => {
    if (!isActive) {
      setSeconds(prev => {
        const newVal = Math.max(60, prev + amountMinutes * 60);
        setInitialSeconds(newVal);
        return newVal;
      });
    }
  };
  
  const resetTimer = () => {
    setIsActive(false);
    setSeconds(25 * 60);
  };

  const formatTime = (totalSeconds: number) => {
    const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const s = (totalSeconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const renderTimerFace = () => {
    switch (watchFace) {
      case 'Digital':
        return (
          <Animated.View 
            entering={FadeInUp}
            style={[styles.digitalContainer, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }, Shadows.md]}
          >
            <Text style={[styles.digitalText, { color: isActive ? theme.error : theme.primary }]}>
              {formatTime(seconds)}
            </Text>
            <Text style={[styles.timerSubText, { color: theme.icon, marginTop: 10 }]}>FOCUS TIME REMAINING</Text>
          </Animated.View>
        );
      case 'Minimalist':
        return (
          <Animated.View entering={FadeInUp} style={styles.minimalistContainer}>
            <Text style={[styles.minimalistText, { color: theme.text }]}>
              {formatTime(seconds)}
            </Text>
          </Animated.View>
        );
      case 'Ring':
      default:
        return (
          <Animated.View entering={FadeInUp} style={styles.timerCircleContainer}>
            <View style={[styles.outerRing, { borderColor: theme.border }]} />
            <View style={[
              styles.innerRing, 
              { borderColor: isActive ? theme.error : theme.primary },
              Shadows.md
            ]}>
              <Text style={[styles.timerText, { color: theme.text }]}>
                {formatTime(seconds)}
              </Text>
              <Text style={[styles.timerSubText, { color: theme.icon }]}>minutes left</Text>
            </View>
          </Animated.View>
        );
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
        <View style={styles.headerWrapper}>
          <Text style={[styles.greetingText, { color: theme.icon }]}>STAY FOCUSED</Text>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Pomodoro Timer</Text>
        </View>

        {!isActive && (
          <Animated.View entering={FadeInDown.delay(200)} style={[styles.watchFaceToggle, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0,0,0,0.05)' }]}>
            {(['Ring', 'Digital', 'Minimalist'] as WatchFace[]).map((face) => (
              <TouchableOpacity 
                key={face}
                style={[
                  styles.toggleOption, 
                  watchFace === face && { backgroundColor: theme.card },
                  watchFace === face && Shadows.sm
                ]}
                onPress={() => setWatchFace(face)}
              >
                <Text style={[
                  styles.toggleText, 
                  { color: watchFace === face ? theme.text : theme.icon },
                  watchFace === face && { fontWeight: '700' }
                ]}>
                  {face}
                </Text>
              </TouchableOpacity>
            ))}
          </Animated.View>
        )}

        {renderTimerFace()}

        {!isActive ? (
          <Animated.View entering={FadeInDown.delay(400)} style={styles.adjustWrapper}>
            <Pressable onPress={() => adjustTimer(-5)} style={[styles.adjustBtn, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }, Shadows.sm]}>
              <FontAwesome name="minus" size={14} color={theme.primary} />
              <Text style={[styles.adjustText, { color: theme.primary }]}>5m</Text>
            </Pressable>
            <Text style={[styles.adjustCenterText, { color: theme.icon }]}>Adjust Time</Text>
            <Pressable onPress={() => adjustTimer(5)} style={[styles.adjustBtn, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }, Shadows.sm]}>
              <FontAwesome name="plus" size={14} color={theme.primary} />
              <Text style={[styles.adjustText, { color: theme.primary }]}>5m</Text>
            </Pressable>
          </Animated.View>
        ) : (
          <View style={styles.activePlaceholder}>
            <Animated.Text entering={FadeInDown} style={[styles.activeFocusText, { color: theme.error }]}>Deep work in progress...</Animated.Text>
          </View>
        )}

        <View style={styles.controls}>
          <Animated.View entering={FadeInDown.delay(600)}>
            <Pressable 
              style={({ pressed }) => [
                styles.playButton, 
                { 
                  backgroundColor: isActive ? 'rgba(239, 68, 68, 0.15)' : theme.primary,
                  opacity: pressed ? 0.9 : 1,
                },
                !isActive && Shadows.md
              ]} 
              onPress={toggleTimer}
            >
              <FontAwesome name={isActive ? "pause" : "play"} size={20} color={isActive ? theme.error : "#FFFFFF"} style={{ marginRight: 12 }} />
              <Text style={[styles.playButtonText, { color: isActive ? theme.error : "#FFFFFF" }]}>
                {isActive ? 'Pause' : 'Start Focus'}
              </Text>
            </Pressable>
          </Animated.View>
          
          <Animated.View entering={FadeInDown.delay(700)}>
            <Pressable 
              style={({ pressed }) => [
                styles.resetButton, 
                { 
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                  borderWidth: 1,
                  opacity: pressed ? 0.7 : 1,
                },
                Shadows.sm
              ]} 
              onPress={resetTimer}
            >
              <FontAwesome name="refresh" size={16} color={theme.icon} style={{ marginRight: 8 }} />
              <Text style={[styles.resetButtonText, { color: theme.icon }]}>Reset</Text>
            </Pressable>
          </Animated.View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    padding: Spacing.lg,
  },
  headerWrapper: {
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  greetingText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2.5,
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  watchFaceToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderRadius: 20,
    marginVertical: Spacing.md,
    width: '100%',
  },
  toggleOption: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 16,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '600',
  },
  timerCircleContainer: {
    width: width * 0.7,
    height: width * 0.7,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing.lg,
  },
  outerRing: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 999,
    borderWidth: 1,
    opacity: 0.3,
  },
  innerRing: {
    width: '85%',
    height: '85%',
    borderRadius: 999,
    borderWidth: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  timerText: {
    fontSize: 64,
    fontWeight: '200',
    fontVariant: ['tabular-nums'],
    letterSpacing: -2,
  },
  timerSubText: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  digitalContainer: {
    width: '100%',
    paddingVertical: Spacing.xxl,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing.lg,
  },
  digitalText: {
    fontSize: 72,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
    letterSpacing: -2,
  },
  minimalistContainer: {
    height: width * 0.7,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing.lg,
  },
  minimalistText: {
    fontSize: 88,
    fontWeight: '100',
    fontVariant: ['tabular-nums'],
    letterSpacing: -4,
  },
  adjustWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginVertical: Spacing.md,
  },
  adjustBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 20,
  },
  adjustText: {
    fontSize: 15,
    fontWeight: '700',
    marginLeft: 8,
  },
  adjustCenterText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  activePlaceholder: {
    height: 50,
    justifyContent: 'center',
    marginVertical: Spacing.lg,
  },
  activeFocusText: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  controls: {
    width: '100%',
    gap: 16,
  },
  playButton: {
    flexDirection: 'row',
    width: '100%',
    paddingVertical: 20,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButtonText: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  resetButton: {
    flexDirection: 'row',
    width: '100%',
    paddingVertical: 18,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
