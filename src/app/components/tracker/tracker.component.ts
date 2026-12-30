import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { FirestoreService } from '../../firestore.service';
import { AuthService } from '../../services/auth.service';

import { localDateKey, dateForMeal, weeklySummary, parsePersonalRecord } from '../../personal-store';
import { MealEntry, UserProfile, dailyTotals } from '../../nutrition';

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
          <p class="brand">CALPAL / NUTRITION</p>
          <h1>Hi, {{ userProfile?.name || 'User' }}! 👋</h1>
          <p class="goal-text">{{ getGoalDisplayText() }}</p>
        </div>
        <div class="header-right">
          <button class="btn-secondary" (click)="logout()">{{ demoMode ? 'Exit demo' : personalMode ? 'Close tracker' : 'Logout' }}</button>
        </div>
      </header>

      <p class="demo-banner" *ngIf="demoMode">DEMO MODE • Sample data only. Entries reset when you exit or reload.</p>
      <p class="personal-banner" *ngIf="personalMode">PERSONAL TRACKER • Saved on this device. Close and reopen any time.</p>
      <p *ngIf="errorMessage" class="error-banner" role="alert">{{ errorMessage }} <button class="btn-secondary" (click)="refresh()">Retry</button></p>
      <div class="summary-card">
        <div class="progress-section">
          <div class="day-picker">
            <h2>{{ selectedDate === todayKey ? "Today's Intake" : "Daily intake" }}</h2>
            <label>Date <input type="date" [value]="selectedDate" [max]="todayKey" (change)="selectDate($event)" aria-label="Meal date filter"></label>
          </div>
          <div class="calorie-display">
            <span class="current">{{ totalCalories }}</span>
            <span class="separator">/</span>
            <span class="goal">{{ userProfile?.targetCalories || 0 }}</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" [style.width.%]="getProgressPercentage()"></div>
          </div>
          <p class="protein-total">{{ totalProtein | number:'1.0-1' }} g protein logged {{ selectedDate === todayKey ? "today" : "on this day" }}</p>
          <p class="remaining-text" [ngClass]="getRemainingCalories() > 0 ? 'surplus' : 'deficit'">
            {{ getRemainingText() }}
          </p>
        </div>
      </div>

      <div class="form-section">
        <form [formGroup]="mealForm" (ngSubmit)="addMeal()">
          <div class="form-group">
            <input
              type="text" aria-label="Meal name" maxlength="100"
              formControlName="mealName"
              placeholder="What did you eat?"
              class="input-field"
            >
          </div>
          <div class="form-group">
            <input
              type="number" aria-label="Calories" max="15000"
              formControlName="calories"
              placeholder="Calories"
              min="1"
              class="input-field"
            >
          </div>
          <div class="form-group">
            <input
              type="number" aria-label="Protein in grams" max="1000" step="0.1"
              formControlName="protein"
              placeholder="Protein (g)"
              min="0"
              class="input-field"
            >
          </div>
          <button type="submit" class="btn-add" [disabled]="!mealForm.valid || loading || !userProfile">
            {{ loading ? 'Saving...' : editingMealId ? 'Save changes' : 'Quick Add' }}
          </button>
          <button *ngIf="editingMealId" type="button" class="btn-secondary" (click)="cancelEdit()">Cancel edit</button>
        </form>
      </div>

      <div class="meals-list" *ngIf="meals.length > 0">
        <h3>{{ selectedDate === todayKey ? "Today's meals" : 'Meals on this day' }}</h3>
        <div class="meal-item" *ngFor="let meal of meals; let i = index">
          <div class="meal-info">
            <span class="meal-name">{{ meal.mealName }}</span>
            <span class="meal-time">{{ meal.timestamp | date:'short' }}</span>
          </div>
          <div class="meal-right">
            <span class="meal-calories">{{ meal.calories }} cal</span>
            <span class="meal-protein">{{ meal.protein }}g protein</span>
            <button *ngIf="personalMode" class="btn-secondary" type="button" [disabled]="loading" [attr.aria-label]="'Edit ' + meal.mealName" (click)="editMeal(meal)">Edit</button>
            <button class="btn-delete" [disabled]="loading" [attr.aria-label]="'Delete ' + meal.mealName" (click)="deleteMeal(meal.id)">✕</button>
          </div>
        </div>
      </div>

      <div *ngIf="meals.length === 0" class="empty-state">
        <p>No meals logged on this day. Add a meal when you're ready.</p>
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
            <span class="stat-label">Estimated TDEE</span>
            <span class="stat-value">{{ userProfile.tdee }}</span>
          </div>
        </div>
        <p class="estimate-note">Estimates are educational. A personal target can be set in your profile; goals are not automatic dietary prescriptions.</p>
        <button class="btn-secondary" (click)="editProfile()">Edit Profile</button>
      </div>

      <div class="history-card weekly-card">
        <h3>Last 7 days</h3>
        <p class="estimate-note">{{ week.loggedDays }} of 7 days with entries. Averages include logged days only; a day without entries is not a zero-calorie day.</p>
        <div class="stats-grid">
          <div class="stat-item"><span class="stat-label">Avg calories / logged day</span><span class="stat-value">{{ week.loggedDays ? week.averageCalories : '—' }}</span></div>
          <div class="stat-item"><span class="stat-label">Avg protein / logged day</span><span class="stat-value">{{ week.loggedDays ? week.averageProtein + 'g' : '—' }}</span></div>
        </div>
        <div class="week-rows">
          <div class="week-row" *ngFor="let day of week.days">
            <span>{{ day.label }}</span>
            <div class="week-track"><div [style.width.%]="weekBar(day.calories)"></div></div>
            <span>{{ day.count ? (day.calories | number:'1.0-1') + ' cal' : 'No entries' }}</span>
          </div>
        </div>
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
      <section *ngIf="personalMode" class="stats-card">
        <h3>Your data</h3>
        <p class="estimate-note">Saved in this browser profile, without separate encryption. Anyone with access to this browser profile or device may be able to read it. Clearing browser site data or switching devices can remove access; export a backup regularly.</p>
        <div class="data-buttons">
          <button class="btn-secondary" type="button" (click)="exportBackup()">Export backup (JSON)</button>
          <label class="btn-secondary import-label">Import backup <input type="file" accept=".json,application/json" (change)="importBackup($event)" aria-label="Import backup JSON"></label>
          <button class="btn-secondary danger" type="button" (click)="clearPersonal()">Delete all personal data</button>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .app-container { max-width: 920px; margin: 0 auto; }
    .personal-banner { color:#a0e3c9;border:1px solid #396f61;padding:12px;border-radius:8px;font-size:13px; }
    .day-picker { display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap; }
    .day-picker label { color:#b4bec8;font-size:13px;display:flex;align-items:center;gap:8px; }
    .day-picker input { color:#e0e0e0;background:#292929;border:1px solid #555;border-radius:6px;padding:7px;color-scheme:dark; }
    .week-rows { display:grid;gap:10px;margin-top:20px; }
    .week-row { display:grid;grid-template-columns:78px 1fr 95px;align-items:center;gap:10px;font-size:13px; }
    .week-row span:last-child { text-align:right;color:#b4bec8; }
    .week-track { height:8px;background:#333;border-radius:6px;overflow:hidden; }
    .week-track div { height:100%;background:#00c9f5;border-radius:6px; }
    .data-buttons { display:flex;gap:10px;flex-wrap:wrap; }
    .import-label { position:relative;cursor:pointer;display:inline-block; }
    .import-label input { opacity:0;position:absolute;inset:0;width:100%;cursor:pointer; }
    .import-label:focus-within { outline:2px solid #00d4ff; }
    .danger { color:#ffb2a6; }
    .brand { color:#b5cad5; font-size:11px; letter-spacing:.15em; font-weight:700; margin:0 0 8px; }
    .demo-banner { color: #8ddeff; padding: 12px; border: 1px solid #38627b; border-radius: 8px; font-size: 13px; margin-bottom: 16px; }
    .error-banner { color: #ffc0b8; padding: 12px; border: 1px solid #9b5353; border-radius: 8px; margin-bottom: 16px; }
    .protein-total { color: #8ddeff; font-size: 14px; }
    .estimate-note { color:#b2bcc7; font-size:13px; line-height:1.5; }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }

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
export class TrackerComponent implements OnInit {
  mealForm: FormGroup;
  totalCalories = 0;
  totalProtein = 0;
  meals: MealEntry[] = [];
  historyData: DailyHistory[] = [];
  userProfile: UserProfile | null = null;
  loading = false;
  errorMessage = '';
  todayKey = localDateKey(new Date());
  selectedDate = this.todayKey;
  editingMealId: string | null = null;
  private entries: MealEntry[] = [];
  week = weeklySummary([]);
  get personalMode(): boolean { return this.authService.isPersonal(); }
  get demoMode(): boolean { return this.authService.isDemo(); }

  constructor(private fb: FormBuilder, private firestore: FirestoreService,
    private authService: AuthService, private router: Router, private cdr: ChangeDetectorRef) {
    this.mealForm = this.fb.group({
      mealName: ['', [Validators.required, Validators.maxLength(100)]],
      calories: [null, [Validators.required, Validators.min(1), Validators.max(15000)]],
      protein: [null, [Validators.required, Validators.min(0), Validators.max(1000)]]
    });
  }

  ngOnInit() { void this.refresh(); }

  async refresh() {
    this.errorMessage = '';
    try {
      const profile = await this.firestore.getUserProfile();
      if (!profile) { await this.router.navigate(['/profile']); return; }
      this.userProfile = profile;
      await this.loadEntries();
    } catch { this.errorMessage = 'Could not load your data. Check your connection and retry.'; }
    finally { this.cdr.markForCheck(); }
  }

  private async loadEntries() {
    this.entries = await this.firestore.getAllEntries();
    this.todayKey = localDateKey(new Date());
    this.filterDay();
    this.week = weeklySummary(this.entries);
    const grouped = new Map<number, DailyHistory>();
    for (const meal of this.entries) {
      const day = new Date(meal.timestamp); day.setHours(0,0,0,0);
      const key = day.getTime();
      const row = grouped.get(key) || {timestamp:key,calories:0,protein:0,
        dateStr:day.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})};
      row.calories += meal.calories; row.protein += meal.protein; grouped.set(key,row);
    }
    this.historyData = [...grouped.values()].sort((a,b)=>b.timestamp-a.timestamp);
  }
  selectDate(event: Event) {
    const value=(event.target as HTMLInputElement).value;
    try { dateForMeal(value); this.selectedDate=value; this.cancelEdit(); this.filterDay(); }
    catch { this.errorMessage='Choose today or a valid past date.'; }
  }
  private filterDay() {
    this.meals=this.entries.filter(meal=>localDateKey(meal.timestamp)===this.selectedDate);
    const totals=dailyTotals(this.meals);this.totalCalories=totals.calories;this.totalProtein=totals.protein;
  }
  weekBar(calories: number): number {
    return 100*calories/Math.max(1,...this.week.days.map(day=>day.calories));
  }
  editMeal(meal: MealEntry) {
    this.editingMealId=meal.id;
    this.mealForm.patchValue({mealName:meal.mealName,calories:meal.calories,protein:meal.protein});
  }
  cancelEdit() { this.editingMealId=null;this.mealForm.reset(); }

  async addMeal() {
    if (this.mealForm.invalid || this.loading || !this.userProfile) return;
    this.loading=true;this.errorMessage='';
    try {
      const old=this.entries.find(meal=>meal.id===this.editingMealId);
      const input={...this.mealForm.value,timestamp:old?.timestamp ?? dateForMeal(this.selectedDate)};
      if (this.personalMode && this.editingMealId) await this.firestore.updatePersonalEntry(this.editingMealId,input);
      else await this.firestore.addEntry(input);
      this.cancelEdit();
      try { await this.loadEntries(); }
      catch {this.errorMessage='Meal saved, but refreshing the list failed. Retry to reload.';}
    } catch {this.errorMessage='Meal could not be saved. Check the fields or available storage.';}
    finally {this.loading=false;this.cdr.markForCheck();}
  }
  async deleteMeal(id: string) {
    if (this.loading) return;
    this.loading=true;this.errorMessage='';
    try {
      await this.firestore.deleteEntry(id);
      if(this.editingMealId===id) this.cancelEdit();
      try {await this.loadEntries();}
      catch {this.errorMessage='Meal deleted, but refreshing the list failed. Retry to reload.';}
    } catch {this.errorMessage='Meal could not be deleted. Please retry.';}
    finally {this.loading=false;this.cdr.markForCheck();}
  }
  exportBackup() {
    try {
      const blob=new Blob([this.firestore.personalBackup()],{type:'application/json'});
      const url=URL.createObjectURL(blob), anchor=document.createElement('a');
      anchor.href=url;anchor.download='calpal-backup-'+localDateKey(new Date())+'.json';
      anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    } catch {this.errorMessage='Unable to export your data.';}
  }
  async importBackup(event: Event) {
    const input=event.target as HTMLInputElement, file=input.files?.[0];
    if(!file) return;
    try {
      if(file.size>10_000_000) throw new Error('Backup is too large.');
      const raw=await file.text();parsePersonalRecord(raw);
      if(!window.confirm('Replace your personal CalPal data with this backup? Export your current data first if you need it.')) return;
      this.firestore.restorePersonalBackup(raw);this.cancelEdit();await this.refresh();
    } catch {this.errorMessage='Could not import backup. Existing data was not intentionally replaced.';}
    finally {input.value='';this.cdr.markForCheck();}
  }
  async clearPersonal() {
    if(!window.confirm('Permanently delete your local CalPal profile and all meals? This cannot be undone without a backup.')) return;
    try {this.firestore.clearPersonalData();await this.authService.logout();await this.router.navigate(['/login']);}
    catch {this.errorMessage='Unable to delete data. Please retry.';this.cdr.markForCheck();}
  }

  getRemainingCalories(): number { return (this.userProfile?.targetCalories || 0) - this.totalCalories; }
  getProgressPercentage(): number { return Math.max(0, Math.min((this.totalCalories / (this.userProfile?.targetCalories || 1)) * 100, 100)); }
  getRemainingText(): string {
    if (!this.userProfile) return 'Loading target…';
    const remaining = this.getRemainingCalories();
    return remaining > 0 ? 'Remaining: ' + Math.round(remaining) + ' cal' : remaining < 0 ? 'Over by: ' + Math.round(-remaining) + ' cal' : 'Target reached';
  }
  getGoalDisplayText(): string {
    const goal = this.userProfile?.goal;
    return goal === 'bulk' ? 'Gain muscle • personal target' : goal === 'lose_weight' ? 'Weight management • personal target' : goal === 'maintain' ? 'Maintenance' : '';
  }
  editProfile() { void this.router.navigate(['/profile']); }
  async logout() {
    try { await this.authService.logout(); await this.router.navigate(['/login']); }
    catch { this.errorMessage = 'Unable to sign out. Please retry.'; this.cdr.markForCheck(); }
  }
}
