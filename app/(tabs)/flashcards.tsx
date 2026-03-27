import React, { useState } from 'react';
import { StyleSheet, View, Text, FlatList, Pressable, SafeAreaView, Modal, TextInput, ScrollView, Dimensions, KeyboardAvoidingView, Platform } from 'react-native';
import { useStudyStore, FlashcardSet, Flashcard } from '@/store/useStudyStore';
import { Colors, Shadows, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import Animated, { FadeInDown, FadeInRight, Layout, useAnimatedStyle, withSpring, interpolate, useSharedValue } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

const CardFlip = ({ card, theme }: { card: Flashcard, theme: any }) => {
  const [flipped, setFlipped] = useState(false);
  const rotate = useSharedValue(0);

  const frontAnimatedStyle = useAnimatedStyle(() => {
    const spinValue = interpolate(rotate.value, [0, 180], [0, 180]);
    return {
      transform: [{ rotateY: `${spinValue}deg` }],
      backfaceVisibility: 'hidden',
    };
  });

  const backAnimatedStyle = useAnimatedStyle(() => {
    const spinValue = interpolate(rotate.value, [0, 180], [180, 360]);
    return {
      transform: [{ rotateY: `${spinValue}deg` }],
      backfaceVisibility: 'hidden',
    };
  });

  const handleFlip = () => {
    setFlipped(!flipped);
    rotate.value = withSpring(flipped ? 0 : 180, { damping: 15 });
  };

  return (
    <Pressable onPress={handleFlip} style={styles.cardContainer}>
      <Animated.View style={[styles.card, styles.cardFront, frontAnimatedStyle, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }]}>
        <Text style={[styles.cardText, { color: theme.text }]}>{card.question}</Text>
        <Text style={[styles.cardHint, { color: theme.icon }]}>Tap to see answer</Text>
      </Animated.View>
      <Animated.View style={[styles.card, styles.cardBack, backAnimatedStyle, { backgroundColor: theme.primary }]}>
        <Text style={[styles.cardText, { color: '#FFFFFF' }]}>{card.answer}</Text>
        <Text style={[styles.cardHint, { color: 'rgba(255,255,255,0.7)' }]}>Tap to see question</Text>
      </Animated.View>
    </Pressable>
  );
};

