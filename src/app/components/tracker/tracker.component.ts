import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { FirestoreService } from '../../firestore.service';
import { AuthService } from '../../services/auth.service';

interface MealEntry {
  id: string;
  mealName: string;
  calories: number;
  protein: number;
  timestamp: Date;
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
}

// NEW INTERFACE FOR HISTORY
interface DailyHistory {
  dateStr: string;
  calories: number;
  protein: number;
  timestamp: number;
}

@Component({
  selector: 'app-tracker',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="app-container">
      <header class="header">
        <div class="header-left">
          <h1>Hi, {{ userProfile?.name || 'User' }}! 👋</h1>
          <p class="goal-text">{{ getGoalDisplayText() }}</p>
        </div>
        <div class="header-right">
          <button class="btn-secondary" (click)="logout()">Logout</button>
        </div>
      </header>

      <div class="summary-card">
        <div class="progress-section">
          <h2>Today's Intake</h2>
          <div class="calorie-display">
            <span class="current">{{ totalCalories }}</span>
            <span class="separator">/</span>
            <span class="goal">{{ userProfile?.targetCalories || 0 }}</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" [style.width.%]="getProgressPercentage()"></div>
          </div>
          <p class="remaining-text" [ngClass]="getRemainingCalories() > 0 ? 'surplus' : 'deficit'">
            {{ getRemainingText() }}
          </p>
        </div>
      </div>

      <div class="form-section">
        <form [formGroup]="mealForm" (ngSubmit)="addMeal()">
          <div class="form-group">
            <input
              type="text"
              formControlName="mealName"
              placeholder="What did you eat?"
              class="input-field"
            >
          </div>
          <div class="form-group">
            <input
              type="number"
              formControlName="calories"
              placeholder="Calories"
              min="1"
              class="input-field"
            >
          </div>
          <div class="form-group">
            <input
              type="number"
              formControlName="protein"
              placeholder="Protein (g)"
              min="0"
              class="input-field"
            >
          </div>
          <button type="submit" class="btn-add" [disabled]="!mealForm.valid || loading">
            {{ loading ? 'Adding...' : 'Quick Add' }}
          </button>
        </form>
      </div>

      <div class="meals-list" *ngIf="meals.length > 0">
        <h3>Today's Meals</h3>
        <div class="meal-item" *ngFor="let meal of meals; let i = index">
          <div class="meal-info">
            <span class="meal-name">{{ meal.mealName }}</span>
            <span class="meal-time">{{ meal.timestamp | date:'short' }}</span>
          </div>
          <div class="meal-right">
            <span class="meal-calories">{{ meal.calories }} cal</span>
            <span class="meal-protein">{{ meal.protein }}g protein</span>
            <button class="btn-delete" (click)="deleteMeal(meal.id)">✕</button>
          </div>
        </div>
      </div>

      <div *ngIf="meals.length === 0" class="empty-state">
        <p>No meals tracked yet. Add your first meal! 🍽️</p>
      </div>

      <div class="stats-card" *ngIf="userProfile">
        <h3>Your Stats</h3>
        <div class="stats-grid">
          <div class="stat-item">
            <span class="stat-label">Age</span>
            <span class="stat-value">{{ userProfile.age }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">Height</span>
            <span class="stat-value">{{ userProfile.height }}cm</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">Weight</span>
            <span class="stat-value">{{ userProfile.weight }}kg</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">TDEE</span>
            <span class="stat-value">{{ userProfile.tdee }}</span>
          </div>
        </div>
        <button class="btn-secondary" (click)="editProfile()">Edit Profile</button>
      </div>

      <div class="history-card" *ngIf="historyData.length > 0">
        <h3>Intake History</h3>
        <div class="history-list">
          <div class="history-item" *ngFor="let day of historyData">
            <span class="history-date">{{ day.dateStr }}</span>
            <div class="history-stats">
              <span class="history-calories">{{ day.calories }} cal</span>
              <span class="history-protein">{{ day.protein }}g pro</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .app-container {
      min-height: 100vh;
      background: linear-gradient(135deg, #0f0f0f 0%, #1a1a1a 25%, #0f0f0f 50%, #1a1a1a 75%, #0f0f0f 100%);
      background-size: 400% 400%;
      animation: gradientShift 15s ease infinite;
      color: #e0e0e0;
      padding: 16px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
    }

    @keyframes gradientShift {
      0% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }

    /* Header */
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 1px solid #333;
    }

    .header-left h1 {
      margin: 0 0 4px 0;
      font-size: 24px;
      font-weight: 600;
      background: linear-gradient(135deg, #00d4ff, #0099ff);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .goal-text {
      margin: 0;
      font-size: 14px;
      color: #a0a0a0;
    }

    .header-right {
      display: flex;
      gap: 12px;
    }

    .btn-secondary {
      padding: 8px 16px;
      background: #2a2a2a;
      color: #e0e0e0;
      border: 1px solid #444;
      border-radius: 6px;
      cursor: pointer;
      font-size: 14px;
      transition: all 0.3s ease;
    }

    .btn-secondary:hover {
      background: #333;
      border-color: #00d4ff;
    }

    /* Summary Card */
    .summary-card {
      background: rgba(26, 26, 26, 0.8);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(0, 212, 255, 0.2);
      border-radius: 16px;
      padding: 24px;
      margin-bottom: 24px;
      box-shadow: 0 8px 32px rgba(0, 212, 255, 0.1);
    }

    .summary-card h2 {
      margin: 0 0 16px 0;
      font-size: 16px;
      color: #a0a0a0;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .progress-section {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .calorie-display {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-bottom: 8px;
    }

    .calorie-display .current {
      font-size: 36px;
      font-weight: 700;
      color: #00d4ff;
      text-shadow: 0 0 20px rgba(0, 212, 255, 0.3);
    }

    .calorie-display .separator {
      font-size: 24px;
      color: #555;
    }

    .calorie-display .goal {
      font-size: 20px;
      color: #757575;
      font-weight: 500;
    }

    .progress-bar {
      width: 100%;
      height: 10px;
      background: #2a2a2a;
      border-radius: 5px;
      overflow: hidden;
      border: 1px solid #333;
      box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.5);
    }

    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #00d4ff, #0099ff, #00d4ff);
      background-size: 200% 100%;
      animation: progressGlow 2s ease-in-out infinite;
      border-radius: 5px;
      transition: width 0.5s ease;
      box-shadow: 0 0 15px rgba(0, 212, 255, 0.6);
    }

    @keyframes progressGlow {
      0% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }

    .remaining-text {
      text-align: center;
      font-size: 13px;
      margin: 0;
      padding-top: 8px;
      color: #a0a0a0;
    }

    .remaining-text.surplus {
      color: #4ade80;
    }

    .remaining-text.deficit {
      color: #ff6b6b;
    }

    /* Form Section */
    .form-section {
      background: rgba(26, 26, 26, 0.8);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(0, 212, 255, 0.2);
      border-radius: 16px;
      padding: 24px;
      margin-bottom: 24px;
      box-shadow: 0 8px 32px rgba(0, 212, 255, 0.1);
    }

    .form-section form {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .input-field {
      width: 100%;
      padding: 14px 16px;
      background: rgba(42, 42, 42, 0.8);
      backdrop-filter: blur(5px);
      border: 1px solid rgba(68, 68, 68, 0.5);
      border-radius: 10px;
      color: #e0e0e0;
      font-size: 14px;
      transition: all 0.3s ease;
      box-sizing: border-box;
      font-family: inherit;
    }

    .input-field::placeholder {
      color: #888;
    }

    .input-field:focus {
      outline: none;
      border-color: #00d4ff;
      box-shadow: 0 0 0 3px rgba(0, 212, 255, 0.1);
      background: rgba(42, 42, 42, 0.9);
    }

    .btn-add {
      width: 100%;
      padding: 14px;
      background: linear-gradient(135deg, #00d4ff, #0099ff, #00d4ff);
      background-size: 200% 100%;
      animation: buttonGlow 3s ease-in-out infinite;
      color: #000;
      border: none;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.3s ease;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      box-shadow: 0 4px 15px rgba(0, 212, 255, 0.2);
    }

    @keyframes buttonGlow {
      0% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }

    .btn-add:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(0, 212, 255, 0.4);
    }

    .btn-add:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      animation: none;
    }

    .btn-add:active:not(:disabled) {
      transform: translateY(0);
    }

    .meal-item {
      background: rgba(26, 26, 26, 0.8);
      border: 1px solid rgba(68, 68, 68, 0.5);
      border-radius: 12px;
      padding: 16px;
      margin-bottom: 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      transition: all 0.3s ease;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
    }

    .meal-item:hover {
      border-color: rgba(0, 212, 255, 0.3);
      box-shadow: 0 6px 20px rgba(0, 212, 255, 0.15);
      transform: translateY(-2px);
    }

    .meal-info {
      display: flex;
      flex-direction: column;
      gap: 4px;
      flex: 1;
    }

    .meal-name {
      font-size: 14px;
      font-weight: 600;
      color: #e0e0e0;
    }

    .meal-time {
      font-size: 12px;
      color: #757575;
    }

    .meal-right {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .meal-calories {
      font-size: 14px;
      font-weight: 700;
      color: #00d4ff;
      min-width: 60px;
      text-align: right;
    }

    .meal-protein {
      font-size: 12px;
      color: #a0a0a0;
      min-width: 70px;
      text-align: right;
    }

    .btn-delete {
      background: #2a2a2a;
      border: 1px solid #444;
      color: #ff6b6b;
      width: 28px;
      height: 28px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 14px;
      transition: all 0.3s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
    }

    .empty-state {
      text-align: center;
      padding: 40px 20px;
      color: #666;
      font-size: 16px;
    }

    .stats-card {
      background: rgba(26, 26, 26, 0.85);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(0, 212, 255, 0.2);
      border-radius: 16px;
      padding: 24px;
      margin-top: 24px;
      box-shadow: 0 8px 32px rgba(0, 212, 255, 0.1);
    }

    .stats-card h3 {
      margin: 0 0 16px 0;
      font-size: 16px;
      color: #a0a0a0;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
      gap: 12px;
      margin-bottom: 16px;
    }

    .stat-item {
      background: rgba(42, 42, 42, 0.8);
      backdrop-filter: blur(5px);
      padding: 16px;
      border-radius: 12px;
      text-align: center;
      border: 1px solid rgba(68, 68, 68, 0.5);
      transition: all 0.3s ease;
    }

    .stat-item:hover {
      border-color: rgba(0, 212, 255, 0.3);
      box-shadow: 0 4px 12px rgba(0, 212, 255, 0.1);
    }

    .stat-label {
      display: block;
      font-size: 12px;
      color: #a0a0a0;
      margin-bottom: 4px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .stat-value {
      display: block;
      font-size: 18px;
      font-weight: 700;
      color: #00d4ff;
    }

    /* History Card Styles */
    .history-card {
      background: rgba(26, 26, 26, 0.85);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(0, 212, 255, 0.2);
      border-radius: 16px;
      padding: 24px;
      margin-top: 24px;
      box-shadow: 0 8px 32px rgba(0, 212, 255, 0.1);
    }

    .history-card h3 {
      margin: 0 0 16px 0;
      font-size: 16px;
      color: #a0a0a0;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .history-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .history-item {
      background: rgba(42, 42, 42, 0.6);
      border: 1px solid rgba(68, 68, 68, 0.5);
      border-radius: 10px;
      padding: 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      transition: all 0.3s ease;
    }

    .history-item:hover {
      border-color: rgba(0, 212, 255, 0.3);
      background: rgba(42, 42, 42, 0.9);
    }

    .history-date {
      font-weight: 600;
      color: #e0e0e0;
      font-size: 15px;
    }

    .history-stats {
      display: flex;
      gap: 16px;
      align-items: center;
    }

    .history-calories {
      font-weight: 700;
      color: #00d4ff;
    }

    .history-protein {
      color: #a0a0a0;
      font-size: 13px;
    }

    @media (max-width: 480px) {
      .header {
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
      }

      .header-right {
        width: 100%;
        justify-content: flex-end;
      }

      .calorie-display .current {
        font-size: 28px;
      }

      .meal-item, .history-item {
        flex-direction: column;
        align-items: flex-start;
      }

      .meal-right, .history-stats {
        width: 100%;
        justify-content: space-between;
        margin-top: 8px;
      }

      .stats-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }
  `]
})
export class TrackerComponent implements OnInit, OnDestroy {
  mealForm: FormGroup;
  totalCalories = 0;
  meals: MealEntry[] = [];
  userProfile: UserProfile | null = null;
  loading = false;
  
  // NEW ARRAY FOR HISTORY DATA
  historyData: DailyHistory[] = []; 
  
  private subscriptions: Subscription[] = [];

  constructor(
    private fb: FormBuilder,
    private firestore: FirestoreService,
    private authService: AuthService,
    private router: Router
  ) {
    this.mealForm = this.fb.group({
      mealName: ['', Validators.required],
      calories: ['', [Validators.required, Validators.min(1)]],
      protein: ['', [Validators.required, Validators.min(0)]]
    });
  }

  ngOnInit() {
    this.loadUserProfile();
    this.loadTodaysData();
    this.loadHistoryData(); // LOAD HISTORY ON INIT
  }

  ngOnDestroy() {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  async loadUserProfile() {
    try {
      this.userProfile = await this.firestore.getUserProfile();
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  }

  async loadTodaysData() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const entries = await this.firestore.getTodaysEntries(today, tomorrow);
    this.meals = entries.map((e: any) => ({
      id: e.id,
      mealName: e.mealName,
      calories: e.calories,
      protein: e.protein || 0,
      timestamp: e.timestamp.toDate ? e.timestamp.toDate() : new Date(e.timestamp)
    }));

    this.totalCalories = this.meals.reduce((sum, meal) => sum + meal.calories, 0);
  }

  // NEW METHOD TO LOAD AND GROUP HISTORY
  async loadHistoryData() {
    const entries = await this.firestore.getAllEntries();
    const grouped = new Map<string, DailyHistory>();

    entries.forEach((e: any) => {
      const dateObj = e.timestamp.toDate ? e.timestamp.toDate() : new Date(e.timestamp);
      // Format as "Mar 27, 2026"
      const dateStr = dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

      if (!grouped.has(dateStr)) {
        grouped.set(dateStr, { dateStr, calories: 0, protein: 0, timestamp: dateObj.setHours(0,0,0,0) });
      }
      const current = grouped.get(dateStr)!;
      current.calories += Number(e.calories) || 0;
      current.protein += Number(e.protein) || 0;
    });

    // Convert Map to Array and sort by newest dates first
    this.historyData = Array.from(grouped.values()).sort((a, b) => b.timestamp - a.timestamp);
  }

  addMeal() {
    if (this.mealForm.valid) {
      this.loading = true;
      const mealData = {
        mealName: this.mealForm.get('mealName')?.value,
        calories: this.mealForm.get('calories')?.value,
        protein: this.mealForm.get('protein')?.value,
        timestamp: new Date()
      };

      this.firestore.addEntry(mealData).then(() => {
        this.mealForm.reset();
        this.loadTodaysData();
        this.loadHistoryData(); // UPDATE HISTORY AFTER ADDING
        this.loading = false;
      }).catch((error: any) => {
        console.error('Error adding meal:', error);
        this.loading = false;
      });
    }
  }

  deleteMeal(id: string) {
    this.firestore.deleteEntry(id).then(() => {
      this.loadTodaysData();
      this.loadHistoryData(); // UPDATE HISTORY AFTER DELETING
    }).catch((error: any) => {
      console.error('Error deleting meal:', error);
    });
  }

  getRemainingCalories(): number {
    const target = this.userProfile?.targetCalories || 0;
    return target - this.totalCalories;
  }

  getProgressPercentage(): number {
    const target = this.userProfile?.targetCalories || 1;
    return Math.min((this.totalCalories / target) * 100, 100);
  }

  getRemainingText(): string {
    const remaining = this.getRemainingCalories();
    if (remaining > 0) {
      return `Remaining: ${remaining} cal`;
    } else {
      return `Over by: ${Math.abs(remaining)} cal`;
    }
  }

  getGoalDisplayText(): string {
    if (!this.userProfile) return '';

    switch (this.userProfile.goal) {
      case 'bulk':
        return 'Bulking Phase (+500 calories)';
      case 'lose_weight':
        return 'Weight Loss Phase (-500 calories)';
      case 'maintain':
        return 'Maintenance Phase';
      default:
        return '';
    }
  }

  editProfile() {
    this.router.navigate(['/profile']);
  }

  async logout() {
    try {
      await this.authService.logout();
      this.router.navigate(['/login']);
    } catch (error) {
      console.error('Error logging out:', error);
    }
  }
}