import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChefHat, Heart, Users, Sparkles, Coffee } from 'lucide-react-native';
import { useRouter } from 'expo-router';

import { CuisineType, ServiceStyle, Ambiance } from '@/types/restaurant';
import React from "react";
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRestaurants } from '@/contexts/RestaurantContext';

interface CategoryCardProps {
  title: string;
  count: number;
  icon?: React.ReactNode;
  image?: string;
  onPress: () => void;
  color: string;
}

function CategoryCard({ title, count, icon, image, onPress, color }: CategoryCardProps) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  
  return (
    <TouchableOpacity style={[styles.categoryCard, { backgroundColor: colors.card }]} onPress={onPress} activeOpacity={0.7}>
      {image ? (
        <View style={styles.imageContainer}>
          <Image source={{ uri: image }} style={styles.categoryImage} />
        </View>
      ) : (
        <View style={[styles.iconContainer, { backgroundColor: color + '20' }]}>
          <Text>{icon}</Text>
        </View>
      )}
      <View style={styles.categoryInfo}>
        <Text style={[styles.categoryTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.categoryCount, { color: colors.textSecondary }]}>{count} {t.explore.restaurants}</Text>
      </View>
    </TouchableOpacity>
  );
}

const CUISINE_IMAGES: Record<string, string> = {
  'Italian': 'https://images.unsplash.com/photo-1595295333158-4742f28fbd85?w=400',
  'Japanese': 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=400',
  'Mexican': 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=400',
  'French': 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=400',
  'American': 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400',
  'Chinese': 'https://images.unsplash.com/photo-1526318896980-cf78c088247c?w=400',
  'Thai': 'https://images.unsplash.com/photo-1559314809-0d155014e29e?w=400',
  'Indian': 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400',
  'European': 'https://images.unsplash.com/photo-1535473895227-bdecb20fb157?w=400',
  'Turkish': 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=400',
  'Vegetarian/Vegan': 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400',
  'Hot-Pot': 'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=400',
};

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { restaurants } = useRestaurants();

  const cuisineTypes: CuisineType[] = [
    'Italian',
    'Japanese',
    'Mexican',
    'French',
    'American',
    'Chinese',
    'Thai',
    'Indian',
    'European',
    'Turkish',
    'Vegetarian/Vegan',
    'Hot-Pot',
  ];

  const serviceStyles: ServiceStyle[] = [
    'Fine Dining',
    'Casual Dining',
    'Fast Casual',
    'Cafe',
  ];

  const vibeCategories: Ambiance[] = [
    'Romantic',
    'Family Friendly',
    'Trendy',
    'Cozy',
    'Lively',
    'Date Night',
  ];

  const getCuisineCount = (cuisine: CuisineType) => {
    return restaurants.filter((r) => r.cuisine === cuisine).length;
  };

  const getServiceCount = (service: ServiceStyle) => {
    return restaurants.filter((r) => r.serviceStyle === service).length;
  };

  const getVibeCount = (vibe: Ambiance) => {
    return restaurants.filter((r) => r.ambiance.includes(vibe)).length;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerTextContainer}>
            <Text style={[styles.title, { color: colors.text }]}>{t.explore.title}</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t.explore.subtitle}</Text>
          </View>
          <View style={[styles.logoContainer, { backgroundColor: colors.primary }]}>
            <Text style={[styles.logoText, { color: colors.background }]}>Eatly</Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ChefHat size={24} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t.explore.cuisineTypes}</Text>
          </View>
          <View style={styles.categoryGrid}>
            {cuisineTypes.map((cuisine) => (
              <CategoryCard
                key={cuisine}
                title={t.cuisineTypes[cuisine] || cuisine}
                count={getCuisineCount(cuisine)}
                image={CUISINE_IMAGES[cuisine]}
                color={colors.primary}
                onPress={() => {
                  router.push({
                    pathname: '/explore/results',
                    params: { type: 'cuisine', value: cuisine },
                  } as any);
                }}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Coffee size={24} color="#D97706" />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t.explore.serviceType}</Text>
          </View>
          <View style={styles.categoryGrid}>
            {serviceStyles.map((service) => (
              <CategoryCard
                key={service}
                title={t.serviceTypes[service] || service}
                count={getServiceCount(service)}
                icon={<Users size={24} color="#D97706" />}
                color="#D97706"
                onPress={() => {
                  router.push({
                    pathname: '/explore/results',
                    params: { type: 'service', value: service },
                  } as any);
                }}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Sparkles size={24} color="#DC2626" />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t.explore.vibeAtmosphere}</Text>
          </View>
          <View style={styles.categoryGrid}>
            {vibeCategories.map((vibe) => (
              <CategoryCard
                key={vibe}
                title={t.ambianceTypes[vibe] || vibe}
                count={getVibeCount(vibe)}
                icon={<Heart size={24} color="#DC2626" />}
                color="#DC2626"
                onPress={() => {
                  router.push({
                    pathname: '/explore/results',
                    params: { type: 'ambiance', value: vibe },
                  } as any);
                }}
              />
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTextContainer: {
    flex: 1,
  },
  logoContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    marginLeft: 12,
  },
  logoText: {
    fontSize: 20,
    fontWeight: '700' as const,
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 32,
    fontWeight: '700' as const,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 24,
  },
  section: {
    gap: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
  },
  categoryGrid: {
    gap: 12,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  imageContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden' as const,
    marginRight: 16,
  },
  categoryImage: {
    width: '100%',
    height: '100%',
  },
  categoryInfo: {
    flex: 1,
  },
  categoryTitle: {
    fontSize: 17,
    fontWeight: '600' as const,
    marginBottom: 4,
  },
  categoryCount: {
    fontSize: 14,
  },
});
