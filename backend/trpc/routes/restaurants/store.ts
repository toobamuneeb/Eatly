import { Restaurant } from '@/types/restaurant';
import fs from 'fs';
import path from 'path';

const STORAGE_PATH = path.join(process.cwd(), '.data', 'restaurants.json');

function ensureDataDir() {
  const dataDir = path.join(process.cwd(), '.data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

function saveToFile(restaurants: Restaurant[]) {
  try {
    ensureDataDir();
    fs.writeFileSync(STORAGE_PATH, JSON.stringify(restaurants, null, 2));
    console.log('RestaurantStore: Saved to file. Count:', restaurants.length);
  } catch (error) {
    console.error('RestaurantStore: Error saving to file:', error);
  }
}

function loadFromFile(): Restaurant[] {
  try {
    console.log('RestaurantStore: Checking file at path:', STORAGE_PATH);
    console.log('RestaurantStore: File exists:', fs.existsSync(STORAGE_PATH));
    if (fs.existsSync(STORAGE_PATH)) {
      const data = fs.readFileSync(STORAGE_PATH, 'utf-8');
      const restaurants = JSON.parse(data);
      console.log('RestaurantStore: Loaded from file. Count:', restaurants.length);
      if (restaurants.length > 0) {
        console.log('RestaurantStore: Loaded restaurant IDs:', restaurants.map((r: any) => r.id).join(', '));
      }
      return restaurants;
    } else {
      console.log('RestaurantStore: File does not exist, returning empty array');
    }
  } catch (error) {
    console.error('RestaurantStore: Error loading from file:', error);
  }
  return [];
}

class RestaurantStore {
  private restaurants: Restaurant[] = [];
  private lastUpdate: number = 0;
  private initialized: boolean = false;

  private ensureInitialized() {
    if (!this.initialized) {
      this.restaurants = loadFromFile();
      this.initialized = true;
      console.log('RestaurantStore: Initialized with', this.restaurants.length, 'restaurants');
    }
  }

  getAll(): Restaurant[] {
    this.ensureInitialized();
    console.log('RestaurantStore: Getting all restaurants. Count:', this.restaurants.length);
    return this.restaurants;
  }

  setAll(restaurants: Restaurant[]): void {
    this.ensureInitialized();
    const now = Date.now();
    console.log('RestaurantStore: Setting all restaurants. Incoming:', restaurants.length, 'Current:', this.restaurants.length);
    
    if (restaurants.length === 0 && this.restaurants.length === 0) {
      console.log('RestaurantStore: Both incoming and current data are empty, nothing to do');
      return;
    }
    
    if (restaurants.length > 0) {
      console.log('RestaurantStore: Merging incoming data with existing data');
      const mergedMap = new Map<string, Restaurant>();
      
      this.restaurants.forEach(r => mergedMap.set(r.id, r));
      restaurants.forEach(r => mergedMap.set(r.id, r));
      
      this.restaurants = Array.from(mergedMap.values());
      this.lastUpdate = now;
      saveToFile(this.restaurants);
      console.log('RestaurantStore: Merge complete. Final count:', this.restaurants.length);
    } else {
      console.log('RestaurantStore: Empty sync request received, keeping existing backend data');
    }
  }

  add(restaurant: Restaurant): void {
    this.ensureInitialized();
    this.restaurants = [restaurant, ...this.restaurants];
    this.lastUpdate = Date.now();
    saveToFile(this.restaurants);
  }

  update(id: string, updates: Partial<Restaurant>): void {
    this.ensureInitialized();
    this.restaurants = this.restaurants.map((r) =>
      r.id === id ? { ...r, ...updates } : r
    );
    this.lastUpdate = Date.now();
    saveToFile(this.restaurants);
  }

  delete(id: string): void {
    this.ensureInitialized();
    this.restaurants = this.restaurants.filter((r) => r.id !== id);
    this.lastUpdate = Date.now();
    saveToFile(this.restaurants);
  }
}

export const restaurantStore = new RestaurantStore();
