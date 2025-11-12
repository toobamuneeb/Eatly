import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  ScrollView,
  Switch,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Search, Star, Plus, X, Edit2, Trash2, Check, ImagePlus } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { useRestaurants } from '@/contexts/RestaurantContext';
import { Restaurant, CuisineType, ServiceStyle, Ambiance } from '@/types/restaurant';
import { MapPickerView } from '@/components/MapComponents';

const CUISINE_OPTIONS: CuisineType[] = [
  'Italian', 'Japanese', 'Mexican', 'French', 'American',
  'Chinese', 'Thai', 'Indian', 'Mediterranean', 'Korean',
  'European', 'Turkish', 'Vegetarian/Vegan', 'Hot-Pot'
];

const SERVICE_OPTIONS: ServiceStyle[] = [
  'Fine Dining', 'Casual Dining', 'Fast Casual',
  'Cafe'
];

const AMBIANCE_OPTIONS: Ambiance[] = [
  'Romantic', 'Business Lunch', 'Family Friendly', 'Date Night',
  'Trendy', 'Cozy', 'Lively', 'Quiet', 'Outdoor Seating', 'Late Night', 'VIP Room'
];

type DayHours = {
  isOpen: boolean;
  openTime: string;
  closeTime: string;
};

type WeekHours = {
  Monday: DayHours;
  Tuesday: DayHours;
  Wednesday: DayHours;
  Thursday: DayHours;
  Friday: DayHours;
  Saturday: DayHours;
  Sunday: DayHours;
};

type FormData = {
  name: string;
  cuisine: CuisineType;
  serviceStyle: ServiceStyle;
  ambiance: Ambiance[];
  address: string;
  phone: string;
  description: string;
  weekHours: WeekHours;
  city: string;
  neighborhood: string;
  latitude: string;
  longitude: string;
  priceLevel: string;
  images: string[];
  isVerified: boolean;
  hasOutdoorTerrace: boolean;
};

