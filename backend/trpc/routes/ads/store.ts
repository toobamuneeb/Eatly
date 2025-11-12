import { AdCampaign } from '@/types/admin';
import fs from 'fs';
import path from 'path';

const STORAGE_PATH = path.join(process.cwd(), '.data', 'ads.json');

function ensureDataDir() {
  const dataDir = path.join(process.cwd(), '.data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

function saveToFile(ads: AdCampaign[]) {
  try {
    ensureDataDir();
    fs.writeFileSync(STORAGE_PATH, JSON.stringify(ads, null, 2));
    console.log('AdStore: Saved to file. Count:', ads.length);
  } catch (error) {
    console.error('AdStore: Error saving to file:', error);
  }
}

function loadFromFile(): AdCampaign[] {
  try {
    console.log('AdStore: Checking file at path:', STORAGE_PATH);
    console.log('AdStore: File exists:', fs.existsSync(STORAGE_PATH));
    if (fs.existsSync(STORAGE_PATH)) {
      const data = fs.readFileSync(STORAGE_PATH, 'utf-8');
      const ads = JSON.parse(data);
      console.log('AdStore: Loaded from file. Count:', ads.length);
      if (ads.length > 0) {
        console.log('AdStore: Loaded ad IDs:', ads.map((a: any) => a.id).join(', '));
      }
      return ads;
    } else {
      console.log('AdStore: File does not exist, returning empty array');
    }
  } catch (error) {
    console.error('AdStore: Error loading from file:', error);
  }
  return [];
}

class AdStore {
  private ads: AdCampaign[] = [];
  private lastUpdate: number = 0;
  private initialized: boolean = false;

  private ensureInitialized() {
    if (!this.initialized) {
      console.log('AdStore: Initializing...');
      this.ads = loadFromFile();
      this.initialized = true;
      console.log('AdStore: Initialized with', this.ads.length, 'ads');
      if (this.ads.length > 0) {
        console.log('AdStore: Loaded ad IDs:', this.ads.map(a => a.id).join(', '));
      }
    }
  }

  getAll(): AdCampaign[] {
    this.ensureInitialized();
    console.log('AdStore: Getting all ads. Count:', this.ads.length);
    return this.ads;
  }

  setAll(ads: AdCampaign[]): void {
    this.ensureInitialized();
    const now = Date.now();
    console.log('AdStore: Setting all ads. Incoming count:', ads.length, 'Current count:', this.ads.length);
    
    if (ads.length === 0 && this.ads.length === 0) {
      console.log('AdStore: Both incoming and current data are empty, nothing to do');
      return;
    }
    
    if (ads.length > 0) {
      if (ads[0]?.imageUrl) {
        console.log('AdStore: First ad imageUrl length:', ads[0].imageUrl.length);
        console.log('AdStore: First ad has base64:', ads[0].imageUrl.startsWith('data:image'));
      }
      
      console.log('AdStore: Merging incoming data with existing data');
      const mergedMap = new Map<string, AdCampaign>();
      
      this.ads.forEach(ad => mergedMap.set(ad.id, ad));
      
      ads.forEach(ad => {
        const existing = mergedMap.get(ad.id);
        if (existing) {
          const existingTime = new Date(existing.createdAt).getTime();
          const incomingTime = new Date(ad.createdAt).getTime();
          
          if (incomingTime >= existingTime) {
            console.log(`AdStore: Updating ad ${ad.id} (incoming is newer or same)`);
            if (ad.imageUrl) {
              console.log(`AdStore: Ad ${ad.id} imageUrl length:`, ad.imageUrl.length);
            }
            mergedMap.set(ad.id, ad);
          } else {
            console.log(`AdStore: Keeping existing ad ${ad.id} (existing is newer)`);
          }
        } else {
          console.log(`AdStore: Adding new ad ${ad.id}`);
          if (ad.imageUrl) {
            console.log(`AdStore: New ad ${ad.id} imageUrl length:`, ad.imageUrl.length);
          }
          mergedMap.set(ad.id, ad);
        }
      });
      
      this.ads = Array.from(mergedMap.values()).sort((a, b) => {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
      
      this.lastUpdate = now;
      saveToFile(this.ads);
      console.log('AdStore: Merge complete. Final count:', this.ads.length);
    } else {
      console.log('AdStore: Empty sync request received, keeping existing backend data');
    }
  }

  add(ad: AdCampaign): void {
    this.ensureInitialized();
    this.ads = [ad, ...this.ads];
    this.lastUpdate = Date.now();
    saveToFile(this.ads);
  }

  update(id: string, updates: Partial<AdCampaign>): void {
    this.ensureInitialized();
    this.ads = this.ads.map((ad) =>
      ad.id === id ? { ...ad, ...updates } : ad
    );
    this.lastUpdate = Date.now();
    saveToFile(this.ads);
  }

  delete(id: string): void {
    this.ensureInitialized();
    this.ads = this.ads.filter((ad) => ad.id !== id);
    this.lastUpdate = Date.now();
    saveToFile(this.ads);
  }
}

export const adStore = new AdStore();