export default function FlashcardsScreen() {
  const { flashcardSets, addFlashcardSet, deleteFlashcardSet } = useStudyStore();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? 'light'];
  const isDark = colorScheme === 'dark';

  const [isAddingSet, setIsAddingSet] = useState(false);
  const [studyingSet, setStudyingSet] = useState<FlashcardSet | null>(null);
  const [newSetTitle, setNewSetTitle] = useState('');
  const [newSetSubject, setNewSetSubject] = useState('');
  const [cards, setCards] = useState<Omit<Flashcard, 'id'>[]>([{ question: '', answer: '' }]);

  const handleAddCard = () => {
    setCards([...cards, { question: '', answer: '' }]);
  };

  const handleSaveSet = () => {
    if (!newSetTitle || !newSetSubject) return;
    const finalCards = cards.filter(c => c.question && c.answer).map(c => ({ ...c, id: Math.random().toString() }));
    if (finalCards.length === 0) return;

    addFlashcardSet({
      title: newSetTitle,
      subject: newSetSubject,
      cards: finalCards,
    });

    setIsAddingSet(false);
    setNewSetTitle('');
    setNewSetSubject('');
    setCards([{ question: '', answer: '' }]);
  };

  const renderSetItem = ({ item, index }: { item: FlashcardSet, index: number }) => (
    <Animated.View 
      entering={FadeInRight.delay(index * 100)}
      style={[styles.setCard, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }, Shadows.sm]}
    >
      <View style={styles.setInfo}>
        <Text style={[styles.setTitle, { color: theme.text }]}>{item.title}</Text>
        <Text style={[styles.setSubject, { color: theme.icon }]}>{item.subject} • {item.cards.length} cards</Text>
      </View>
      <View style={styles.setActions}>
        <Pressable 
          style={[styles.studyBtn, { backgroundColor: theme.primary }]}
          onPress={() => setStudyingSet(item)}
        >
          <FontAwesome name="play" size={12} color="#FFFFFF" />
          <Text style={styles.studyBtnText}>STUDY</Text>
        </Pressable>
        <Pressable onPress={() => deleteFlashcardSet(item.id)} style={styles.deleteBtn}>
          <FontAwesome name="trash-o" size={18} color={theme.error} />
        </Pressable>
      </View>
    </Animated.View>
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.headerSubtitle, { color: theme.icon }]}>ACTIVE RECALL</Text>
            <Text style={[styles.headerTitle, { color: theme.text }]}>Flashcard Sets</Text>
          </View>
          <Pressable 
            style={[styles.addBtn, { backgroundColor: theme.primary }, Shadows.md]}
            onPress={() => setIsAddingSet(true)}
          >
            <FontAwesome name="plus" size={18} color="#FFFFFF" />
          </Pressable>
        </View>

        {flashcardSets.length === 0 ? (
          <View style={styles.emptyContainer}>
            <FontAwesome name="clone" size={48} color={theme.icon} style={{ opacity: 0.2, marginBottom: 16 }} />
            <Text style={[styles.emptyText, { color: theme.text }]}>No Flashcard Sets</Text>
            <Text style={[styles.emptySubtext, { color: theme.icon }]}>Create sets to boost your memory retention.</Text>
          </View>
        ) : (
          <FlatList
            data={flashcardSets}
            keyExtractor={item => item.id}
            renderItem={renderSetItem}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
          />
        )}

        {/* Create Set Modal */}
        <Modal visible={isAddingSet} animationType="slide" transparent={false}>
          <SafeAreaView style={[styles.modalContainer, { backgroundColor: theme.background }]}>
            <View style={styles.modalHeader}>
              <Pressable onPress={() => setIsAddingSet(false)}>
                <FontAwesome name="times" size={24} color={theme.text} />
              </Pressable>
              <Text style={[styles.modalTitle, { color: theme.text }]}>New Flashcard Set</Text>
              <Pressable onPress={handleSaveSet}>
                <Text style={[styles.saveBtnText, { color: theme.primary }]}>Save</Text>
              </Pressable>
            </View>

            <KeyboardAvoidingView 
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={{ flex: 1 }}
            >
              <ScrollView contentContainerStyle={styles.modalContent}>
                <Text style={[styles.inputLabel, { color: theme.text }]}>Set Title</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                  placeholder="e.g. Periodic Table"
                  placeholderTextColor={theme.icon}
                  value={newSetTitle}
                  onChangeText={setNewSetTitle}
                />

                <Text style={[styles.inputLabel, { color: theme.text }]}>Subject</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                  placeholder="e.g. Chemistry"
                  placeholderTextColor={theme.icon}
                  value={newSetSubject}
                  onChangeText={setNewSetSubject}
                />

                <View style={styles.cardsHeader}>
                  <Text style={[styles.inputLabel, { color: theme.text }]}>Cards</Text>
                  <Pressable onPress={handleAddCard} style={styles.addCardBtn}>
                    <FontAwesome name="plus" size={14} color={theme.primary} />
                    <Text style={[styles.addCardText, { color: theme.primary }]}>Add Card</Text>
                  </Pressable>
                </View>

                {cards.map((card, index) => (
                  <View key={index} style={[styles.cardInputRow, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }]}>
                    <TextInput
                      style={[styles.cardInput, { color: theme.text }]}
                      placeholder="Question"
                      placeholderTextColor={theme.icon}
                      value={card.question}
                      onChangeText={(text) => {
                        const newCards = [...cards];
                        newCards[index].question = text;
                        setCards(newCards);
                      }}
                    />
                    <View style={[styles.divider, { backgroundColor: theme.border }]} />
                    <TextInput
                      style={[styles.cardInput, { color: theme.text }]}
                      placeholder="Answer"
                      placeholderTextColor={theme.icon}
                      value={card.answer}
                      onChangeText={(text) => {
                        const newCards = [...cards];
                        newCards[index].answer = text;
                        setCards(newCards);
                      }}
                    />
                  </View>
                ))}
              </ScrollView>
            </KeyboardAvoidingView>
          </SafeAreaView>
        </Modal>

        {/* Study Modal */}
        <Modal visible={!!studyingSet} animationType="fade" transparent={false}>
          <SafeAreaView style={[styles.modalContainer, { backgroundColor: theme.background }]}>
            <View style={styles.modalHeader}>
              <Pressable onPress={() => setStudyingSet(null)}>
                <FontAwesome name="chevron-left" size={20} color={theme.text} />
              </Pressable>
              <Text style={[styles.modalTitle, { color: theme.text }]}>{studyingSet?.title}</Text>
              <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.studyContent}>
              {studyingSet?.cards.map((card, index) => (
                <CardFlip key={card.id} card={card} theme={theme} />
              ))}
              <Pressable 
                style={[styles.finishBtn, { backgroundColor: theme.primary }, Shadows.md]}
                onPress={() => setStudyingSet(null)}
              >
                <Text style={styles.finishBtnText}>Finish Session</Text>
              </Pressable>
            </ScrollView>
          </SafeAreaView>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1, padding: Spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  headerSubtitle: { fontSize: 12, fontWeight: '700', letterSpacing: 1.5, marginBottom: 4 },
  headerTitle: { fontSize: 24, fontWeight: '800' },
  addBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  listContainer: { paddingBottom: 100 },
  setCard: { flexDirection: 'row', padding: 16, borderRadius: 20, marginBottom: 16, alignItems: 'center', justifyContent: 'space-between' },
  setInfo: { flex: 1 },
  setTitle: { fontSize: 17, fontWeight: '700', marginBottom: 4 },
  setSubject: { fontSize: 13, fontWeight: '600' },
  setActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  studyBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, gap: 6 },
  studyBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  deleteBtn: { padding: 4 },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 100 },
  emptyText: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  emptySubtext: { fontSize: 14, textAlign: 'center', opacity: 0.6 },
  modalContainer: { flex: 1 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)' },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  saveBtnText: { fontSize: 16, fontWeight: '700' },
  modalContent: { padding: 20 },
  inputLabel: { fontSize: 14, fontWeight: '700', marginBottom: 8, marginTop: 16 },
  input: { padding: 14, borderRadius: 12, fontSize: 16, borderWidth: 1 },
  cardsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, marginBottom: 8 },
  addCardBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addCardText: { fontSize: 12, fontWeight: '700' },
  cardInputRow: { padding: 12, borderRadius: 16, marginBottom: 12 },
  cardInput: { fontSize: 15, paddingVertical: 8 },
  divider: { height: 1, marginVertical: 8 },
  studyContent: { padding: 20, alignItems: 'center' },
  cardContainer: { width: width - 40, height: 220, marginBottom: 20 },
  card: { width: '100%', height: '100%', borderRadius: 24, padding: 24, alignItems: 'center', justifyContent: 'center', position: 'absolute' },
  cardFront: { zIndex: 1 },
  cardBack: { zIndex: 0 },
  cardText: { fontSize: 22, fontWeight: '700', textAlign: 'center' },
  cardHint: { fontSize: 12, marginTop: 16, fontWeight: '600' },
  finishBtn: { width: '100%', padding: 18, borderRadius: 20, alignItems: 'center', marginTop: 20 },
  finishBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
});
