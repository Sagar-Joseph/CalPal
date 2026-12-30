import { CALPAL_AUTH } from '../firebase-config';
import { Injectable, Inject } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Auth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';

export interface User {
  uid: string;
  displayName: string;
  mode: 'cloud' | 'demo' | 'personal';
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private userSubject = new BehaviorSubject<User | null>(null);
  readonly user$ = this.userSubject.asObservable();
  private ready: Promise<void>;
  private demoCounter = 0;

  constructor(@Inject(CALPAL_AUTH) private readonly auth: Auth | null) {
    this.ready = auth ? new Promise<void>(resolve => {
      onAuthStateChanged(auth, firebaseUser => {
        // A signed-out Firebase callback must not replace an intentional demo.
        if (firebaseUser || !['demo','personal'].includes(this.userSubject.value?.mode || '')) {
          this.userSubject.next(firebaseUser ? this.cloudUser(firebaseUser) : null);
        }
        resolve();
      }, () => {
        this.userSubject.next(null);
        resolve();
      });
    }) : Promise.resolve();
  }

  whenReady(): Promise<void> { return this.ready; }
  isFirebaseMode(): boolean { return this.auth !== null; }
  getCurrentUser(): User | null { return this.userSubject.value; }
  isAuthenticated(): boolean { return this.getCurrentUser() !== null; }
  isDemo(): boolean { return this.getCurrentUser()?.mode === 'demo'; }
  isPersonal(): boolean { return this.getCurrentUser()?.mode === 'personal'; }
  // Personal health information stays on a dedicated local origin. Public
  // shared-origin GitHub Pages deployments offer the sample demo only.
  personalAvailable(): boolean {
    return ['127.0.0.1','localhost','[::1]'].includes(globalThis.location.hostname);
  }
  async startPersonal(): Promise<void> {
    if (!this.personalAvailable()) throw new Error('Use the local CalPal installation for personal tracking.');
    await this.whenReady();
    if (this.auth?.currentUser) await signOut(this.auth);
    // Check browser storage availability without overwriting any personal data.
    void localStorage.getItem('calpal-personal-v1');
    this.userSubject.next({uid:'personal',displayName:'Personal',mode:'personal'});
  }

  private cloudUser(user: FirebaseUser): User {
    return { uid: user.uid, displayName: user.displayName || 'Member', mode: 'cloud' };
  }

  async startDemo(): Promise<void> {
    await this.whenReady();
    if (this.auth?.currentUser) await signOut(this.auth);
    this.userSubject.next({ uid: 'demo-' + (++this.demoCounter), displayName: 'Demo', mode: 'demo' });
  }

  async login(email: string, password: string): Promise<void> {
    if (!this.auth) throw new Error('Cloud login is not configured.');
    await this.whenReady();
    const result = await signInWithEmailAndPassword(this.auth, email, password);
    this.userSubject.next(this.cloudUser(result.user));
  }

  async register(email: string, password: string): Promise<void> {
    if (!this.auth) throw new Error('Cloud login is not configured.');
    await this.whenReady();
    const result = await createUserWithEmailAndPassword(this.auth, email, password);
    this.userSubject.next(this.cloudUser(result.user));
  }

  async logout(): Promise<void> {
    if (this.getCurrentUser()?.mode === 'cloud' && this.auth) await signOut(this.auth);
    this.userSubject.next(null);
  }
}
