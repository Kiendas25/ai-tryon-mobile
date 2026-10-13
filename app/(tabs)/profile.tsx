'use client';

import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useAppStore } from '@/components/Providers';
import { useGarments, useTryOnHistory } from '@/hooks/useGarments';
import { useWardrobeStore } from '@/lib/store/wardrobe';
import { isSupabaseConfigured } from '@/lib/api/client';
import { Sparkle, Crown, Heart, Images, SignOut, ArrowClockwise, WarningCircle } from 'phosphor-react-native';
import { APP_COLORS, SUBSCRIPTION_TIERS } from '@/constants';

export default function ProfileScreen() {
  const { user, credits, subscriptionTier } = useAppStore();
  const { garments } = useGarments();
  const { tryonPhotos } = useTryOnHistory();
  const resetDemoData = useWardrobeStore(s => s.resetDemoData);

  const tier = SUBSCRIPTION_TIERS[subscriptionTier];

  const handleReset = () => {
    Alert.alert('Reset demo data', 'Restore the original demo wardrobe and clear history?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: resetDemoData },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.screenTitle}>Profile</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* User card */}
        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarEmoji}>💁‍♀️</Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.name || 'Fashion Girl'}</Text>
            <Text style={styles.userEmail}>{user?.email || 'demo@aitryon.app'}</Text>
          </View>
          <View style={styles.creditsPill}>
            <Sparkle size={14} weight="fill" color="#fff" />
            <Text style={styles.creditsText}>{credits}</Text>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Heart size={22} weight="fill" color={APP_COLORS.primary} />
            <Text style={styles.statValue}>{garments.length}</Text>
            <Text style={styles.statLabel}>Pieces</Text>
          </View>
          <View style={styles.statCard}>
            <Images size={22} weight="fill" color={APP_COLORS.secondary} />
            <Text style={styles.statValue}>{tryonPhotos.length}</Text>
            <Text style={styles.statLabel}>Try-ons</Text>
          </View>
          <View style={styles.statCard}>
            <Crown size={22} weight="fill" color={APP_COLORS.accent.gold} />
            <Text style={styles.statValue}>{tier.name}</Text>
            <Text style={styles.statLabel}>Plan</Text>
          </View>
        </View>

        {/* Backend status */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>AI backend</Text>
          {isSupabaseConfigured ? (
            <Text style={styles.sectionBody}>
              Connected to Supabase. Digitization jobs run through the GPU pipeline
              (supabase/functions/digitize-garment, PLAN.md section 8).
            </Text>
          ) : (
            <>
              <View style={styles.noticeRow}>
                <WarningCircle size={18} weight="fill" color={APP_COLORS.warning} />
                <Text style={styles.noticeTitle}>Demo mode — running fully on-device</Text>
              </View>
              <Text style={styles.sectionBody}>
                Everything works locally: digitize, wardrobe, camera capture and history.
                To switch on the photorealistic AI pipeline, set EXPO_PUBLIC_SUPABASE_URL and
                EXPO_PUBLIC_SUPABASE_ANON_KEY in .env and deploy the edge functions
                (supabase/functions/). Full steps in PLAN.md and README.md.
              </Text>
            </>
          )}
        </View>

        {/* Subscription info */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Plans</Text>
          {Object.entries(SUBSCRIPTION_TIERS).map(([key, t]) => (
            <View key={key} style={styles.planRow}>
              <Text style={styles.planName}>{t.name}</Text>
              <Text style={styles.planDetail}>
                {t.price === 0 ? 'Free' : `$${t.price}/mo`} · {t.maxGarments === Infinity ? 'unlimited' : t.maxGarments} pieces
              </Text>
            </View>
          ))}
        </View>

        {/* Actions */}
        <TouchableOpacity style={styles.actionRow} onPress={handleReset} activeOpacity={0.7}>
          <ArrowClockwise size={20} weight="regular" color="#6b5e68" />
          <Text style={styles.actionText}>Reset demo data</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionRow}
          onPress={() => Alert.alert('Coming soon', 'Sign-in flows ship with the Supabase backend milestone.')}
          activeOpacity={0.7}
        >
          <SignOut size={20} weight="regular" color="#6b5e68" />
          <Text style={styles.actionText}>Sign out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: APP_COLORS.background },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14 },
  screenTitle: { fontSize: 27, fontWeight: '800', color: '#1f1a1d' },
  content: { padding: 20, paddingBottom: 60 },
  userCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#fff', borderRadius: 20, padding: 18,
    shadowColor: '#ec4899', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08, shadowRadius: 14, elevation: 3,
  },
  avatar: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: '#f3e5eb',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarEmoji: { fontSize: 28 },
  userInfo: { flex: 1 },
  userName: { fontSize: 17, fontWeight: '800', color: '#1f1a1d' },
  userEmail: { fontSize: 13, color: '#6b5e68', marginTop: 2 },
  creditsPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: APP_COLORS.primary, paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 18,
  },
  creditsText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  statsRow: { flexDirection: 'row', gap: 12, marginTop: 16 },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 18, padding: 16,
    alignItems: 'center', gap: 4,
    shadowColor: '#ec4899', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07, shadowRadius: 10, elevation: 2,
  },
  statValue: { fontSize: 19, fontWeight: '800', color: '#1f1a1d', marginTop: 4 },
  statLabel: { fontSize: 12, color: '#6b5e68' },
  sectionCard: {
    backgroundColor: '#fff', borderRadius: 18, padding: 18, marginTop: 16,
    shadowColor: '#ec4899', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 2,
  },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: '#1f1a1d', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
  sectionBody: { fontSize: 13, color: '#6b5e68', lineHeight: 20 },
  noticeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  noticeTitle: { fontSize: 14, fontWeight: '700', color: '#92400e' },
  planRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: APP_COLORS.border,
  },
  planName: { fontSize: 14, fontWeight: '700', color: '#1f1a1d' },
  planDetail: { fontSize: 12, color: '#6b5e68' },
  actionRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#fff', borderRadius: 16, padding: 16, marginTop: 12,
  },
  actionText: { fontSize: 14, fontWeight: '600', color: '#1f1a1d' },
});
