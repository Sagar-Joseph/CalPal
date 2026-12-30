import { CALPAL_DB } from './firebase-config';
import { Injectable, Inject } from '@angular/core';
import { Firestore, collection, addDoc, query, where, getDocs, orderBy, deleteDoc, doc, setDoc, getDoc } from 'firebase/firestore';
import { PersonalStore } from './personal-store';
import { AuthService, User } from './services/auth.service';
import { MealInput, MealEntry, UserProfile, ProfileInput, calculateProfile, validateMeal } from './nutrition';

@Injectable({ providedIn: 'root' })
export class FirestoreService {
  private personal(): PersonalStore { return new PersonalStore(localStorage); }
  private demoProfile: UserProfile | null = null;
  private demoMeals: MealEntry[] = [];
  private demoUid: string | null = null;
  private demoMealId = 0;

  constructor(@Inject(CALPAL_DB) private readonly firestore: Firestore | null, private readonly authService: AuthService) {
    this.authService.user$.subscribe(user => {
      const next = user?.mode === 'demo' ? user.uid : null;
      if (next !== this.demoUid) {
        this.demoUid = next;
        this.demoProfile = null;
        this.demoMeals = [];
        this.demoMealId = 0;
      }
    });
  }

  private user(): User {
    const user = this.authService.getCurrentUser();
    if (!user) throw new Error('Sign in or start a demo first.');
    return user;
  }
  private cloud(): Firestore {
    if (!this.firestore) throw new Error('Cloud database is not configured.');
    return this.firestore;
  }

  async addEntry(input: MealInput): Promise<void> {
    const user = this.user();
    const meal = validateMeal(input);
    if (user.mode === 'personal') { this.personal().addMeal(meal); return; }
    if (user.mode === 'demo') {
      this.demoMeals.push({ ...meal, id: 'demo-meal-' + (++this.demoMealId) });
      return;
    }
    await addDoc(collection(this.cloud(), 'daily_intake'), { ...meal, userId: user.uid });
  }

  async getAllEntries(): Promise<MealEntry[]> {
    const user = this.user();
    if (user.mode === 'personal') return this.personal().load().meals.sort((a,b)=>b.timestamp.getTime()-a.timestamp.getTime());
    if (user.mode === 'demo') return this.demoMeals.map(meal => ({ ...meal, timestamp: new Date(meal.timestamp) }))
      .sort((a,b) => b.timestamp.getTime() - a.timestamp.getTime());
    const snapshot = await getDocs(query(collection(this.cloud(), 'daily_intake'),
      where('userId', '==', user.uid), orderBy('timestamp', 'desc')));
    return snapshot.docs.map(entry => {
      const data = entry.data();
      const timestamp = data['timestamp']?.toDate?.() ?? new Date(data['timestamp']);
      return { ...validateMeal({ mealName: data['mealName'], calories: data['calories'],
        protein: data['protein'] ?? 0, timestamp }), id: entry.id };
    });
  }

  async getTodaysEntries(start: Date, end: Date): Promise<MealEntry[]> {
    return (await this.getAllEntries()).filter(meal => meal.timestamp >= start && meal.timestamp < end);
  }

  async deleteEntry(id: string): Promise<void> {
    const user = this.user();
    if (user.mode === 'personal') { this.personal().deleteMeal(id); return; }
    if (user.mode === 'demo') {
      this.demoMeals = this.demoMeals.filter(meal => meal.id !== id);
      return;
    }
    // Server-side Firestore rules enforce ownership. Errors are never silently
    // converted to local writes, so the UI cannot misreport successful deletion.
    await deleteDoc(doc(this.cloud(), 'daily_intake', id));
  }

  async updatePersonalEntry(id: string, input: MealInput): Promise<void> {
    if (this.user().mode !== 'personal') throw new Error('Editing is available in personal mode.');
    this.personal().updateMeal(id,input);
  }
  personalBackup(): string {
    if (!this.authService.isPersonal()) throw new Error('Open personal mode first.');
    return this.personal().backup();
  }
  restorePersonalBackup(raw: string): void {
    if (!this.authService.isPersonal()) throw new Error('Open personal mode first.');
    this.personal().restore(raw);
  }
  clearPersonalData(): void {
    if (!this.authService.isPersonal()) throw new Error('Open personal mode first.');
    this.personal().clear();
  }

  async saveUserProfile(input: ProfileInput): Promise<void> {
    const user = this.user();
    const profile = calculateProfile(input);
    if (user.mode === 'personal') { this.personal().saveProfile(profile); return; }
    if (user.mode === 'demo') {
      this.demoProfile = profile;
      return;
    }
    await setDoc(doc(this.cloud(), 'user_profiles', user.uid), {
      ...profile, userId: user.uid, updatedAt: new Date()
    });
  }

  async getUserProfile(): Promise<UserProfile | null> {
    const user = this.user();
    if (user.mode === 'personal') return this.personal().load().profile;
    if (user.mode === 'demo') return this.demoProfile ? { ...this.demoProfile } : null;
    const item = await getDoc(doc(this.cloud(), 'user_profiles', user.uid));
    if (!item.exists()) return null;
    const data = item.data() as Partial<UserProfile>;
    // Older profiles must be reviewed with the updated formula.
    if (!data.estimateSex) return null;
    return calculateProfile(data as ProfileInput);
  }
}
