import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
  Pressable,
  Modal,
  Animated,
  FlatList,
  ScrollView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, SlidersHorizontal, MapPin, Navigation, Utensils, X } from 'lucide-react-native';
import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import * as Location from 'expo-location';
import { useRouter, useFocusEffect } from 'expo-router';
import { Image as ExpoImage } from 'expo-image';
import { RestaurantCard } from '@/components/RestaurantCard';
import { CuisineType, ServiceStyle, Ambiance } from '@/types/restaurant';
import { useRestaurants } from '@/contexts/RestaurantContext';
import { calculateDistance } from '@/utils/distance';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAds } from '@/contexts/AdContext';

type FilterCategory = 'all' | 'cuisine' | 'service' | 'ambiance';
type SortOption = 'rating' | 'distance' | 'reviews';

interface UserLocation {
  latitude: number;
  longitude: number;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { restaurants } = useRestaurants();
  const { getActivePopupAd, incrementImpressions, incrementClicks, markPopupAsShownInSession, isLoading: adsLoading } = useAds();
  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedCuisines, setSelectedCuisines] = useState<CuisineType[]>([]);
  const [selectedServices, setSelectedServices] = useState<ServiceStyle[]>([]);
  const [selectedAmbiances, setSelectedAmbiances] = useState<Ambiance[]>([]);
  const [activeFilterTab, setActiveFilterTab] = useState<FilterCategory>('all');
  const [sortBy, setSortBy] = useState<SortOption>('rating');
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressCount = useRef(0);

  useEffect(() => {
    return () => {
      if (longPressTimer.current) {
        clearTimeout(longPressTimer.current);
        longPressTimer.current = null;
      }
    };
  }, []);
  const [showAdModal, setShowAdModal] = useState(false);
  const [currentAd, setCurrentAd] = useState<ReturnType<typeof getActivePopupAd>>(null);
  const [showSort, setShowSort] = useState(true);
  const [showLocationSearch, setShowLocationSearch] = useState(true);
  const scrollYRef = useRef(0);
  const flatListRef = useRef<FlatList>(null);
  const sortAnimatedHeight = useRef(new Animated.Value(1)).current;
  const sortAnimatedOpacity = useRef(new Animated.Value(1)).current;
  const locationAnimatedHeight = useRef(new Animated.Value(1)).current;
  const locationAnimatedOpacity = useRef(new Animated.Value(1)).current;

  const cuisineTypes: CuisineType[] = [
    'Italian',
    'Japanese',
    'Mexican',
    'French',
    'American',
    'Chinese',
    'Thai',
    'Indian',
    'Mediterranean',
    'Korean',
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

  const ambianceTypes: Ambiance[] = [
    'Romantic',
    'Business Lunch',
    'Family Friendly',
    'Date Night',
    'Trendy',
    'Cozy',
    'Lively',
    'Quiet',
    'Outdoor Seating',
    'Late Night',
    'VIP Room',
  ];

  useFocusEffect(
    useCallback(() => {
      console.log('====== HomeScreen: Screen focused ======');
      console.log('HomeScreen: Ads loading:', adsLoading);
      console.log('HomeScreen: Platform.OS:', Platform.OS);
      
      if (adsLoading) {
        console.log('HomeScreen: Still loading ads, will retry after 2 seconds');
        const retryTimer = setTimeout(() => {
          console.log('HomeScreen: Retry checking for ads');
          const ad = getActivePopupAd();
          if (ad) {
            console.log('HomeScreen: Found ad on retry:', ad.id);
            setCurrentAd(ad);
            setTimeout(() => {
              console.log('HomeScreen: Setting showAdModal to true (retry)');
              setShowAdModal(true);
            }, 100);
            incrementImpressions(ad.id);
            markPopupAsShownInSession(ad.id);
          }
        }, 2000);
        
        return () => {
          clearTimeout(retryTimer);
        };
      }
      
      const checkTimer = setTimeout(() => {
        console.log('HomeScreen: Checking for active ad');
        const ad = getActivePopupAd();
        console.log('HomeScreen: Active popup ad result:', ad ? `${ad.id} (${ad.restaurantName})` : 'null');
        if (ad) {
          console.log('HomeScreen: Ad details:', {
            id: ad.id,
            restaurantName: ad.restaurantName,
            startDate: ad.startDate,
            endDate: ad.endDate,
            status: ad.status,
            type: ad.type,
            hasImage: !!ad.imageUrl,
            imageLength: ad.imageUrl?.length || 0
          });
          setCurrentAd(ad);
          setTimeout(() => {
            console.log('HomeScreen: Setting showAdModal to true');
            setShowAdModal(true);
          }, 100);
          incrementImpressions(ad.id);
          markPopupAsShownInSession(ad.id);
          console.log('HomeScreen: ✅ Ad modal should now be visible');
        } else {
          console.log('HomeScreen: ❌ No active popup ad to show');
        }
      }, 500);

      return () => {
        clearTimeout(checkTimer);
      };
    }, [adsLoading, getActivePopupAd, incrementImpressions, markPopupAsShownInSession])
  );

  const handleAdClick = () => {
    if (currentAd) {
      incrementClicks(currentAd.id);
      setShowAdModal(false);
      router.push(`/(home)/restaurant/${currentAd.restaurantId}` as any);
    }
  };

  const handleCloseAd = () => {
    console.log('HomeScreen: Closing ad');
    setShowAdModal(false);
  };

  const requestLocationPermission = async () => {
    setLoadingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          t.home.permissionDenied,
          t.home.permissionMessage
        );
        setLoadingLocation(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setUserLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
      
      setSortBy('distance');
      console.log('User location set:', location.coords);
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert(t.home.error, t.home.locationError);
    } finally {
      setLoadingLocation(false);
    }
  };

  const filteredAndSortedRestaurants = useMemo(() => {
    let filtered = restaurants.filter((restaurant) => {
      const matchesSearch =
        searchQuery === '' ||
        restaurant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        restaurant.cuisine.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesLocation =
        locationQuery === '' ||
        restaurant.location.city.toLowerCase().includes(locationQuery.toLowerCase()) ||
        restaurant.location.neighborhood?.toLowerCase().includes(locationQuery.toLowerCase()) ||
        restaurant.address.toLowerCase().includes(locationQuery.toLowerCase());

      const matchesCuisine =
        selectedCuisines.length === 0 ||
        selectedCuisines.includes(restaurant.cuisine);

      const matchesService =
        selectedServices.length === 0 ||
        selectedServices.includes(restaurant.serviceStyle);

      const matchesAmbiance =
        selectedAmbiances.length === 0 ||
        selectedAmbiances.some((amb) => restaurant.ambiance.includes(amb));

      return (
        matchesSearch &&
        matchesLocation &&
        matchesCuisine &&
        matchesService &&
        matchesAmbiance
      );
    });

    const restaurantsWithDistance = filtered.map((restaurant) => {
      let distance = 0;
      if (userLocation) {
        distance = calculateDistance(
          userLocation.latitude,
          userLocation.longitude,
          restaurant.location.latitude,
          restaurant.location.longitude
        );
      }
      return { ...restaurant, distance };
    });

    restaurantsWithDistance.sort((a, b) => {
      if (a.isFeatured && !b.isFeatured) return -1;
      if (!a.isFeatured && b.isFeatured) return 1;
      
      switch (sortBy) {
        case 'distance':
          return a.distance - b.distance;
        case 'reviews':
          return b.reviewCount - a.reviewCount;
        case 'rating':
        default:
          return b.rating - a.rating;
      }
    });

    return restaurantsWithDistance;
  }, [
    restaurants,
    searchQuery,
    locationQuery,
    selectedCuisines,
    selectedServices,
    selectedAmbiances,
    sortBy,
    userLocation,
  ]);

  const toggleCuisine = (cuisine: CuisineType) => {
    setSelectedCuisines((prev) =>
      prev.includes(cuisine)
        ? prev.filter((c) => c !== cuisine)
        : [...prev, cuisine]
    );
  };

  const toggleService = (service: ServiceStyle) => {
    setSelectedServices((prev) =>
      prev.includes(service)
        ? prev.filter((s) => s !== service)
        : [...prev, service]
    );
  };

  const toggleAmbiance = (ambiance: Ambiance) => {
    setSelectedAmbiances((prev) =>
      prev.includes(ambiance)
        ? prev.filter((a) => a !== ambiance)
        : [...prev, ambiance]
    );
  };

  const clearFilters = () => {
    setSelectedCuisines([]);
    setSelectedServices([]);
    setSelectedAmbiances([]);
  };

  const activeFilterCount =
    selectedCuisines.length + selectedServices.length + selectedAmbiances.length;

  const handleLogoPress = () => {
    pressCount.current += 1;
    
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
    }

    if (pressCount.current >= 5) {
      pressCount.current = 0;
      router.push('/admin/login' as any);
      return;
    }

    longPressTimer.current = setTimeout(() => {
      pressCount.current = 0;
    }, 2000);
  };

  useEffect(() => {
    Animated.parallel([
      Animated.timing(sortAnimatedHeight, {
        toValue: showSort ? 1 : 0,
        duration: 300,
        useNativeDriver: false,
      }),
      Animated.timing(sortAnimatedOpacity, {
        toValue: showSort ? 1 : 0,
        duration: 300,
        useNativeDriver: false,
      }),
    ]).start();
  }, [showSort]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(locationAnimatedHeight, {
        toValue: showLocationSearch ? 1 : 0,
        duration: 300,
        useNativeDriver: false,
      }),
      Animated.timing(locationAnimatedOpacity, {
        toValue: showLocationSearch ? 1 : 0,
        duration: 300,
        useNativeDriver: false,
      }),
    ]).start();
  }, [showLocationSearch]);

  const handleScroll = (event: any) => {
    const currentScrollY = event.nativeEvent.contentOffset.y;
    const scrollingUp = currentScrollY < scrollYRef.current;
    
    if (scrollingUp && currentScrollY < 100) {
      if (!showSort) {
        setShowSort(true);
      }
      if (!showLocationSearch) {
        setShowLocationSearch(true);
      }
    } else if (!scrollingUp && currentScrollY > 50) {
      if (showSort) {
        setShowSort(false);
        setShowFilters(false);
      }
      if (showLocationSearch) {
        setShowLocationSearch(false);
      }
    }
    
    scrollYRef.current = currentScrollY;
  };

  return (
    <>
      <Modal
        visible={showAdModal && !!currentAd}
        transparent={true}
        animationType="fade"
        onRequestClose={handleCloseAd}
        statusBarTranslucent={true}
        hardwareAccelerated={true}
      >
        {currentAd && (
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <TouchableOpacity style={styles.closeButton} onPress={handleCloseAd}>
                <X size={24} color="#fff" />
              </TouchableOpacity>
              <Pressable style={styles.adContainer} onPress={handleAdClick}>
                {currentAd.imageUrl && currentAd.imageUrl.length > 0 ? (
                  <ExpoImage
                    source={{ uri: currentAd.imageUrl }}
                    style={styles.adImage}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                    recyclingKey={currentAd.id}
                    onError={(error) => {
                      console.error('HomeScreen: Image load error:', error);
                    }}
                    onLoad={() => {
                      console.log('HomeScreen: Image loaded successfully for ad:', currentAd.id);
                    }}
                  />
                ) : (
                  <View style={styles.adImagePlaceholder}>
                    <Text style={styles.adImagePlaceholderText}>No Image Available</Text>
                    <Text style={styles.adImagePlaceholderSubtext}>Image URL: {currentAd.imageUrl ? 'Empty' : 'Missing'}</Text>
                  </View>
                )}
                <View style={styles.adTextContainer}>
                  <Text style={styles.adTitle}>{currentAd.restaurantName}</Text>
                  <Text style={styles.adSubtitle}>Tap to view restaurant</Text>
                </View>
              </Pressable>
            </View>
          </View>
        )}
      </Modal>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: colors.text }]}>{t.home.title}</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t.home.subtitle}</Text>
          </View>
          <Pressable onPress={handleLogoPress} style={styles.logoButton}>
            <ExpoImage
              source={{ uri: 'https://pub-e001eb4506b145aa938b5d3badbff6a5.r2.dev/attachments/njr2xtzhc1tnv5ugwukj4' }}
              style={styles.logoImage}
              contentFit="contain"
            />
          </Pressable>
        </View>
      </View>

      <View style={[styles.searchContainer, { backgroundColor: colors.card }]}>
        <View style={[styles.searchInputContainer, { backgroundColor: colors.input }]}>
          <Search size={20} color={colors.textTertiary} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder={t.home.searchPlaceholder}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={colors.textTertiary}
          />
        </View>
        <TouchableOpacity
          style={[
            styles.filterButton,
            { backgroundColor: colors.input },
            activeFilterCount > 0 && { backgroundColor: colors.primary },
          ]}
          onPress={() => setShowFilters(!showFilters)}
        >
          <SlidersHorizontal
            size={20}
            color={activeFilterCount > 0 ? '#fff' : colors.text}
          />
          {activeFilterCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <Animated.View
        style={[
          styles.locationSearchContainer,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
          {
            maxHeight: locationAnimatedHeight.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 100],
            }),
            opacity: locationAnimatedOpacity,
          },
        ]}
        pointerEvents={showLocationSearch ? 'auto' : 'none'}
      >
        <View style={[styles.locationInputContainer, { backgroundColor: colors.input }]}>
          <MapPin size={18} color={colors.textTertiary} />
          <TextInput
            style={[styles.locationInput, { color: colors.text }]}
            placeholder={t.home.locationPlaceholder}
            value={locationQuery}
            onChangeText={setLocationQuery}
            placeholderTextColor={colors.textTertiary}
          />
        </View>
        <TouchableOpacity
          style={[
            styles.nearbyButton,
            { backgroundColor: colors.accentLight, borderColor: colors.primary },
            userLocation && sortBy === 'distance' && { backgroundColor: colors.primary },
          ]}
          onPress={requestLocationPermission}
          disabled={loadingLocation}
        >
          <Navigation
            size={18}
            color={
              userLocation && sortBy === 'distance' ? '#fff' : colors.primary
            }
          />
          <Text
            style={[
              styles.nearbyButtonText,
              { color: colors.primary },
              userLocation && sortBy === 'distance' && styles.nearbyButtonTextActive,
            ]}
          >
            {loadingLocation ? t.common.loading : t.home.nearby}
          </Text>
        </TouchableOpacity>
      </Animated.View>

      <Animated.View
        style={[
          styles.sortContainer,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
          {
            maxHeight: sortAnimatedHeight.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 100],
            }),
            opacity: sortAnimatedOpacity,
          },
        ]}
        pointerEvents={showSort ? 'auto' : 'none'}
      >
        <Text style={[styles.sortLabel, { color: colors.text }]}>{t.home.sortBy}</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sortOptions}
        >
          <TouchableOpacity
            style={[
              styles.sortChip,
              { backgroundColor: colors.tag },
              sortBy === 'rating' && { backgroundColor: colors.primary },
            ]}
            onPress={() => setSortBy('rating')}
          >
            <Text
              style={[
                styles.sortChipText,
                { color: colors.textSecondary },
                sortBy === 'rating' && styles.sortChipTextActive,
              ]}
            >
              {t.home.rating}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.sortChip,
              { backgroundColor: colors.tag },
              sortBy === 'distance' && { backgroundColor: colors.primary },
              !userLocation && styles.sortChipDisabled,
            ]}
            onPress={() => userLocation && setSortBy('distance')}
            disabled={!userLocation}
          >
            <Text
              style={[
                styles.sortChipText,
                { color: colors.textSecondary },
                sortBy === 'distance' && styles.sortChipTextActive,
                !userLocation && { color: colors.textTertiary },
              ]}
            >
              {t.home.distance}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.sortChip,
              { backgroundColor: colors.tag },
              sortBy === 'reviews' && { backgroundColor: colors.primary },
            ]}
            onPress={() => setSortBy('reviews')}
          >
            <Text
              style={[
                styles.sortChipText,
                { color: colors.textSecondary },
                sortBy === 'reviews' && styles.sortChipTextActive,
              ]}
            >
              {t.home.mostReviewed}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </Animated.View>

      {showFilters && (
        <View style={[styles.filtersPanel, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterTabs}
            contentContainerStyle={styles.filterTabsContent}
          >
            <TouchableOpacity
              style={[
                styles.filterTab,
                { backgroundColor: colors.tag },
                activeFilterTab === 'all' && { backgroundColor: colors.primary },
              ]}
              onPress={() => setActiveFilterTab('all')}
            >
              <Text
                style={[
                  styles.filterTabText,
                  { color: colors.textSecondary },
                  activeFilterTab === 'all' && styles.filterTabTextActive,
                ]}
              >
                {t.home.all}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.filterTab,
                { backgroundColor: colors.tag },
                activeFilterTab === 'cuisine' && { backgroundColor: colors.primary },
              ]}
              onPress={() => setActiveFilterTab('cuisine')}
            >
              <Text
                style={[
                  styles.filterTabText,
                  { color: colors.textSecondary },
                  activeFilterTab === 'cuisine' && styles.filterTabTextActive,
                ]}
              >
                {t.home.cuisine}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.filterTab,
                { backgroundColor: colors.tag },
                activeFilterTab === 'service' && { backgroundColor: colors.primary },
              ]}
              onPress={() => setActiveFilterTab('service')}
            >
              <Text
                style={[
                  styles.filterTabText,
                  { color: colors.textSecondary },
                  activeFilterTab === 'service' && styles.filterTabTextActive,
                ]}
              >
                {t.home.service}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.filterTab,
                { backgroundColor: colors.tag },
                activeFilterTab === 'ambiance' && { backgroundColor: colors.primary },
              ]}
              onPress={() => setActiveFilterTab('ambiance')}
            >
              <Text
                style={[
                  styles.filterTabText,
                  { color: colors.textSecondary },
                  activeFilterTab === 'ambiance' && styles.filterTabTextActive,
                ]}
              >
                {t.home.vibe}
              </Text>
            </TouchableOpacity>
          </ScrollView>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterOptions}
            contentContainerStyle={styles.filterOptionsContent}
          >
            {(activeFilterTab === 'all' || activeFilterTab === 'cuisine') &&
              cuisineTypes.map((cuisine) => (
                <TouchableOpacity
                  key={cuisine}
                  style={[
                    styles.filterChip,
                    { backgroundColor: colors.tag, borderColor: colors.borderSecondary },
                    selectedCuisines.includes(cuisine) &&
                      { backgroundColor: colors.accentLight, borderColor: colors.primary },
                  ]}
                  onPress={() => toggleCuisine(cuisine)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: colors.textSecondary },
                      selectedCuisines.includes(cuisine) &&
                        { color: colors.primary, fontWeight: '600' as const },
                    ]}
                  >
                    {t.cuisineTypes[cuisine] || cuisine}
                  </Text>
                </TouchableOpacity>
              ))}

            {(activeFilterTab === 'all' || activeFilterTab === 'service') &&
              serviceStyles.map((service) => (
                <TouchableOpacity
                  key={service}
                  style={[
                    styles.filterChip,
                    { backgroundColor: colors.tag, borderColor: colors.borderSecondary },
                    selectedServices.includes(service) &&
                      { backgroundColor: colors.accentLight, borderColor: colors.primary },
                  ]}
                  onPress={() => toggleService(service)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: colors.textSecondary },
                      selectedServices.includes(service) &&
                        { color: colors.primary, fontWeight: '600' as const },
                    ]}
                  >
                    {t.serviceTypes[service] || service}
                  </Text>
                </TouchableOpacity>
              ))}

            {(activeFilterTab === 'all' || activeFilterTab === 'ambiance') &&
              ambianceTypes.map((ambiance) => (
                <TouchableOpacity
                  key={ambiance}
                  style={[
                    styles.filterChip,
                    { backgroundColor: colors.tag, borderColor: colors.borderSecondary },
                    selectedAmbiances.includes(ambiance) &&
                      { backgroundColor: colors.accentLight, borderColor: colors.primary },
                  ]}
                  onPress={() => toggleAmbiance(ambiance)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: colors.textSecondary },
                      selectedAmbiances.includes(ambiance) &&
                        { color: colors.primary, fontWeight: '600' as const },
                    ]}
                  >
                    {t.ambianceTypes[ambiance] || ambiance}
                  </Text>
                </TouchableOpacity>
              ))}
          </ScrollView>

          {activeFilterCount > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={clearFilters}
            >
              <Text style={[styles.clearButtonText, { color: colors.primary }]}>{t.home.clearAllFilters}</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <FlatList
        ref={flatListRef}
        data={filteredAndSortedRestaurants}
        keyExtractor={(item) => item.id}
        renderItem={({ item: restaurant }) => (
          <View>
            <RestaurantCard restaurant={restaurant} />
            {userLocation && sortBy === 'distance' && (
              <View style={[styles.distanceTag, { backgroundColor: colors.accentLight }]}>
                <Navigation size={14} color={colors.primary} />
                <Text style={[styles.distanceText, { color: colors.primary }]}>
                  {restaurant.distance.toFixed(1)} {t.home.milesAway}
                </Text>
              </View>
            )}
          </View>
        )}
        ListHeaderComponent={
          <Text style={[styles.resultsText, { color: colors.textSecondary }]}>
            {filteredAndSortedRestaurants.length} {filteredAndSortedRestaurants.length === 1 ? t.home.restaurant : t.home.restaurants}
            {userLocation && sortBy === 'distance' && ` ${t.home.sortedByDistance}`}
          </Text>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={[styles.emptyStateTitle, { color: colors.text }]}>{t.home.noRestaurantsFound}</Text>
            <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
              {t.home.adjustFilters}
            </Text>
          </View>
        }
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        removeClippedSubviews={true}
        maxToRenderPerBatch={5}
        updateCellsBatchingPeriod={100}
        initialNumToRender={5}
        windowSize={10}
        getItemLayout={(data, index) => (
          { length: 328, offset: 328 * index, index }
        )}
      />
    </View>
    </>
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
  },
  headerRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: '#1a1a1a',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  logoButton: {
    width: 56,
    height: 56,
  },
  logoImage: {
    width: 56,
    height: 56,
  },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 12,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    height: 44,
    fontSize: 15,
  },
  filterButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative' as const,
  },
  filterBadge: {
    position: 'absolute' as const,
    top: -4,
    right: -4,
    backgroundColor: '#FF4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  filterBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700' as const,
  },
  locationSearchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
    borderBottomWidth: 1,
    overflow: 'hidden' as const,
  },
  locationInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    gap: 8,
  },
  locationInput: {
    flex: 1,
    height: 44,
    fontSize: 15,
  },
  nearbyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  nearbyButtonText: {
    fontSize: 14,
    fontWeight: '600' as const,
  },
  nearbyButtonTextActive: {
    color: '#fff',
  },
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
    overflow: 'hidden' as const,
  },
  sortLabel: {
    fontSize: 14,
    fontWeight: '600' as const,
  },
  sortOptions: {
    gap: 8,
  },
  sortChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  sortChipDisabled: {
    opacity: 0.5,
  },
  sortChipText: {
    fontSize: 13,
    fontWeight: '500' as const,
  },
  sortChipTextActive: {
    color: '#fff',
    fontWeight: '600' as const,
  },
  sortChipTextDisabled: {
    color: '#999',
  },
  filtersPanel: {
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  filterTabs: {
    maxHeight: 44,
    marginBottom: 12,
  },
  filterTabsContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: '600' as const,
  },
  filterTabTextActive: {
    color: '#fff',
  },
  filterOptions: {
    maxHeight: 44,
  },
  filterOptionsContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '500' as const,
  },
  clearButton: {
    marginHorizontal: 16,
    marginTop: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: '600' as const,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
    paddingBottom: 20,
  },
  resultsText: {
    fontSize: 14,
    marginHorizontal: 16,
    marginBottom: 16,
    fontWeight: '500' as const,
  },
  distanceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginHorizontal: 16,
    marginTop: -12,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  distanceText: {
    fontSize: 13,
    fontWeight: '600' as const,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600' as const,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 15,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    position: 'relative' as const,
  },
  closeButton: {
    position: 'absolute' as const,
    top: -40,
    right: 0,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  adContainer: {
    borderRadius: 20,
    overflow: 'hidden' as const,
    backgroundColor: '#fff',
  },
  adImage: {
    width: '100%',
    height: 400,
    backgroundColor: '#f0f0f0',
  },
  adImagePlaceholder: {
    width: '100%',
    height: 400,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  adImagePlaceholderText: {
    fontSize: 16,
    color: '#999',
    fontWeight: '600' as const,
  },
  adImagePlaceholderSubtext: {
    fontSize: 12,
    color: '#aaa',
  },
  adTextContainer: {
    padding: 20,
    backgroundColor: '#fff',
  },
  adTitle: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: '#1a1a1a',
    marginBottom: 8,
  },
  adSubtitle: {
    fontSize: 14,
    color: '#666',
  },
});
