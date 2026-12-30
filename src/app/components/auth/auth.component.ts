import { ChangeDetectorRef, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { parsePersonalRecord } from '../../personal-store';
import { FirestoreService } from '../../firestore.service';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-header">
          <h1>CalPal</h1>
          <p>Track calories and protein, one meal at a time.</p>
        </div>

        <div class="auth-tabs" *ngIf="cloudEnabled">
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

        <form *ngIf="cloudEnabled" [formGroup]="authForm" (ngSubmit)="onSubmit()" class="auth-form">
          <div class="form-group">
            <label for="email">Email</label>
            <input
              id="email"
              type="email" autocomplete="email"
              formControlName="email"
              placeholder="Enter your email"
              class="input-field">
          </div>

          <div class="form-group">
            <label for="password">Password</label>
            <input
              id="password"
              type="password" [attr.autocomplete]="isLogin ? 'current-password' : 'new-password'"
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

        <div class="demo-panel" *ngIf="personalAvailable">
          <button class="btn-primary" type="button" (click)="startPersonal()" [disabled]="loading">Open personal tracker</button>
          <label class="restore-link">Restore a JSON backup <input type="file" accept=".json,application/json" (change)="restoreBackup($event)" aria-label="Restore personal backup"></label>
          <p>Use CalPal for your own meals. Your profile and history stay in this browser on this device. No account or upload. Data is not separately encrypted; use a trusted private computer and make backups.</p>
        </div>
        <div class="demo-panel">
          <button class="btn-primary" type="button" (click)="startDemo()" [disabled]="loading">Try sample demo</button>
          <p>Demo uses sample profile data and keeps entries only in this page session. No account, uploads or real personal information needed. Data resets when you leave or reload.</p>
          <p *ngIf="!personalAvailable">Personal mode is available in the local CalPal installation. This public preview uses sample data only.</p>
        </div>
        <div *ngIf="errorMessage" class="error-message" role="alert">
          {{ errorMessage }}
        </div>
      </div>
    </div>
  `,
  styles: [`
    .restore-link { display:block; color:#8ddeff; font-size:13px; margin-top:12px; } .restore-link input { display:block; color:#dce5ec; margin-top:6px; max-width:100%; } .demo-panel { margin-top: 20px; } .demo-panel p { color: #b4bec8; font-size: 13px; line-height: 1.55; }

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
  get cloudEnabled(): boolean { return this.authService.isFirebaseMode(); }
  get personalAvailable(): boolean { return this.authService.personalAvailable(); }

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private firestore: FirestoreService,
    private router: Router, private cdr: ChangeDetectorRef
  ) {
    this.authForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  switchToLogin() { this.isLogin = true; this.errorMessage = ''; this.authForm.reset(); }
  switchToRegister() { this.isLogin = false; this.errorMessage = ''; this.authForm.reset(); }

  async startPersonal() {
    if (this.loading) return;
    this.loading = true; this.errorMessage = '';
    try {
      await this.authService.startPersonal();
      await this.router.navigate(['/tracker']);
    } catch { this.errorMessage = 'Personal storage is unavailable. Try a normal private-device browser window.'; }
    finally { this.loading = false; this.cdr.markForCheck(); }
  }

  async restoreBackup(event: Event) {
    const input=event.target as HTMLInputElement, file=input.files?.[0];
    if(!file || this.loading) return;
    this.loading=true;this.errorMessage='';
    try {
      if(file.size>10_000_000) throw new Error('Backup too large');
      const raw=await file.text();parsePersonalRecord(raw);
      if(!window.confirm('Restore this backup and replace any current personal CalPal data?')) return;
      await this.authService.startPersonal();
      this.firestore.restorePersonalBackup(raw);
      await this.router.navigate(['/tracker']);
    } catch {this.errorMessage='Backup could not be restored. Check that it is a CalPal JSON backup.';}
    finally {input.value='';this.loading=false;this.cdr.markForCheck();}
  }

  async startDemo() {
    if (this.loading) return;
    this.loading = true;
    this.errorMessage = '';
    try {
      await this.authService.startDemo();
      await this.firestore.saveUserProfile({
        name: 'Demo athlete', age: 25, height: 175, weight: 70,
        estimateSex: 'male', activityLevel: 'moderate', goal: 'maintain'
      });
      await this.firestore.addEntry({ mealName: 'Sample breakfast', calories: 450, protein: 24, timestamp: new Date() });
      await this.firestore.addEntry({ mealName: 'Sample lunch', calories: 620, protein: 32, timestamp: new Date() });
      await this.router.navigate(['/tracker']);
    } catch { this.errorMessage = 'Unable to start demo. Try again.'; }
    finally { this.loading = false; this.cdr.markForCheck(); }
  }

  async onSubmit() {
    if (!this.cloudEnabled || this.authForm.invalid || this.loading) return;
    this.loading = true;
    this.errorMessage = '';
    try {
      const {email, password} = this.authForm.value;
      if (this.isLogin) await this.authService.login(email, password);
      else await this.authService.register(email, password);
      this.authForm.reset();
      const profile = await this.firestore.getUserProfile();
      await this.router.navigate([profile ? '/tracker' : '/profile']);
    } catch (error: unknown) {
      const code = (error as {code?: string})?.code || '';
      if (code.includes('too-many-requests')) this.errorMessage = 'Too many attempts. Try again later.';
      else if (code.includes('network-request-failed')) this.errorMessage = 'Network unavailable. No local account was created.';
      else if (code.includes('weak-password')) this.errorMessage = 'Choose a stronger password.';
      else if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) this.errorMessage = 'Invalid email or password.';
      else this.errorMessage = 'Could not sign in or load your profile. Check the connection and try again.';
    } finally { this.loading = false; this.cdr.markForCheck(); }
  }
}
