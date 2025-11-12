import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Linking,
  Platform,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Star, MapPin, Phone, Clock, DollarSign, Bookmark, Edit3, Trees } from 'lucide-react-native';
import { useUser } from '@/contexts/UserContext';
import { RestaurantMapView } from '@/components/MapComponents';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRestaurants } from '@/contexts/RestaurantContext';
import { useState } from 'react';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function RestaurantDetailScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isRestaurantSaved, toggleSaveRestaurant, getReviewsForRestaurant } = useUser();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { restaurants } = useRestaurants();
  const restaurant = restaurants.find((r) => r.id === id);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  
  const isSaved = isRestaurantSaved(id!);
  const userReviews = getReviewsForRestaurant(id!);

  if (!restaurant) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Restaurant not found</Text>
      </View>
    );
  }

  const priceSymbol = '$'.repeat(restaurant.priceLevel);

  const handleCallPress = () => {
    const phoneNumber = restaurant.phone.replace(/[^0-9]/g, '');
    const phoneUrl = Platform.OS === 'ios' ? `telprompt:${phoneNumber}` : `tel:${phoneNumber}`;
    Linking.openURL(phoneUrl).catch(() => {
      console.log('Could not open phone dialer');
    });
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: restaurant.name,
          headerTransparent: true,
          headerTintColor: '#fff',
          headerRight: () => (
            <TouchableOpacity
              onPress={() => toggleSaveRestaurant(restaurant.id)}
              style={{ marginRight: 16 }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Bookmark
                size={24}
                color="#fff"
                fill={isSaved ? '#fff' : 'transparent'}
              />
            </TouchableOpacity>
          ),
        }}
      />
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]} showsVerticalScrollIndicator={false}>
        <View style={styles.heroContainer}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={(event) => {
              const scrollPosition = event.nativeEvent.contentOffset.x;
              const index = Math.round(scrollPosition / SCREEN_WIDTH);
              setCurrentImageIndex(index);
            }}
            scrollEventThrottle={16}
            style={styles.heroScrollView}
          >
            {(() => {
              const images = restaurant.images && restaurant.images.length > 0 
                ? restaurant.images.filter(img => img && img.trim() !== '') 
                : [];
              const displayImages = images.length > 0 
                ? images 
                : (restaurant.image && restaurant.image.trim() !== '' ? [restaurant.image] : []);
              
              return displayImages.map((imageUrl, index) => (
                <Image
                  key={`${restaurant.id}-${index}`}
                  source={{ 
                    uri: imageUrl,
                    cache: 'force-cache',
                  }}
                  style={styles.heroImage}
                  resizeMode="cover"
                  onError={(error) => {
                    console.error('RestaurantDetail: Image load error for', restaurant.name, 'index', index, ':', error.nativeEvent?.error);
                  }}
                />
              ));
            })()}
          </ScrollView>
          
          {(() => {
            const images = restaurant.images && restaurant.images.length > 0 
              ? restaurant.images.filter(img => img && img.trim() !== '') 
              : [];
            return images.length > 1 ? (
              <View style={styles.heroPaginationContainer}>
                {images.map((_, index) => (
                  <View
                    key={index}
                    style={[
                      styles.heroPaginationDot,
                      currentImageIndex === index && styles.heroPaginationDotActive,
                    ]}
                  />
                ))}
              </View>
            ) : null;
          })()}
          
          <View style={styles.heroGradient} />
        </View>

        <View style={styles.content}>
          <View style={styles.mainInfo}>
            <Text style={[styles.name, { color: colors.text }]}>{restaurant.name}</Text>
            
            <View style={styles.metaRow}>
              <View style={[styles.ratingBadge, { backgroundColor: colors.starBg }]}>
                <Star size={16} fill="#FFB800" color="#FFB800" />
                <Text style={[styles.ratingText, { color: colors.text }]}>{restaurant.rating}</Text>
                <Text style={[styles.reviewCount, { color: colors.textSecondary }]}>
                  ({restaurant.reviewCount} reviews)
                </Text>
              </View>
              <View style={[styles.dot, { backgroundColor: colors.textTertiary }]} />
              <Text style={[styles.priceText, { color: colors.textSecondary }]}>{priceSymbol}</Text>
            </View>

            <View style={styles.cuisineRow}>
              <Text style={[styles.cuisine, { color: colors.primary }]}>{t.cuisineTypes[restaurant.cuisine] || restaurant.cuisine}</Text>
              <View style={[styles.dot, { backgroundColor: colors.textTertiary }]} />
              <Text style={[styles.serviceStyle, { color: colors.textSecondary }]}>{t.serviceTypes[restaurant.serviceStyle] || restaurant.serviceStyle}</Text>
            </View>

            <Text style={[styles.description, { color: colors.textSecondary }]}>{restaurant.description}</Text>
          </View>

          <View style={styles.ambianceSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t.restaurant.vibes}</Text>
            <View style={styles.ambianceTags}>
              {restaurant.ambiance.map((amb, index) => (
                <View key={index} style={[styles.ambianceTag, { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}>
                  <Text style={[styles.ambianceText, { color: colors.primary }]}>{t.ambianceTypes[amb] || amb}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={[styles.infoSection, { backgroundColor: colors.card, shadowColor: colors.shadow }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Information</Text>
            
            <View style={styles.infoRow}>
              <MapPin size={20} color={colors.primary} />
              <View style={styles.infoContent}>
                <Text style={[styles.infoLabel, { color: colors.textTertiary }]}>Address</Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>{restaurant.address}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Phone size={20} color={colors.primary} />
              <View style={styles.infoContent}>
                <Text style={[styles.infoLabel, { color: colors.textTertiary }]}>Phone</Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>{restaurant.phone}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Clock size={20} color={colors.primary} />
              <View style={styles.infoContent}>
                <Text style={[styles.infoLabel, { color: colors.textTertiary }]}>Hours</Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>{restaurant.hours}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <DollarSign size={20} color={colors.primary} />
              <View style={styles.infoContent}>
                <Text style={[styles.infoLabel, { color: colors.textTertiary }]}>Price Range</Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>{priceSymbol}</Text>
              </View>
            </View>

            {restaurant.hasOutdoorTerrace !== undefined && (
              <View style={styles.infoRow}>
                <Trees size={20} color={colors.primary} />
                <View style={styles.infoContent}>
                  <Text style={[styles.infoLabel, { color: colors.textTertiary }]}>Outdoor Terrace</Text>
                  <Text style={[styles.infoValue, { color: colors.text }]}>
                    {restaurant.hasOutdoorTerrace ? 'Yes' : 'No'}
                  </Text>
                </View>
              </View>
            )}
          </View>

          <View style={styles.mapSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Location</Text>
            <RestaurantMapView
              latitude={restaurant.location.latitude}
              longitude={restaurant.location.longitude}
              name={restaurant.name}
              address={restaurant.address}
            />
          </View>

          <View style={styles.reviewsSection}>
            <View style={styles.reviewsHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Reviews ({restaurant.reviewCount + userReviews.length})
              </Text>
              <View style={styles.reviewActions}>
                {(restaurant.reviews.length + userReviews.length) > 3 && (
                  <TouchableOpacity
                    style={[styles.viewAllButton, { borderColor: colors.primary, backgroundColor: colors.card }]}
                    onPress={() =>
                      router.push({
                        pathname: '/(tabs)/(home)/restaurant/reviews',
                        params: {
                          restaurantId: restaurant.id,
                          restaurantName: restaurant.name,
                        },
                      } as any)
                    }
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.viewAllText, { color: colors.primary }]}>View All</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[styles.writeReviewButton, { borderColor: colors.primary, backgroundColor: colors.card }]}
                  onPress={() =>
                    router.push({
                      pathname: '/profile/write-review',
                      params: {
                        restaurantId: restaurant.id,
                        restaurantName: restaurant.name,
                      },
                    } as any)
                  }
                  activeOpacity={0.7}
                >
                  <Edit3 size={16} color={colors.primary} />
                  <Text style={[styles.writeReviewText, { color: colors.primary }]}>Write</Text>
                </TouchableOpacity>
              </View>
            </View>
            
            {userReviews.slice(0, 2).map((review) => (
              <View key={review.id} style={[styles.reviewCard, styles.userReviewCard, { backgroundColor: colors.card, borderColor: colors.primary, shadowColor: colors.shadow }]}>
                <View style={[styles.userReviewBadge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.userReviewBadgeText}>Your Review</Text>
                </View>
                <View style={styles.reviewHeader}>
                  <View style={styles.reviewAuthor}>
                    <View style={[styles.avatarPlaceholder, styles.userAvatar, { backgroundColor: colors.primary }]}>
                      <Text style={styles.avatarText}>You</Text>
                    </View>
                    <View>
                      <Text style={[styles.authorName, { color: colors.text }]}>You</Text>
                      <Text style={[styles.reviewDate, { color: colors.textTertiary }]}>
                        {new Date(review.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.reviewRating, { backgroundColor: colors.starBg }]}>
                    <Star size={14} fill="#FFB800" color="#FFB800" />
                    <Text style={[styles.reviewRatingText, { color: colors.text }]}>{review.rating}</Text>
                  </View>
                </View>
                <Text style={[styles.reviewComment, { color: colors.textSecondary }]}>{review.comment}</Text>
              </View>
            ))}
            
            {restaurant.reviews.slice(0, Math.max(1, 3 - userReviews.length)).map((review) => (
              <View key={review.id} style={[styles.reviewCard, { backgroundColor: colors.card, shadowColor: colors.shadow }]}>
                <View style={styles.reviewHeader}>
                  <View style={styles.reviewAuthor}>
                    <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primary }]}>
                      <Text style={styles.avatarText}>
                        {review.author.charAt(0)}
                      </Text>
                    </View>
                    <View>
                      <Text style={[styles.authorName, { color: colors.text }]}>{review.author}</Text>
                      <Text style={[styles.reviewDate, { color: colors.textTertiary }]}>
                        {new Date(review.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.reviewRating, { backgroundColor: colors.starBg }]}>
                    <Star size={14} fill="#FFB800" color="#FFB800" />
                    <Text style={[styles.reviewRatingText, { color: colors.text }]}>{review.rating}</Text>
                  </View>
                </View>
                <Text style={[styles.reviewComment, { color: colors.textSecondary }]}>{review.comment}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 20, backgroundColor: colors.card, borderTopColor: colors.border, shadowColor: colors.shadow }]}>
        <TouchableOpacity
          style={[styles.saveButtonFooter, { backgroundColor: colors.primary, borderColor: colors.primary }]}
          onPress={() => toggleSaveRestaurant(restaurant.id)}
          activeOpacity={0.8}
        >
          <Bookmark
            size={20}
            color="#fff"
            fill={isSaved ? '#fff' : 'transparent'}
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.reserveButton, { backgroundColor: colors.primary }]}
          activeOpacity={0.8}
          onPress={handleCallPress}
        >
          <Phone size={20} color="#fff" />
          <Text style={styles.reserveButtonText}>Call Now</Text>
        </TouchableOpacity>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 18,
    color: '#666',
  },
  heroContainer: {
    height: 300,
    position: 'relative' as const,
  },
  heroScrollView: {
    width: '100%',
    height: 300,
  },
  heroImage: {
    width: SCREEN_WIDTH,
    height: 300,
  },
  heroPaginationContainer: {
    position: 'absolute' as const,
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  heroPaginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
  },
  heroPaginationDotActive: {
    backgroundColor: '#fff',
    width: 24,
  },
  heroGradient: {
    position: 'absolute' as const,
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  content: {
    padding: 20,
    gap: 24,
  },
  mainInfo: {
    gap: 12,
  },
  name: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: '#1a1a1a',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF9E6',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  ratingText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#1a1a1a',
  },
  reviewCount: {
    fontSize: 14,
    color: '#666',
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#999',
  },
  priceText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#666',
  },
  cuisineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cuisine: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#2D6A4F',
  },
  serviceStyle: {
    fontSize: 15,
    color: '#666',
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: '#555',
  },
  ambianceSection: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: '#1a1a1a',
  },
  ambianceTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  ambianceTag: {
    backgroundColor: '#E8F5F0',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#2D6A4F',
  },
  ambianceText: {
    fontSize: 14,
    color: '#2D6A4F',
    fontWeight: '600' as const,
  },
  infoSection: {
    gap: 16,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  infoRow: {
    flexDirection: 'row',
    gap: 16,
  },
  infoContent: {
    flex: 1,
    gap: 4,
  },
  infoLabel: {
    fontSize: 13,
    color: '#999',
    fontWeight: '500' as const,
  },
  infoValue: {
    fontSize: 15,
    color: '#1a1a1a',
  },
  mapSection: {
    gap: 12,
  },
  reviewsSection: {
    gap: 16,
    paddingBottom: 100,
  },
  reviewsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewActions: {
    flexDirection: 'row',
    gap: 8,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2D6A4F',
    backgroundColor: '#fff',
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#2D6A4F',
  },
  writeReviewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2D6A4F',
    backgroundColor: '#fff',
  },
  writeReviewText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#2D6A4F',
  },
  userReviewCard: {
    borderWidth: 2,
    borderColor: '#2D6A4F',
  },
  userReviewBadge: {
    position: 'absolute' as const,
    top: -10,
    right: 12,
    backgroundColor: '#2D6A4F',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  userReviewBadgeText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: '#fff',
  },
  userAvatar: {
    backgroundColor: '#2D6A4F',
  },
  reviewCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  reviewAuthor: {
    flexDirection: 'row',
    gap: 12,
    flex: 1,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2D6A4F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#fff',
  },
  authorName: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#1a1a1a',
  },
  reviewDate: {
    fontSize: 13,
    color: '#999',
    marginTop: 2,
  },
  reviewRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF9E6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  reviewRatingText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: '#1a1a1a',
  },
  reviewComment: {
    fontSize: 14,
    lineHeight: 20,
    color: '#555',
  },
  footer: {
    position: 'absolute' as const,
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 5,
    flexDirection: 'row',
    gap: 12,
  },
  saveButtonFooter: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: '#2D6A4F',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#2D6A4F',
  },
  reserveButton: {
    flex: 1,
    backgroundColor: '#2D6A4F',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  reserveButtonText: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: '#fff',
  },
});
