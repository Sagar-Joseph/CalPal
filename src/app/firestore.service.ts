import { Injectable, Optional, Inject, InjectionToken } from '@angular/core';
import { Firestore, collection, addDoc, query, where, getDocs, orderBy, deleteDoc, doc, setDoc, getDoc } from '@angular/fire/firestore';
import { Auth } from '@angular/fire/auth';
import { AuthService } from './services/auth.service';

const FIREBASE_APP = new InjectionToken<any>('FIREBASE_APP');
const FIREBASE_AUTH = new InjectionToken<any>('FIREBASE_AUTH');
const FIREBASE_FIRESTORE = new InjectionToken<any>('FIREBASE_FIRESTORE');

interface MealEntry {
  id: string;
  mealName: string;
  calories: number;
  protein: number;
  timestamp: Date;
  userId: string;
}

interface UserProfile {
  name: string;
  age: number;
  height: number;
  weight: number;
  goal: 'bulk' | 'lose_weight' | 'maintain';
  activityLevel: string;
  tdee: number;
  targetCalories: number;
  userId: string;
  updatedAt: Date;
}

@Injectable({
  providedIn: 'root'
})
export class FirestoreService {
  private goalsCollection = 'user_goals';
  private profilesCollection = 'user_profiles';
  private entriesCollection = 'daily_intake';
  private isFirebaseAvailable = false;

  constructor(
    @Optional() @Inject(FIREBASE_FIRESTORE) private firestore: Firestore | null,
    @Optional() @Inject(FIREBASE_AUTH) private auth: Auth | null,
    private authService: AuthService
  ) {
    this.checkFirebaseAvailability();
  }

  private checkFirebaseAvailability() {
    try {
      this.isFirebaseAvailable = !!(this.firestore && this.auth);
    } catch (error) {
      this.isFirebaseAvailable = false;
    }
  }

  private getCurrentUserId(): string {
    const user = this.authService.getCurrentUser();
    if (!user) throw new Error('User not authenticated');
    return user.uid;
  }

  private getLocalStorageKey(collection: string, userId: string): string {
    return `calories_tracker_${collection}_${userId}`;
  }

  async addEntry(data: any) {
    const userId = this.getCurrentUserId();

    if (this.isFirebaseAvailable) {
      try {
        const col = collection(this.firestore!, this.entriesCollection);
        await addDoc(col, {
          ...data,
          userId
        });
      } catch (error) {
        console.error('Firebase error, falling back to localStorage');
        this.saveToLocalStorage('meals', userId, data);
      }
    } else {
      this.saveToLocalStorage('meals', userId, data);
    }
  }

  async getTodaysEntries(start: Date, end: Date) {
    const userId = this.getCurrentUserId();

    if (this.isFirebaseAvailable) {
      try {
        const col = collection(this.firestore!, this.entriesCollection);
        const q = query(
          col,
          where('userId', '==', userId),
          where('timestamp', '>=', start),
          where('timestamp', '<', end),
          orderBy('timestamp', 'desc')
        );
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
      } catch (error) {
        console.error('Firebase error, falling back to localStorage');
        return this.getFromLocalStorage('meals', userId).filter((meal: MealEntry) => {
          const mealDate = new Date(meal.timestamp);
          return mealDate >= start && mealDate < end;
        });
      }
    } else {
      return this.getFromLocalStorage('meals', userId).filter((meal: MealEntry) => {
        const mealDate = new Date(meal.timestamp);
        return mealDate >= start && mealDate < end;
      });
    }
  }

  // NEW METHOD ADDED HERE
  async getAllEntries() {
    const userId = this.getCurrentUserId();

    if (this.isFirebaseAvailable) {
      try {
        const col = collection(this.firestore!, this.entriesCollection);
        const q = query(
          col,
          where('userId', '==', userId),
          orderBy('timestamp', 'desc')
        );
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
      } catch (error) {
        console.error('Firebase error, falling back to localStorage');
        return this.getFromLocalStorage('meals', userId).sort((a: MealEntry, b: MealEntry) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
      }
    } else {
      return this.getFromLocalStorage('meals', userId).sort((a: MealEntry, b: MealEntry) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
    }
  }

  async deleteEntry(id: string) {
    const userId = this.getCurrentUserId();

    if (this.isFirebaseAvailable) {
      try {
        const docRef = doc(this.firestore!, this.entriesCollection, id);
        await deleteDoc(docRef);
      } catch (error) {
        console.error('Firebase error, updating localStorage');
        this.deleteFromLocalStorage('meals', userId, id);
      }
    } else {
      this.deleteFromLocalStorage('meals', userId, id);
    }
  }

  async saveUserProfile(profileData: any) {
    const userId = this.getCurrentUserId();

    if (this.isFirebaseAvailable) {
      try {
        const profileDoc = doc(this.firestore!, this.profilesCollection, userId);
        await setDoc(profileDoc, {
          ...profileData,
          userId,
          updatedAt: new Date()
        });
      } catch (error) {
        console.error('Firebase error, saving to localStorage');
        this.saveProfileToLocalStorage(userId, profileData);
      }
    } else {
      this.saveProfileToLocalStorage(userId, profileData);
    }
  }

  async getUserProfile(): Promise<any> {
    const userId = this.getCurrentUserId();

    if (this.isFirebaseAvailable) {
      try {
        const profileDoc = doc(this.firestore!, this.profilesCollection, userId);
        const snapshot = await getDoc(profileDoc);
        if (snapshot.exists()) {
          return snapshot.data();
        }
      } catch (error) {
        console.error('Firebase error, checking localStorage');
        return this.getProfileFromLocalStorage(userId);
      }
    }

    return this.getProfileFromLocalStorage(userId);
  }

  // LocalStorage helper methods
  private saveToLocalStorage(type: string, userId: string, data: any) {
    const key = this.getLocalStorageKey(type, userId);
    const existing = this.getFromLocalStorage(type, userId);
    const newData = { ...data, id: Date.now().toString(), userId };
    existing.push(newData);
    localStorage.setItem(key, JSON.stringify(existing));
  }

  private getFromLocalStorage(type: string, userId: string): any[] {
    const key = this.getLocalStorageKey(type, userId);
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  }

  private deleteFromLocalStorage(type: string, userId: string, id: string) {
    const key = this.getLocalStorageKey(type, userId);
    const existing = this.getFromLocalStorage(type, userId);
    const filtered = existing.filter((item: any) => item.id !== id);
    localStorage.setItem(key, JSON.stringify(filtered));
  }

  private saveProfileToLocalStorage(userId: string, profileData: any) {
    const key = this.getLocalStorageKey('profile', userId);
    localStorage.setItem(key, JSON.stringify({
      ...profileData,
      userId,
      updatedAt: new Date()
    }));
  }

  private getProfileFromLocalStorage(userId: string): any {
    const key = this.getLocalStorageKey('profile', userId);
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : null;
  }
}