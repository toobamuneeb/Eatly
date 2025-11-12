export type CuisineType = 
  | 'Italian'
  | 'Japanese'
  | 'Mexican'
  | 'French'
  | 'American'
  | 'Chinese'
  | 'Thai'
  | 'Indian'
  | 'Mediterranean'
  | 'Korean'
  | 'European'
  | 'Turkish'
  | 'Vegetarian/Vegan'
  | 'Hot-Pot';

export type ServiceStyle = 
  | 'Fine Dining'
  | 'Casual Dining'
  | 'Fast Casual'
  | 'Cafe';

export type Ambiance = 
  | 'Romantic'
  | 'Business Lunch'
  | 'Family Friendly'
  | 'Date Night'
  | 'Trendy'
  | 'Cozy'
  | 'Lively'
  | 'Quiet'
  | 'Outdoor Seating'
  | 'Late Night'
  | 'VIP Room';

export interface Review {
  id: string;
  author: string;
  rating: number;
  date: string;
  comment: string;
  photos?: string[];
}

export interface Location {
  latitude: number;
  longitude: number;
  city: string;
  neighborhood?: string;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine: CuisineType;
  serviceStyle: ServiceStyle;
  ambiance: Ambiance[];
  rating: number;
  reviewCount: number;
  priceLevel: number;
  image: string;
  images?: string[];
  description: string;
  address: string;
  phone: string;
  hours: string;
  reviews: Review[];
  location: Location;
  isFeatured?: boolean;
  isVerified?: boolean;
  hasOutdoorTerrace?: boolean;
}
