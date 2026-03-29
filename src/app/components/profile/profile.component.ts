import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { FirestoreService } from '../../firestore.service';

interface UserProfile {
  name: string;
  age: number;
  height: number; // in cm
  weight: number; // in kg
  goal: 'bulk' | 'lose_weight' | 'maintain';
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="profile-container">
      <div class="profile-card">
        <div class="profile-header">
          <h1>Complete Your Profile</h1>
          <p>Help us personalize your calorie tracking experience</p>
        </div>

        <form [formGroup]="profileForm" (ngSubmit)="onSubmit()" class="profile-form">
          <div class="form-group">
            <label for="name">Full Name</label>
            <input
              id="name"
              type="text"
              formControlName="name"
              placeholder="Enter your full name"
              class="input-field">
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="age">Age</label>
              <input
                id="age"
                type="number"
                formControlName="age"
                placeholder="25"
                min="15"
                max="100"
                class="input-field">
            </div>

            <div class="form-group">
              <label for="height">Height (cm)</label>
              <input
                id="height"
                type="number"
                formControlName="height"
                placeholder="175"
                min="120"
                max="250"
                class="input-field">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="weight">Weight (kg)</label>
              <input
                id="weight"
                type="number"
                formControlName="weight"
                placeholder="70"
                min="30"
                max="300"
                class="input-field">
            </div>

            <div class="form-group">
              <label for="activityLevel">Activity Level</label>
              <select formControlName="activityLevel" class="input-field">
                <option value="sedentary">Sedentary (little/no exercise)</option>
                <option value="light">Light (light exercise 1-3 days/week)</option>
                <option value="moderate">Moderate (moderate exercise 3-5 days/week)</option>
                <option value="active">Active (hard exercise 6-7 days/week)</option>
                <option value="very_active">Very Active (very hard exercise & physical job)</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label>Goal</label>
            <div class="goal-options">
              <div
                class="goal-option"
                [class.selected]="profileForm.get('goal')?.value === 'bulk'"
                (click)="selectGoal('bulk')">
                <div class="goal-icon">💪</div>
                <div class="goal-text">
                  <h3>Bulk</h3>
                  <p>Gain muscle mass</p>
                </div>
              </div>

              <div
                class="goal-option"
                [class.selected]="profileForm.get('goal')?.value === 'lose_weight'"
                (click)="selectGoal('lose_weight')">
                <div class="goal-icon">⚖️</div>
                <div class="goal-text">
                  <h3>Lose Weight</h3>
                  <p>Reduce body fat</p>
                </div>
              </div>

              <div
                class="goal-option"
                [class.selected]="profileForm.get('goal')?.value === 'maintain'"
                (click)="selectGoal('maintain')">
                <div class="goal-icon">🎯</div>
                <div class="goal-text">
                  <h3>Maintain</h3>
                  <p>Keep current weight</p>
                </div>
              </div>
            </div>
          </div>

          <div *ngIf="calculatedTDEE" class="tdee-display">
            <h3>Your Estimated Daily Calories</h3>
            <div class="tdee-card">
              <div class="tdee-item">
                <span class="tdee-label">Maintenance (TDEE)</span>
                <span class="tdee-value">{{ calculatedTDEE }}</span>
              </div>
              <div class="tdee-item">
                <span class="tdee-label">Target ({{ getGoalText() }})</span>
                <span class="tdee-value">{{ calculatedTarget }}</span>
              </div>
            </div>
          </div>

