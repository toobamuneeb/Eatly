import { View, ScrollView, StyleSheet, Text } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { RestaurantCard } from '@/components/RestaurantCard';
import { useRestaurants } from '@/contexts/RestaurantContext';
import { CuisineType, ServiceStyle, Ambiance } from '@/types/restaurant';
import { useTheme } from '@/contexts/ThemeContext';

export default function FilteredResultsScreen() {
  const { colors } = useTheme();
  const { restaurants } = useRestaurants();
  const params = useLocalSearchParams<{
    type: 'cuisine' | 'service' | 'ambiance';
    value: string;
  }>();

  const filteredRestaurants = restaurants.filter((restaurant) => {
    if (params.type === 'cuisine') {
      return restaurant.cuisine === params.value as CuisineType;
    } else if (params.type === 'service') {
      return restaurant.serviceStyle === params.value as ServiceStyle;
    } else if (params.type === 'ambiance') {
      return restaurant.ambiance.includes(params.value as Ambiance);
    }
    return false;
  });

  return (
    <>
      <Stack.Screen
        options={{
          title: params.value,
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
        }}
      />
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.resultsText, { color: colors.textSecondary }]}>
            {filteredRestaurants.length} {filteredRestaurants.length === 1 ? 'restaurant' : 'restaurants'}
          </Text>

          {filteredRestaurants.map((restaurant) => (
            <RestaurantCard key={restaurant.id} restaurant={restaurant} />
          ))}

          {filteredRestaurants.length === 0 && (
            <View style={styles.emptyState}>
              <Text style={[styles.emptyStateTitle, { color: colors.text }]}>
                No Restaurants Found
              </Text>
              <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                No restaurants match this filter yet.
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    textAlign: 'center' as const,
  },
});