export default function RestaurantManagement() {
  const { restaurants, toggleFeatured, addRestaurant, updateRestaurant, deleteRestaurant } = useRestaurants();
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const defaultDayHours: DayHours = { isOpen: true, openTime: '09:00', closeTime: '22:00' };
  const defaultWeekHours: WeekHours = {
    Monday: { ...defaultDayHours },
    Tuesday: { ...defaultDayHours },
    Wednesday: { ...defaultDayHours },
    Thursday: { ...defaultDayHours },
    Friday: { ...defaultDayHours },
    Saturday: { ...defaultDayHours },
    Sunday: { ...defaultDayHours },
  };

  const [formData, setFormData] = useState<FormData>({
    name: '',
    cuisine: 'Italian',
    serviceStyle: 'Casual Dining',
    ambiance: [],
    address: '',
    phone: '',
    description: '',
    weekHours: defaultWeekHours,
    city: '',
    neighborhood: '',
    latitude: '40.7589',
    longitude: '-73.9851',
    priceLevel: '2',
    images: ['', '', '', '', ''],
    isVerified: false,
    hasOutdoorTerrace: false,
  });

  const filteredRestaurants = restaurants.filter((r) =>
    r.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const resetForm = () => {
    setFormData({
      name: '',
      cuisine: 'Italian',
      serviceStyle: 'Casual Dining',
      ambiance: [],
      address: '',
      phone: '',
      description: '',
      weekHours: defaultWeekHours,
      city: '',
      neighborhood: '',
      latitude: '40.7589',
      longitude: '-73.9851',
      priceLevel: '2',
      images: ['', '', '', '', ''],
      isVerified: false,
      hasOutdoorTerrace: false,
    });
    setEditingId(null);
  };

  const parseHoursToWeekHours = (hoursString: string): WeekHours => {
    return defaultWeekHours;
  };

  const handleEdit = (restaurant: Restaurant) => {
    setEditingId(restaurant.id);
    
    const existingImages = restaurant.images || [];
    const images = ['', '', '', '', ''];
    existingImages.forEach((img, idx) => {
      if (idx < 5 && img && img.trim() !== '') {
        images[idx] = img;
      }
    });
    
    setFormData({
      name: restaurant.name,
      cuisine: restaurant.cuisine,
      serviceStyle: restaurant.serviceStyle,
      ambiance: restaurant.ambiance,
      address: restaurant.address,
      phone: restaurant.phone,
      description: restaurant.description,
      weekHours: parseHoursToWeekHours(restaurant.hours),
      city: restaurant.location.city,
      neighborhood: restaurant.location.neighborhood || '',
      latitude: restaurant.location.latitude.toString(),
      longitude: restaurant.location.longitude.toString(),
      priceLevel: restaurant.priceLevel.toString(),
      images,
      isVerified: restaurant.isVerified || false,
      hasOutdoorTerrace: restaurant.hasOutdoorTerrace || false,
    });
    setShowModal(true);
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert(
      'Delete Restaurant',
      `Are you sure you want to delete ${name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteRestaurant(id);
            Alert.alert('Success', 'Restaurant deleted successfully');
          },
        },
      ]
    );
  };

  const toggleAmbiance = (amb: Ambiance) => {
    setFormData((prev) => ({
      ...prev,
      ambiance: prev.ambiance.includes(amb)
        ? prev.ambiance.filter((a) => a !== amb)
        : [...prev.ambiance, amb],
    }));
  };

  const pickImage = async (index: number) => {
    try {
      console.log('RestaurantManagement: Starting image picker for index:', index);
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'Please grant camera roll permissions to upload images.');
        return;
      }

      setIsUploadingImage(true);
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.7,
        base64: false,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        console.log('RestaurantManagement: Image picked, original URI:', asset.uri);
        
        try {
          console.log('RestaurantManagement: Compressing and resizing image...');
          
          const manipResult = await manipulateAsync(
            asset.uri,
            [
              { resize: { width: 1200 } }
            ],
            { 
              compress: 0.7, 
              format: SaveFormat.JPEG,
              base64: true
            }
          );
          
          if (!manipResult.base64) {
            console.error('RestaurantManagement: Image manipulation did not return base64');
            Alert.alert('Error', 'Failed to process image. Please try again.');
            setIsUploadingImage(false);
            return;
          }
          
          const base64DataUrl = `data:image/jpeg;base64,${manipResult.base64}`;
          const sizeInKB = Math.round(base64DataUrl.length / 1024);
          
          console.log('RestaurantManagement: Image processed successfully');
          console.log('RestaurantManagement: Size after compression:', sizeInKB, 'KB');
          
          if (sizeInKB > 500) {
            console.warn('RestaurantManagement: Image is larger than recommended (500KB). Current size:', sizeInKB, 'KB');
            Alert.alert(
              'Image Size Warning',
              `Image size is ${sizeInKB}KB. For optimal performance, keep images under 500KB. Continue anyway?`,
              [
                { text: 'Cancel', style: 'cancel', onPress: () => setIsUploadingImage(false) },
                { 
                  text: 'Continue', 
                  onPress: () => {
                    const newImages = [...formData.images];
                    newImages[index] = base64DataUrl;
                    setFormData({ ...formData, images: newImages });
                    console.log('RestaurantManagement: Image set successfully at index:', index);
                    setIsUploadingImage(false);
                  }
                },
              ]
            );
            return;
          }
          
          const newImages = [...formData.images];
          newImages[index] = base64DataUrl;
          setFormData({ ...formData, images: newImages });
          console.log('RestaurantManagement: Image set successfully at index:', index);
        } catch (conversionError) {
          console.error('RestaurantManagement: Error processing image:', conversionError);
          Alert.alert('Error', 'Failed to process image. Please try again with a different image.');
        }
      }
    } catch (error) {
      console.error('RestaurantManagement: Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const removeImage = (index: number) => {
    const newImages = [...formData.images];
    newImages[index] = '';
    setFormData({ ...formData, images: newImages });
  };

  const formatWeekHoursToString = (weekHours: WeekHours): string => {
    const days = Object.keys(weekHours) as Array<keyof WeekHours>;
    const openDays = days.filter((day) => weekHours[day].isOpen);
    
    if (openDays.length === 0) return 'Closed';
    
    if (openDays.length === 7) {
      const firstDay = weekHours[openDays[0]];
      const allSame = openDays.every(
        (day) =>
          weekHours[day].openTime === firstDay.openTime &&
          weekHours[day].closeTime === firstDay.closeTime
      );
      
      if (allSame) {
        return `Mon-Sun: ${firstDay.openTime} - ${firstDay.closeTime}`;
      }
    }
    
    return openDays
      .map((day) => `${day.slice(0, 3)}: ${weekHours[day].openTime} - ${weekHours[day].closeTime}`)
      .join(', ');
  };

  const handleSubmit = async () => {
    console.log('RestaurantManagement: Submit button pressed');
    if (!formData.name || !formData.address || !formData.phone || formData.ambiance.length === 0) {
      Alert.alert('Error', 'Please fill in all required fields including at least one vibe');
      return;
    }

    const filteredImages = formData.images.filter((img) => img.trim() !== '');
    const hoursString = formatWeekHoursToString(formData.weekHours);

    console.log('RestaurantManagement: Filtered images count:', filteredImages.length);
    console.log('RestaurantManagement: Hours string:', hoursString);

    try {
      if (editingId) {
        console.log('RestaurantManagement: Updating restaurant with ID:', editingId);
        await updateRestaurant(editingId, {
          name: formData.name,
          cuisine: formData.cuisine,
          serviceStyle: formData.serviceStyle,
          ambiance: formData.ambiance,
          priceLevel: parseInt(formData.priceLevel) || 2,
          image: filteredImages[0] || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800',
          images: filteredImages,
          description: formData.description,
          address: formData.address,
          phone: formData.phone,
          hours: hoursString,
          location: {
            latitude: parseFloat(formData.latitude),
            longitude: parseFloat(formData.longitude),
            city: formData.city,
            neighborhood: formData.neighborhood,
          },
          isVerified: formData.isVerified,
          hasOutdoorTerrace: formData.hasOutdoorTerrace,
        });
        console.log('RestaurantManagement: Restaurant updated successfully');
        Alert.alert('Success', 'Restaurant updated successfully');
      } else {
        console.log('RestaurantManagement: Adding new restaurant:', formData.name);
        await addRestaurant({
          name: formData.name,
          cuisine: formData.cuisine,
          serviceStyle: formData.serviceStyle,
          ambiance: formData.ambiance,
          rating: 4.0,
          reviewCount: 0,
          priceLevel: parseInt(formData.priceLevel) || 2,
          image: filteredImages[0] || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800',
          images: filteredImages,
          description: formData.description,
          address: formData.address,
          phone: formData.phone,
          hours: hoursString,
          reviews: [],
          location: {
            latitude: parseFloat(formData.latitude),
            longitude: parseFloat(formData.longitude),
            city: formData.city,
            neighborhood: formData.neighborhood,
          },
          isFeatured: false,
          isVerified: formData.isVerified,
          hasOutdoorTerrace: formData.hasOutdoorTerrace,
        });
        console.log('RestaurantManagement: Restaurant added successfully');
        Alert.alert('Success', 'Restaurant added successfully');
      }

      setShowModal(false);
      resetForm();
    } catch (error: any) {
      console.error('RestaurantManagement: Failed to save restaurant:', error);
      console.error('RestaurantManagement: Error code:', error?.code);
      console.error('RestaurantManagement: Error message:', error?.message);
      
      let errorMessage = 'Failed to save restaurant';
      if (error?.code === 'permission-denied') {
        errorMessage = 'Permission denied. Check your Firestore security rules.';
      } else if (error?.code === 'unavailable') {
        errorMessage = 'Network error. Check your internet connection.';
      } else if (error?.message) {
        errorMessage = error.message;
      }
      
      Alert.alert('Error', errorMessage);
    }
  };

  const renderRestaurant = ({ item }: { item: Restaurant }) => (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.info}>
          <View style={styles.titleRow}>
            <Text style={styles.name}>{item.name}</Text>
            {item.isFeatured && (
              <View style={styles.featuredBadge}>
                <Star size={12} color="#F59E0B" fill="#F59E0B" />
                <Text style={styles.featuredText}>Featured</Text>
              </View>
            )}
            {item.isVerified && (
              <View style={styles.verifiedBadge}>
                <Check size={12} color="#10B981" />
                <Text style={styles.verifiedText}>Verified</Text>
              </View>
            )}
          </View>
          <Text style={styles.cuisine}>{item.cuisine} • {item.serviceStyle}</Text>
          <Text style={styles.address}>{item.address}</Text>
          <Text style={styles.vibes}>Vibes: {item.ambiance.join(', ')}</Text>
        </View>
      </View>

      <View style={styles.stats}>
        <Text style={styles.stat}>⭐ {item.rating.toFixed(1)}</Text>
        <Text style={styles.stat}>•</Text>
        <Text style={styles.stat}>{item.reviewCount} reviews</Text>
        <Text style={styles.stat}>•</Text>
        <Text style={styles.stat}>{'$'.repeat(item.priceLevel)}</Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[
            styles.actionButton,
            item.isFeatured ? styles.unfeatButton : styles.featButton,
          ]}
          onPress={() => {
            toggleFeatured(item.id);
            Alert.alert('Success', `${item.name} ${item.isFeatured ? 'unfeatured' : 'featured'}`);
          }}
        >
          <Star
            size={16}
            color={item.isFeatured ? '#999' : '#F59E0B'}
            fill={item.isFeatured ? 'transparent' : '#F59E0B'}
          />
          <Text style={[styles.actionText, { color: item.isFeatured ? '#999' : '#F59E0B' }]}>
            {item.isFeatured ? 'Unfeature' : 'Feature'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          onPress={() => handleEdit(item)}
        >
          <Edit2 size={16} color="#3B82F6" />
          <Text style={[styles.actionText, { color: '#3B82F6' }]}>Edit</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => handleDelete(item.id, item.name)}
        >
          <Trash2 size={16} color="#EF4444" />
          <Text style={[styles.actionText, { color: '#EF4444' }]}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.searchContainer}>
          <Search size={20} color="#999" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search restaurants..."
            placeholderTextColor="#666"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => {
            resetForm();
            setShowModal(true);
          }}
        >
          <Plus size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredRestaurants}
        renderItem={renderRestaurant}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No restaurants found</Text>
        }
      />

      <Modal
        visible={showModal}
        animationType="slide"
        transparent
        onRequestClose={() => {
          setShowModal(false);
          resetForm();
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? 'Edit Restaurant' : 'Add New Restaurant'}
              </Text>
              <TouchableOpacity onPress={() => {
                setShowModal(false);
                resetForm();
              }}>
                <X size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={styles.inputLabel}>Name *</Text>
              <TextInput
                style={styles.input}
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
                placeholder="Restaurant name"
                placeholderTextColor="#666"
              />

              <Text style={styles.inputLabel}>Cuisine Type *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.optionsScroll}>
                {CUISINE_OPTIONS.map((cuisine) => (
                  <TouchableOpacity
                    key={cuisine}
                    style={[
                      styles.optionButton,
                      formData.cuisine === cuisine && styles.optionButtonActive,
                    ]}
                    onPress={() => setFormData({ ...formData, cuisine })}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        formData.cuisine === cuisine && styles.optionTextActive,
                      ]}
                    >
                      {cuisine}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.inputLabel}>Service Style *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.optionsScroll}>
                {SERVICE_OPTIONS.map((service) => (
                  <TouchableOpacity
                    key={service}
                    style={[
                      styles.optionButton,
                      formData.serviceStyle === service && styles.optionButtonActive,
                    ]}
                    onPress={() => setFormData({ ...formData, serviceStyle: service })}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        formData.serviceStyle === service && styles.optionTextActive,
                      ]}
                    >
                      {service}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.inputLabel}>Vibe & Atmosphere * (Select at least one)</Text>
              <View style={styles.ambianceGrid}>
                {AMBIANCE_OPTIONS.map((amb) => (
                  <TouchableOpacity
                    key={amb}
                    style={[
                      styles.ambianceButton,
                      formData.ambiance.includes(amb) && styles.ambianceButtonActive,
                    ]}
                    onPress={() => toggleAmbiance(amb)}
                  >
                    <Text
                      style={[
                        styles.ambianceButtonText,
                        formData.ambiance.includes(amb) && styles.ambianceButtonTextActive,
                      ]}
                    >
                      {amb}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Price Level (1-4)</Text>
              <View style={styles.priceLevelContainer}>
                {[1, 2, 3, 4].map((level) => (
                  <TouchableOpacity
                    key={level}
                    style={[
                      styles.priceLevelButton,
                      formData.priceLevel === level.toString() && styles.priceLevelButtonActive,
                    ]}
                    onPress={() => setFormData({ ...formData, priceLevel: level.toString() })}
                  >
                    <Text
                      style={[
                        styles.priceLevelText,
                        formData.priceLevel === level.toString() && styles.priceLevelTextActive,
                      ]}
                    >
                      {'$'.repeat(level)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.verifiedContainer}>
                <Text style={styles.inputLabel}>Verified Restaurant</Text>
                <Switch
                  value={formData.isVerified}
                  onValueChange={(value) => setFormData({ ...formData, isVerified: value })}
                  trackColor={{ false: '#333', true: '#10B98160' }}
                  thumbColor={formData.isVerified ? '#10B981' : '#999'}
                />
              </View>

              <Text style={styles.inputLabel}>Address *</Text>
              <TextInput
                style={styles.input}
                value={formData.address}
                onChangeText={(text) => setFormData({ ...formData, address: text })}
                placeholder="123 Main St"
                placeholderTextColor="#666"
              />

              <Text style={styles.inputLabel}>Phone *</Text>
              <TextInput
                style={styles.input}
                value={formData.phone}
                onChangeText={(text) => setFormData({ ...formData, phone: text })}
                placeholder="(555) 123-4567"
                placeholderTextColor="#666"
              />

              <Text style={styles.inputLabel}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                placeholder="Tell us about the restaurant..."
                placeholderTextColor="#666"
                multiline
                numberOfLines={4}
              />

              <Text style={styles.inputLabel}>City</Text>
              <TextInput
                style={styles.input}
                value={formData.city}
                onChangeText={(text) => setFormData({ ...formData, city: text })}
                placeholder="New York"
                placeholderTextColor="#666"
              />

              <Text style={styles.inputLabel}>Neighborhood</Text>
              <TextInput
                style={styles.input}
                value={formData.neighborhood}
                onChangeText={(text) => setFormData({ ...formData, neighborhood: text })}
                placeholder="Midtown"
                placeholderTextColor="#666"
              />

              <Text style={styles.inputLabel}>Business Hours</Text>
              <Text style={styles.helpText}>Set opening hours for each day of the week</Text>
              {(Object.keys(formData.weekHours) as Array<keyof WeekHours>).map((day) => (
                <View key={day} style={styles.dayHoursContainer}>
                  <View style={styles.dayHoursHeader}>
                    <Text style={styles.dayLabel}>{day}</Text>
                    <Switch
                      value={formData.weekHours[day].isOpen}
                      onValueChange={(value) => {
                        setFormData({
                          ...formData,
                          weekHours: {
                            ...formData.weekHours,
                            [day]: { ...formData.weekHours[day], isOpen: value },
                          },
                        });
                      }}
                      trackColor={{ false: '#333', true: '#F59E0B60' }}
                      thumbColor={formData.weekHours[day].isOpen ? '#F59E0B' : '#999'}
                    />
                  </View>
                  {formData.weekHours[day].isOpen && (
                    <View style={styles.timeInputsContainer}>
                      <View style={styles.timeInputGroup}>
                        <Text style={styles.timeLabel}>Open</Text>
                        <TextInput
                          style={styles.timeInput}
                          value={formData.weekHours[day].openTime}
                          onChangeText={(text) => {
                            setFormData({
                              ...formData,
                              weekHours: {
                                ...formData.weekHours,
                                [day]: { ...formData.weekHours[day], openTime: text },
                              },
                            });
                          }}
                          placeholder="09:00"
                          placeholderTextColor="#666"
                        />
                      </View>
                      <Text style={styles.timeSeparator}>-</Text>
                      <View style={styles.timeInputGroup}>
                        <Text style={styles.timeLabel}>Close</Text>
                        <TextInput
                          style={styles.timeInput}
                          value={formData.weekHours[day].closeTime}
                          onChangeText={(text) => {
                            setFormData({
                              ...formData,
                              weekHours: {
                                ...formData.weekHours,
                                [day]: { ...formData.weekHours[day], closeTime: text },
                              },
                            });
                          }}
                          placeholder="22:00"
                          placeholderTextColor="#666"
                        />
                      </View>
                    </View>
                  )}
                </View>
              ))}

              <Text style={styles.inputLabel}>Restaurant Images</Text>
              <Text style={styles.helpText}>Add up to 5 images. Images will be compressed to ~300-500KB each. First image will be the main display.</Text>
              {formData.images.map((img, index) => (
                <View key={index} style={styles.imagePickerContainer}>
                  <View style={styles.imagePickerHeader}>
                    <Text style={styles.imageInputLabel}>Image {index + 1}</Text>
                    {img && (
                      <TouchableOpacity
                        onPress={() => removeImage(index)}
                        style={styles.removeImageButton}
                      >
                        <X size={16} color="#EF4444" />
                        <Text style={styles.removeImageText}>Remove</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  
                  {img ? (
                    <TouchableOpacity
                      style={styles.imagePreviewContainer}
                      onPress={() => pickImage(index)}
                    >
                      <Image
                        source={{ uri: img }}
                        style={styles.imagePreview}
                        resizeMode="cover"
                      />
                      <View style={styles.changeImageOverlay}>
                        <ImagePlus size={20} color="#fff" />
                        <Text style={styles.changeImageText}>Change Image</Text>
                      </View>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={styles.imagePickerButton}
                      onPress={() => pickImage(index)}
                      disabled={isUploadingImage}
                    >
                      {isUploadingImage ? (
                        <ActivityIndicator size="small" color="#F59E0B" />
                      ) : (
                        <>
                          <ImagePlus size={32} color="#666" />
                          <Text style={styles.imagePickerButtonText}>Tap to select image</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              ))}

              <Text style={styles.inputLabel}>Latitude</Text>
              <TextInput
                style={styles.input}
                value={formData.latitude}
                onChangeText={(text) => setFormData({ ...formData, latitude: text })}
                placeholder="40.7589"
                placeholderTextColor="#666"
                keyboardType="numeric"
              />

              <Text style={styles.inputLabel}>Longitude</Text>
              <TextInput
                style={styles.input}
                value={formData.longitude}
                onChangeText={(text) => setFormData({ ...formData, longitude: text })}
                placeholder="-73.9851"
                placeholderTextColor="#666"
                keyboardType="numeric"
              />

              <Text style={styles.inputLabel}>Drop Pin on Map</Text>
              <Text style={styles.helpText}>Tap on the map to set restaurant location</Text>
              <MapPickerView
                latitude={parseFloat(formData.latitude) || 40.7589}
                longitude={parseFloat(formData.longitude) || -73.9851}
                onLocationSelect={(latitude: number, longitude: number) => {
                  setFormData({
                    ...formData,
                    latitude: latitude.toString(),
                    longitude: longitude.toString(),
                  });
                }}
              />

              <View style={styles.verifiedContainer}>
                <Text style={styles.inputLabel}>Outdoor Terrace</Text>
                <Switch
                  value={formData.hasOutdoorTerrace}
                  onValueChange={(value) => setFormData({ ...formData, hasOutdoorTerrace: value })}
                  trackColor={{ false: '#333', true: '#F59E0B60' }}
                  thumbColor={formData.hasOutdoorTerrace ? '#F59E0B' : '#999'}
                />
              </View>

              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleSubmit}
              >
                <Text style={styles.submitButtonText}>
                  {editingId ? 'Update Restaurant' : 'Add Restaurant'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  topBar: {
    flexDirection: 'row' as const,
    padding: 16,
    gap: 12,
    alignItems: 'center' as const,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    padding: 12,
    fontSize: 16,
    color: '#fff',
  },
  addButton: {
    width: 48,
    height: 48,
    backgroundColor: '#F59E0B',
    borderRadius: 12,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  list: {
    padding: 16,
    paddingTop: 8,
  },
  card: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  header: {
    marginBottom: 12,
  },
  info: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    marginBottom: 4,
    flexWrap: 'wrap' as const,
  },
  name: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: '#fff',
  },
  featuredBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    backgroundColor: '#F59E0B20',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  featuredText: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: '#F59E0B',
  },
  verifiedBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    backgroundColor: '#10B98120',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: '#10B981',
  },
  cuisine: {
    fontSize: 14,
    color: '#999',
    marginBottom: 4,
  },
  address: {
    fontSize: 13,
    color: '#666',
    marginBottom: 4,
  },
  vibes: {
    fontSize: 12,
    color: '#888',
    fontStyle: 'italic' as const,
  },
  stats: {
    flexDirection: 'row' as const,
    gap: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderColor: '#333',
    marginBottom: 12,
  },
  stat: {
    fontSize: 14,
    color: '#999',
  },
  actions: {
    flexDirection: 'row' as const,
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  featButton: {
    backgroundColor: '#F59E0B10',
    borderColor: '#F59E0B40',
  },
  unfeatButton: {
    backgroundColor: '#1a1a1a',
    borderColor: '#333',
  },
  editButton: {
    backgroundColor: '#3B82F610',
    borderColor: '#3B82F640',
  },
  deleteButton: {
    backgroundColor: '#EF444410',
    borderColor: '#EF444440',
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600' as const,
  },
  emptyText: {
    textAlign: 'center' as const,
    color: '#999',
    fontSize: 16,
    marginTop: 48,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end' as const,
  },
  modalContent: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: '#fff',
  },
  modalBody: {
    padding: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#ccc',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#000',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#fff',
    borderWidth: 1,
    borderColor: '#333',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top' as const,
  },
  optionsScroll: {
    marginBottom: 8,
  },
  optionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#000',
    borderWidth: 1,
    borderColor: '#333',
    marginRight: 8,
  },
  optionButtonActive: {
    backgroundColor: '#F59E0B20',
    borderColor: '#F59E0B',
  },
  optionText: {
    fontSize: 14,
    color: '#999',
    fontWeight: '500' as const,
  },
  optionTextActive: {
    color: '#F59E0B',
    fontWeight: '600' as const,
  },
  ambianceGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
    marginBottom: 8,
  },
  ambianceButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#000',
    borderWidth: 1,
    borderColor: '#333',
  },
  ambianceButtonActive: {
    backgroundColor: '#10B98120',
    borderColor: '#10B981',
  },
  ambianceButtonText: {
    fontSize: 13,
    color: '#999',
    fontWeight: '500' as const,
  },
  ambianceButtonTextActive: {
    color: '#10B981',
    fontWeight: '600' as const,
  },
  priceLevelContainer: {
    flexDirection: 'row' as const,
    gap: 12,
    marginBottom: 8,
  },
  priceLevelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#000',
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center' as const,
  },
  priceLevelButtonActive: {
    backgroundColor: '#3B82F620',
    borderColor: '#3B82F6',
  },
  priceLevelText: {
    fontSize: 16,
    color: '#999',
    fontWeight: '600' as const,
  },
  priceLevelTextActive: {
    color: '#3B82F6',
  },
  verifiedContainer: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    paddingVertical: 8,
  },
  imagePickerContainer: {
    marginBottom: 16,
  },
  imagePickerHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 8,
  },
  imageInputLabel: {
    fontSize: 13,
    color: '#888',
  },
  removeImageButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#EF444410',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#EF444440',
  },
  removeImageText: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '600' as const,
  },
  imagePickerButton: {
    backgroundColor: '#000',
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed' as const,
    borderColor: '#333',
    padding: 32,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  imagePickerButtonText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500' as const,
  },
  imagePreviewContainer: {
    position: 'relative' as const,
    borderRadius: 12,
    overflow: 'hidden' as const,
  },
  imagePreview: {
    width: '100%',
    height: 180,
    backgroundColor: '#000',
  },
  changeImageOverlay: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    opacity: 0.9,
  },
  changeImageText: {
    fontSize: 13,
    color: '#fff',
    fontWeight: '600' as const,
  },
  helpText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
    fontStyle: 'italic' as const,
  },
  submitButton: {
    backgroundColor: '#F59E0B',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center' as const,
    marginTop: 24,
    marginBottom: 20,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: '#fff',
  },
  dayHoursContainer: {
    backgroundColor: '#000',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
    padding: 12,
    marginBottom: 12,
  },
  dayHoursHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 8,
  },
  dayLabel: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#fff',
  },
  timeInputsContainer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
  },
  timeInputGroup: {
    flex: 1,
  },
  timeLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
  },
  timeInput: {
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    padding: 10,
    fontSize: 15,
    color: '#fff',
    borderWidth: 1,
    borderColor: '#444',
  },
  timeSeparator: {
    fontSize: 18,
    color: '#666',
    marginTop: 18,
  },

});
