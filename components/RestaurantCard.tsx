import { StyleSheet, Text, TouchableOpacity, View, ScrollView, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import { Star, MapPin, Bookmark, Zap } from 'lucide-react-native';
import { Restaurant } from '@/types/restaurant';
import { useRouter } from 'expo-router';
import { useUser } from '@/contexts/UserContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useState, useRef, memo, useCallback } from 'react';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_PADDING = 32;
const IMAGE_WIDTH = SCREEN_WIDTH - CARD_PADDING;

interface RestaurantCardProps {
  restaurant: Restaurant;
}

export const RestaurantCard = memo(function RestaurantCard({ restaurant }: RestaurantCardProps) {
  const router = useRouter();
  const { isRestaurantSaved, toggleSaveRestaurant } = useUser();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);

  const isSaved = isRestaurantSaved(restaurant.id);
  const priceSymbol = '$'.repeat(restaurant.priceLevel);
  
  const images = restaurant.images && restaurant.images.length > 0 
    ? restaurant.images.filter(img => img && img.trim() !== '') 
    : [];
  
  const displayImages = images.length > 0 ? images : (restaurant.image && restaurant.image.trim() !== '' ? [restaurant.image] : []);

  const handleSave = useCallback((e: any) => {
    e.stopPropagation();
    toggleSaveRestaurant(restaurant.id);
  }, [restaurant.id, toggleSaveRestaurant]);

  const handleScroll = useCallback((event: any) => {
    const scrollPosition = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollPosition / IMAGE_WIDTH);
    setCurrentImageIndex(index);
  }, []);

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card }]}
      onPress={() => router.push(`/(home)/restaurant/${restaurant.id}` as any)}
      activeOpacity={0.7}
    >
      <View style={styles.imageContainer}>
        {displayImages.length > 0 ? (
          <ScrollView
            ref={scrollViewRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            style={styles.imageScrollView}
          >
            {displayImages.map((imageUrl, index) => (
              <Image
                key={`${restaurant.id}-${index}`}
                source={{ uri: imageUrl }}
                style={styles.image}
                contentFit="cover"
                cachePolicy="memory-disk"
                recyclingKey={`${restaurant.id}-${index}`}
                transition={200}
                priority="high"
                onError={(error) => {
                  console.error('RestaurantCard: Image load error for', restaurant.name, 'index', index, ':', error);
                }}
              />
            ))}
          </ScrollView>
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.imagePlaceholderText}>No Image</Text>
          </View>
        )}
        
        {displayImages.length > 1 && (
          <View style={styles.paginationContainer}>
            {displayImages.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.paginationDot,
                  currentImageIndex === index && styles.paginationDotActive,
                ]}
              />
            ))}
          </View>
        )}
        
        {restaurant.isFeatured && (
          <View style={styles.featuredBadge}>
            <Zap size={14} color="#FFF" fill="#FFF" />
            <Text style={styles.featuredText}>Featured</Text>
          </View>
        )}
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          activeOpacity={0.8}
        >
          <Bookmark
            size={20}
            color={isSaved ? colors.primary : '#fff'}
            fill={isSaved ? colors.primary : 'transparent'}
          />
        </TouchableOpacity>
      </View>
      
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
            {restaurant.name}
          </Text>
          <View style={[styles.ratingContainer, { backgroundColor: colors.starBg }]}>
            <Star size={16} fill="#FFB800" color="#FFB800" />
            <Text style={[styles.rating, { color: colors.text }]}>{restaurant.rating}</Text>
          </View>
        </View>

        <View style={styles.details}>
          <Text style={[styles.cuisine, { color: colors.primary }]}>{t.cuisineTypes[restaurant.cuisine] || restaurant.cuisine}</Text>
          <View style={[styles.dot, { backgroundColor: colors.textTertiary }]} />
          <Text style={[styles.price, { color: colors.textSecondary }]}>{priceSymbol}</Text>
          <View style={[styles.dot, { backgroundColor: colors.textTertiary }]} />
          <Text style={[styles.serviceStyle, { color: colors.textSecondary }]}>{t.serviceTypes[restaurant.serviceStyle] || restaurant.serviceStyle}</Text>
        </View>

        <View style={styles.ambianceContainer}>
          {restaurant.ambiance.slice(0, 2).map((amb, index) => (
            <View key={index} style={[styles.ambianceTag, { backgroundColor: colors.tag }]}>
              <Text style={[styles.ambianceText, { color: colors.tagText }]}>{t.ambianceTypes[amb] || amb}</Text>
            </View>
          ))}
          {restaurant.ambiance.length > 2 && (
            <Text style={[styles.moreText, { color: colors.textTertiary }]}>+{restaurant.ambiance.length - 2}</Text>
          )}
        </View>

        <View style={styles.footer}>
          <MapPin size={14} color={colors.textSecondary} />
          <Text style={[styles.address, { color: colors.textSecondary }]} numberOfLines={1}>
            {restaurant.address}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    marginHorizontal: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
    overflow: 'hidden',
  },
  imageContainer: {
    position: 'relative' as const,
  },
  imageScrollView: {
    width: '100%',
    height: 220,
  },
  image: {
    width: IMAGE_WIDTH,
    height: 220,
    backgroundColor: '#f0f0f0',
  },
  paginationContainer: {
    position: 'absolute' as const,
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  paginationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  paginationDotActive: {
    backgroundColor: '#fff',
    width: 20,
  },
  featuredBadge: {
    position: 'absolute' as const,
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F59E0B',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  featuredText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700' as const,
  },
  saveButton: {
    position: 'absolute' as const,
    top: 12,
    right: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  content: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  name: {
    fontSize: 20,
    fontWeight: '700' as const,
    flex: 1,
    marginRight: 12,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  rating: {
    fontSize: 14,
    fontWeight: '600' as const,
  },
  details: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cuisine: {
    fontSize: 15,
    fontWeight: '600' as const,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    marginHorizontal: 8,
  },
  price: {
    fontSize: 14,
    fontWeight: '600' as const,
  },
  serviceStyle: {
    fontSize: 14,
  },
  ambianceContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  ambianceTag: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  ambianceText: {
    fontSize: 12,
    fontWeight: '500' as const,
  },
  moreText: {
    fontSize: 12,
    alignSelf: 'center',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  address: {
    fontSize: 13,
    flex: 1,
  },
  imagePlaceholder: {
    width: IMAGE_WIDTH,
    height: 220,
    backgroundColor: '#e0e0e0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderText: {
    fontSize: 14,
    color: '#999',
  },
});
