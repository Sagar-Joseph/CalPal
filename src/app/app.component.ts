import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { Router } from '@angular/router';
import { AuthService } from './services/auth.service';
import { FirestoreService } from './firestore.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet],
  template: `
    <div class="app-container">
      <router-outlet></router-outlet>
    </div>
  `,
  styles: [`
    .app-container {
      min-height: 100vh;
      background: linear-gradient(135deg, #0f0f0f 0%, #1a1a1a 100%);
      color: #e0e0e0;
    }
  `]
})
export class AppComponent implements OnInit {
  constructor(
    private authService: AuthService,
    private firestore: FirestoreService,
    private router: Router
  ) {}

  async ngOnInit() {
    // Handle initial routing based on auth and profile status
    await this.handleInitialRouting();
  }

  private async handleInitialRouting() {
    const isAuthenticated = this.authService.isAuthenticated();

    if (!isAuthenticated) {
      this.router.navigate(['/login']);
      return;
    }

    let profileExists = false;
    try {
      const profile = await this.firestore.getUserProfile();
      profileExists = !!profile;
    } catch {
      profileExists = false;
    }

    if (!profileExists) {
      this.router.navigate(['/profile']);
    } else {
      this.router.navigate(['/tracker']);
    }
  }
}