          <button
            type="submit"
            class="btn-primary"
            [disabled]="!profileForm.valid || loading">
            {{ loading ? 'Saving...' : 'Complete Profile' }}
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .profile-container {
      min-height: 100vh;
      background: linear-gradient(135deg, #0f0f0f 0%, #1a1a1a 100%);
      padding: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .profile-card {
      background: linear-gradient(135deg, #1a1a1a, #242424);
      border: 1px solid #333;
      border-radius: 12px;
      padding: 32px;
      width: 100%;
      max-width: 600px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.8);
    }

    .profile-header {
      text-align: center;
      margin-bottom: 32px;
    }

    .profile-header h1 {
      margin: 0 0 8px 0;
      font-size: 28px;
      font-weight: 700;
      background: linear-gradient(135deg, #00d4ff, #0099ff);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .profile-header p {
      margin: 0;
      color: #a0a0a0;
      font-size: 14px;
    }

    .profile-form {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .form-group label {
      font-size: 14px;
      font-weight: 500;
      color: #e0e0e0;
    }

    .input-field {
      padding: 12px 14px;
      background: #2a2a2a;
      border: 1px solid #444;
      border-radius: 8px;
      color: #e0e0e0;
      font-size: 14px;
      transition: all 0.3s ease;
    }

    .input-field:focus {
      outline: none;
      border-color: #00d4ff;
      box-shadow: 0 0 8px rgba(0, 212, 255, 0.2);
      background: #333;
    }

    .input-field::placeholder {
      color: #666;
    }

    .goal-options {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 12px;
      margin-top: 8px;
    }

    .goal-option {
      background: #2a2a2a;
      border: 2px solid #444;
      border-radius: 8px;
      padding: 16px;
      cursor: pointer;
      transition: all 0.3s ease;
      text-align: center;
    }

    .goal-option:hover {
      border-color: #00d4ff;
      background: #333;
    }

    .goal-option.selected {
      border-color: #00d4ff;
      background: linear-gradient(135deg, rgba(0, 212, 255, 0.1), rgba(0, 153, 255, 0.1));
      box-shadow: 0 0 12px rgba(0, 212, 255, 0.2);
    }

    .goal-icon {
      font-size: 24px;
      margin-bottom: 8px;
    }

    .goal-text h3 {
      margin: 0 0 4px 0;
      font-size: 16px;
      font-weight: 600;
      color: #e0e0e0;
    }

    .goal-text p {
      margin: 0;
      font-size: 12px;
      color: #a0a0a0;
    }

    .tdee-display {
      margin-top: 24px;
      padding: 20px;
      background: linear-gradient(135deg, #2a2a2a, #333);
      border-radius: 8px;
      border: 1px solid #444;
    }

    .tdee-display h3 {
      margin: 0 0 16px 0;
      font-size: 18px;
      color: #00d4ff;
      text-align: center;
    }

    .tdee-card {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .tdee-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px;
      background: #1a1a1a;
      border-radius: 6px;
      border: 1px solid #333;
    }

    .tdee-label {
      font-size: 14px;
      color: #a0a0a0;
    }

    .tdee-value {
      font-size: 18px;
      font-weight: 700;
      color: #00d4ff;
    }

    .btn-primary {
      padding: 16px;
      background: linear-gradient(135deg, #00d4ff, #0099ff);
      color: #000;
      border: none;
      border-radius: 8px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-top: 16px;
    }

    .btn-primary:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 8px 16px rgba(0, 212, 255, 0.3);
    }

    .btn-primary:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      transform: none;
    }

    @media (max-width: 768px) {
      .form-row {
        grid-template-columns: 1fr;
      }

      .goal-options {
        grid-template-columns: 1fr;
      }

      .profile-card {
        padding: 24px;
      }
    }
  `]
})
export class ProfileComponent implements OnInit {
  profileForm: FormGroup;
  loading = false;
  calculatedTDEE = 0;
  calculatedTarget = 0;

  constructor(
    private fb: FormBuilder,
    private firestore: FirestoreService,
    private router: Router
  ) {
    this.profileForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      age: ['', [Validators.required, Validators.min(15), Validators.max(100)]],
      height: ['', [Validators.required, Validators.min(120), Validators.max(250)]],
      weight: ['', [Validators.required, Validators.min(30), Validators.max(300)]],
      goal: ['bulk', Validators.required],
      activityLevel: ['moderate', Validators.required]
    });
  }

  ngOnInit() {
    this.profileForm.valueChanges.subscribe(() => {
      this.calculateCalories();
    });
  }

  selectGoal(goal: 'bulk' | 'lose_weight' | 'maintain') {
    this.profileForm.patchValue({ goal });
  }

  calculateCalories() {
    const formValue = this.profileForm.value;
    if (formValue.age && formValue.height && formValue.weight && formValue.activityLevel) {
      // Mifflin-St Jeor Equation for BMR
      const bmr = (10 * formValue.weight) + (6.25 * formValue.height) - (5 * formValue.age) + 5;

      // Activity multipliers
      const activityMultipliers = {
        sedentary: 1.2,
        light: 1.375,
        moderate: 1.55,
        active: 1.725,
        very_active: 1.9
      };

      this.calculatedTDEE = Math.round(bmr * activityMultipliers[formValue.activityLevel as keyof typeof activityMultipliers]);

      // Calculate target based on goal
      switch (formValue.goal) {
        case 'bulk':
          this.calculatedTarget = this.calculatedTDEE + 500;
          break;
        case 'lose_weight':
          this.calculatedTarget = this.calculatedTDEE - 500;
          break;
        case 'maintain':
          this.calculatedTarget = this.calculatedTDEE;
          break;
      }
    }
  }

  getGoalText(): string {
    const goal = this.profileForm.get('goal')?.value;
    switch (goal) {
      case 'bulk': return 'Bulking (+500)';
      case 'lose_weight': return 'Weight Loss (-500)';
      case 'maintain': return 'Maintenance';
      default: return '';
    }
  }

  async onSubmit() {
    if (this.profileForm.valid) {
      this.loading = true;

      try {
        const profileData = {
          ...this.profileForm.value,
          tdee: this.calculatedTDEE,
          targetCalories: this.calculatedTarget,
          createdAt: new Date()
        };

        await this.firestore.saveUserProfile(profileData);
        this.router.navigate(['/tracker']);
      } catch (error) {
        console.error('Error saving profile:', error);
      } finally {
        this.loading = false;
      }
    }
  }
}