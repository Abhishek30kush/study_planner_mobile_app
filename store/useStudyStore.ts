import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface StudySession {
  id: string;
  subject: string;
  durationMinutes: number;
  date: string; // ISO string
  notes?: string;
  completed: boolean;
  color: string;
  priority: 'low' | 'medium' | 'high';
}

export interface Flashcard {
  id: string;
  question: string;
  answer: string;
}

export interface FlashcardSet {
  id: string;
  title: string;
  subject: string;
  cards: Flashcard[];
}

export interface DailyStat {
  date: string; // YYYY-MM-DD
  minutesDone: number;
  tasksCompleted: number;
}

interface StudyState {
  sessions: StudySession[];
  flashcardSets: FlashcardSet[];
  dailyStats: DailyStat[];
  addSession: (session: Omit<StudySession, 'id'>) => void;
  updateSession: (id: string, session: Partial<StudySession>) => void;
  deleteSession: (id: string) => void;
  toggleSessionCompletion: (id: string) => void;
  // Flashcards
  addFlashcardSet: (set: Omit<FlashcardSet, 'id'>) => void;
  deleteFlashcardSet: (id: string) => void;
  // Stats
  addDailyMinutes: (minutes: number) => void;
}

export const useStudyStore = create<StudyState>()(
  persist(
    (set) => ({
      sessions: [],
      flashcardSets: [],
      dailyStats: [],
      addSession: (sessionData) =>
        set((state) => ({
          sessions: [
            ...state.sessions,
            { 
              ...sessionData, 
              id: Date.now().toString(),
              color: sessionData.color || '#6366F1',
              priority: sessionData.priority || 'medium'
            },
          ],
        })),
      updateSession: (id, sessionData) =>
        set((state) => ({
          sessions: state.sessions.map((session) =>
            session.id === id ? { ...session, ...sessionData } : session
          ),
        })),
      deleteSession: (id) =>
        set((state) => ({
          sessions: state.sessions.filter((session) => session.id !== id),
        })),
      toggleSessionCompletion: (id) =>
        set((state) => {
          const session = state.sessions.find(s => s.id === id);
          const wasCompleted = session?.completed;
          const isNowCompleted = !wasCompleted;
          
          let newDailyStats = [...state.dailyStats];
          if (isNowCompleted) {
            const today = new Date().toISOString().split('T')[0];
            const statIndex = newDailyStats.findIndex(s => s.date === today);
            if (statIndex >= 0) {
              newDailyStats[statIndex].tasksCompleted += 1;
              newDailyStats[statIndex].minutesDone += session?.durationMinutes || 0;
            } else {
              newDailyStats.push({ date: today, tasksCompleted: 1, minutesDone: session?.durationMinutes || 0 });
            }
          }

          return {
            sessions: state.sessions.map((session) =>
              session.id === id ? { ...session, completed: !session.completed } : session
            ),
            dailyStats: newDailyStats
          };
        }),
      addFlashcardSet: (setData) =>
        set((state) => ({
          flashcardSets: [
            ...state.flashcardSets,
            { ...setData, id: Date.now().toString() }
          ],
        })),
      deleteFlashcardSet: (id) =>
        set((state) => ({
          flashcardSets: state.flashcardSets.filter((set) => set.id !== id),
        })),
      addDailyMinutes: (minutes) =>
        set((state) => {
          const today = new Date().toISOString().split('T')[0];
          const newDailyStats = [...state.dailyStats];
          const statIndex = newDailyStats.findIndex(s => s.date === today);
          if (statIndex >= 0) {
            newDailyStats[statIndex].minutesDone += minutes;
          } else {
            newDailyStats.push({ date: today, tasksCompleted: 0, minutesDone: minutes });
          }
          return { dailyStats: newDailyStats };
        }),
    }),
    {
      name: 'study-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
