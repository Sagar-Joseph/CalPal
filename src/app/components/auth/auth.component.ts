import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { FirestoreService } from '../../firestore.service';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-header">
          <h1>Calories Tracker</h1>
          <p>Track your nutrition journey</p>
        </div>

        <div class="auth-tabs">
          <button
            class="tab-btn"
            [class.active]="isLogin"
            (click)="switchToLogin()">
            Login
          </button>
          <button
            class="tab-btn"
            [class.active]="!isLogin"
            (click)="switchToRegister()">
            Register
          </button>
        </div>

        <form [formGroup]="authForm" (ngSubmit)="onSubmit()" class="auth-form">
          <div class="form-group">
            <label for="email">Email</label>
            <input
              id="email"
              type="email"
              formControlName="email"
              placeholder="Enter your email"
              class="input-field">
          </div>

          <div class="form-group">
            <label for="password">Password</label>
            <input
              id="password"
              type="password"
              formControlName="password"
              placeholder="Enter your password"
              class="input-field">
          </div>

          <button
            type="submit"
            class="btn-primary"
            [disabled]="!authForm.valid || loading">
            {{ loading ? 'Please wait...' : (isLogin ? 'Login' : 'Register') }}
          </button>
        </form>

        <div *ngIf="errorMessage" class="error-message">
          {{ errorMessage }}
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #0f0f0f 0%, #1a1a1a 100%);
      padding: 20px;
    }

    .auth-card {
      background: linear-gradient(135deg, #1a1a1a, #242424);
      border: 1px solid #333;
      border-radius: 12px;
      padding: 32px;
      width: 100%;
      max-width: 400px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.8);
    }

    .auth-header {
      text-align: center;
      margin-bottom: 32px;
    }

    .auth-header h1 {
      margin: 0 0 8px 0;
      font-size: 28px;
      font-weight: 700;
      background: linear-gradient(135deg, #00d4ff, #0099ff);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .auth-header p {
      margin: 0;
      color: #a0a0a0;
      font-size: 14px;
    }

    .auth-tabs {
      display: flex;
      margin-bottom: 24px;
      background: #2a2a2a;
      border-radius: 8px;
      padding: 4px;
    }

    .tab-btn {
      flex: 1;
      padding: 10px;
      border: none;
      background: transparent;
      color: #a0a0a0;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.3s ease;
      font-weight: 500;
    }

    .tab-btn.active {
      background: linear-gradient(135deg, #00d4ff, #0099ff);
      color: #000;
      font-weight: 600;
    }

    .auth-form {
      display: flex;
      flex-direction: column;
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

    .btn-primary {
      padding: 14px;
      background: linear-gradient(135deg, #00d4ff, #0099ff);
      color: #000;
      border: none;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      text-transform: uppercase;
      letter-spacing: 0.5px;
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

    .error-message {
      margin-top: 16px;
      padding: 12px;
      background: rgba(255, 107, 107, 0.1);
      border: 1px solid #ff6b6b;
      border-radius: 6px;
      color: #ff6b6b;
      font-size: 14px;
      text-align: center;
    }
  `]
})
export class AuthComponent {
  isLogin = true;
  authForm: FormGroup;
  loading = false;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private firestore: FirestoreService,
    private router: Router
  ) {
    this.authForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  switchToLogin() {
    this.isLogin = true;
    this.errorMessage = '';
    this.authForm.reset();
  }

  switchToRegister() {
    this.isLogin = false;
    this.errorMessage = '';
    this.authForm.reset();
  }

  async onSubmit() {
    if (this.authForm.valid) {
      this.loading = true;
      this.errorMessage = '';

      try {
        const { email, password } = this.authForm.value;

        if (this.isLogin) {
          await this.authService.login(email, password);
          await this.delay(100); 

          let profileExists = false;
          try {
            const profile = await this.firestore.getUserProfile();
            profileExists = !!profile;
          } catch (profileError) {
            profileExists = false;
          }

          if (profileExists) {
            this.router.navigate(['/tracker']);
          } else {
            this.router.navigate(['/profile']);
          }
        } else {
          await this.authService.register(email, password);
          await this.delay(100); 
          this.router.navigate(['/profile']);
        }
      } catch (error: any) {
        // Fixed syntax structure here. The catch block correctly wraps the errors thrown by the try block.
        console.error("Full Error Object:", error);
        
        this.errorMessage = this.getErrorMessage(error);
        this.loading = false; 
      }
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Completely refactored method to handle modern Firebase error objects
  private getErrorMessage(error: any): string {
    // Extract both potential properties and convert them to a searchable lowercase string
    const errorCode = (error?.code || '').toString().toLowerCase();
    const errorMessageText = (error?.message || '').toString().toLowerCase();
    
    // Combine them to ensure we don't miss the key phrase regardless of where it lives
    const errorString = `${errorCode} ${errorMessageText}`;

    // Use .includes() for substring matching instead of exact switch cases
    if (errorString.includes('auth/invalid-credential') || errorString.includes('auth/invalid-login-credentials')) {
      return 'Invalid email or password.';
    }
    if (errorString.includes('auth/user-not-found')) {
      return 'No account found with this email.';
    }
    if (errorString.includes('auth/wrong-password')) {
      return 'Incorrect password, please try again.';
    }
    if (errorString.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists.';
    }
    if (errorString.includes('auth/weak-password')) {
      return 'Password must be at least 6 characters.';
    }
    if (errorString.includes('auth/invalid-email')) {
      return 'Please enter a valid, properly formatted email address.';
    }
    if (errorString.includes('auth/too-many-requests')) {
      return 'Too many failed login attempts. Please try again later.';
    }

    // Fallback for completely unknown errors
    return 'An error occurred. Please try again.';
  }
}