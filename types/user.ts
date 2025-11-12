export interface UserReview {
  id: string;
  restaurantId: string;
  restaurantName: string;
  rating: number;
  comment: string;
  date: string;
  photos?: string[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  joinDate: string;
}
