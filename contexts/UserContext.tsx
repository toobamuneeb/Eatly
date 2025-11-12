import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { User, UserReview } from '@/types/user';

const STORAGE_KEYS = {
  USER: 'user_data',
  SAVED_RESTAURANTS: 'saved_restaurants',
  REVIEWS: 'user_reviews',
};



export const [UserProvider, useUser] = createContextHook(() => {
  const [user, setUser] = useState<User | null>(null);
  const [savedRestaurants, setSavedRestaurants] = useState<string[]>([]);
  const [reviews, setReviews] = useState<UserReview[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadUserData = async () => {
      try {
        const [userData, savedData, reviewsData] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.USER),
          AsyncStorage.getItem(STORAGE_KEYS.SAVED_RESTAURANTS),
          AsyncStorage.getItem(STORAGE_KEYS.REVIEWS),
        ]);

        if (!mounted) return;

        if (userData) {
          try {
            const parsedUser = JSON.parse(userData);
            setUser(parsedUser);
          } catch (parseError) {
            console.error('Error parsing user data, clearing:', parseError);
            await AsyncStorage.removeItem(STORAGE_KEYS.USER);
          }
        }
        if (savedData) {
          try {
            const parsedSaved = JSON.parse(savedData);
            if (Array.isArray(parsedSaved)) {
              setSavedRestaurants(parsedSaved);
            } else {
              await AsyncStorage.removeItem(STORAGE_KEYS.SAVED_RESTAURANTS);
            }
          } catch (parseError) {
            console.error('Error parsing saved restaurants, clearing:', parseError);
            await AsyncStorage.removeItem(STORAGE_KEYS.SAVED_RESTAURANTS);
          }
        }
        if (reviewsData) {
          try {
            const parsedReviews = JSON.parse(reviewsData);
            if (Array.isArray(parsedReviews)) {
              setReviews(parsedReviews);
            } else {
              await AsyncStorage.removeItem(STORAGE_KEYS.REVIEWS);
            }
          } catch (parseError) {
            console.error('Error parsing reviews, clearing:', parseError);
            await AsyncStorage.removeItem(STORAGE_KEYS.REVIEWS);
          }
        }
      } catch (error) {
        console.error('Error loading user data:', error);
      }
    };

    setTimeout(() => {
      if (mounted) {
        loadUserData();
      }
    }, 0);

    return () => {
      mounted = false;
    };
  }, []);

  const login = useCallback(async (userData: { name: string; email: string; phone?: string }) => {
    const newUser: User = {
      id: `user_${Date.now()}`,
      name: userData.name,
      email: userData.email,
      phone: userData.phone,
      joinDate: new Date().toISOString(),
    };
    setUser(newUser);
    await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(newUser));
  }, []);

  const logout = useCallback(async () => {
    setUser(null);
    setSavedRestaurants([]);
    setReviews([]);
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.USER,
      STORAGE_KEYS.SAVED_RESTAURANTS,
      STORAGE_KEYS.REVIEWS,
    ]);
  }, []);

  const updateUser = useCallback(async (userData: Partial<User>) => {
    if (!user) return;
    const updatedUser = { ...user, ...userData };
    setUser(updatedUser);
    await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updatedUser));
  }, [user]);

  const toggleSaveRestaurant = useCallback(async (restaurantId: string) => {
    setSavedRestaurants((prev) => {
      const newSaved = prev.includes(restaurantId)
        ? prev.filter((id) => id !== restaurantId)
        : [...prev, restaurantId];
      
      AsyncStorage.setItem(STORAGE_KEYS.SAVED_RESTAURANTS, JSON.stringify(newSaved));
      return newSaved;
    });
  }, []);

  const isRestaurantSaved = useCallback(
    (restaurantId: string) => savedRestaurants.includes(restaurantId),
    [savedRestaurants]
  );

  const addReview = useCallback(async (review: Omit<UserReview, 'id' | 'date'>) => {
    const newReview: UserReview = {
      ...review,
      id: `review_${Date.now()}`,
      date: new Date().toISOString(),
    };

    setReviews((prev) => {
      const newReviews = [newReview, ...prev];
      AsyncStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(newReviews));
      return newReviews;
    });

    return newReview;
  }, []);

  const getReviewsForRestaurant = useCallback(
    (restaurantId: string) => reviews.filter((r) => r.restaurantId === restaurantId),
    [reviews]
  );

  const deleteReview = useCallback(async (reviewId: string) => {
    setReviews((prev) => {
      const newReviews = prev.filter((r) => r.id !== reviewId);
      AsyncStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(newReviews));
      return newReviews;
    });
  }, []);

  const isAuthenticated = useMemo(() => !!user, [user]);

  return useMemo(() => ({
    user,
    isAuthenticated,
    login,
    logout,
    updateUser,
    savedRestaurants,
    toggleSaveRestaurant,
    isRestaurantSaved,
    reviews,
    addReview,
    getReviewsForRestaurant,
    deleteReview,
    isLoading,
  }), [user, isAuthenticated, login, logout, updateUser, savedRestaurants, toggleSaveRestaurant, isRestaurantSaved, reviews, addReview, getReviewsForRestaurant, deleteReview, isLoading]);
});
