import { Injectable, Optional } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Auth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, User as FirebaseUser } from '@angular/fire/auth';
import { Firestore, doc, setDoc, getDoc } from '@angular/fire/firestore';


@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private userSubject = new BehaviorSubject<User | null>(null);
  public user$ = this.userSubject.asObservable();

  private readonly currentUserKey = 'calories_tracker_user';
  private readonly usersDbKey = 'calories_tracker_users';
  private isFirebaseAvailable = false;

  constructor(
    @Optional() private auth: Auth | null,
    @Optional() private firestore: Firestore | null
  ) {
    this.checkFirebaseAvailability();
    this.initAuthState();
  }

  private checkFirebaseAvailability() {
    try {
      this.isFirebaseAvailable = !!(this.auth && this.firestore);
      console.log('Firebase available:', this.isFirebaseAvailable);
    } catch (error) {
      this.isFirebaseAvailable = false;
      console.warn('Firebase not available, using local mode');
    }
  }

  private initAuthState() {
    if (this.isFirebaseAvailable && this.auth) {
      onAuthStateChanged(this.auth, (firebaseUser) => {
        if (firebaseUser) {
          const user: User = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User'
          };
          this.userSubject.next(user);
          localStorage.setItem(this.currentUserKey, JSON.stringify(user));
        } else {
          this.userSubject.next(null);
          localStorage.removeItem(this.currentUserKey);
        }
      });
    } else {
      this.initLocalMode();
    }
  }

  private initLocalMode() {
    const storedUser = localStorage.getItem(this.currentUserKey);
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        this.userSubject.next(user);
      } catch (error) {
        console.error('Error parsing stored user:', error);
      }
    }
  }

  private getStoredUsers(): Record<string, { uid: string; passwordHash: string; displayName: string }> {
    const users = localStorage.getItem(this.usersDbKey);
    if (!users) {
      return {};
    }

    try {
      return JSON.parse(users);
    } catch (error) {
      console.warn('Failed to parse stored users DB, resetting.');
      localStorage.removeItem(this.usersDbKey);
      return {};
    }
  }

  private saveStoredUsers(users: Record<string, { uid: string; passwordHash: string; displayName: string }>) {
    localStorage.setItem(this.usersDbKey, JSON.stringify(users));
  }

  private hashPassword(password: string): string {
    return btoa(password);
  }

  async login(email: string, password: string): Promise<void> {
    if (this.isFirebaseAvailable && this.auth) {
      try {
        const result = await signInWithEmailAndPassword(this.auth, email, password);
        // Firebase auth state listener will handle userSubject update
        console.log('Firebase login successful');
      } catch (error: any) {
        console.error('Firebase login error:', error);
        throw error;
      }
    } else {
      // Local storage fallback
      const users = this.getStoredUsers();
      if (!users[email]) {
        throw new Error('auth/user-not-found');
      }

      const passwordHash = this.hashPassword(password);
      if (users[email].passwordHash !== passwordHash) {
        throw new Error('auth/wrong-password');
      }

      const user: User = {
        uid: users[email].uid,
        email,
        displayName: users[email].displayName
      };

      localStorage.setItem(this.currentUserKey, JSON.stringify(user));
      this.userSubject.next(user);
    }
  }

  async register(email: string, password: string): Promise<void> {
    if (this.isFirebaseAvailable && this.auth && this.firestore) {
      try {
        console.log('1. Starting Firebase Auth...');
        const result = await createUserWithEmailAndPassword(this.auth, email, password);
        console.log('2. Auth successful! User UID:', result.user.uid);
        console.log('3. Starting Firestore document creation...');
        const userDoc = doc(this.firestore, 'users', result.user.uid);
        await setDoc(userDoc, {
          email: result.user.email,
          displayName: result.user.email?.split('@')[0] || 'User',
          createdAt: new Date()
        });
        console.log('4. Firestore document created successfully!');        // Set user immediately while Firebase auth state updates
        const user: User = {
          uid: result.user.uid,
          email: result.user.email || '',
          displayName: result.user.email?.split('@')[0] || 'User'
        };
        this.userSubject.next(user);
        localStorage.setItem(this.currentUserKey, JSON.stringify(user));
        
        console.log('Firebase registration successful');
      } catch (error: any) {
        console.error('Firebase registration error:', error);
        throw error;
      }
    } else {
      // Local storage fallback
      if (!email || !password) {
        throw new Error('Email and password are required for registration.');
      }

      const users = this.getStoredUsers();
      if (users[email]) {
        throw new Error('auth/email-already-in-use');
      }

      const uid = 'local_' + Date.now();
      const displayName = email.split('@')[0];

      users[email] = {
        uid,
        passwordHash: this.hashPassword(password),
        displayName
      };

      this.saveStoredUsers(users);
      
      // Set user immediately
      const user: User = {
        uid,
        email,
        displayName
      };
      localStorage.setItem(this.currentUserKey, JSON.stringify(user));
      this.userSubject.next(user);
    }
  }

  async logout(): Promise<void> {
    if (this.isFirebaseAvailable && this.auth) {
      try {
        await signOut(this.auth);
        console.log('Firebase logout successful');
      } catch (error) {
        console.error('Firebase logout error:', error);
        // Fallback to local logout
        localStorage.removeItem(this.currentUserKey);
        this.userSubject.next(null);
      }
    } else {
      localStorage.removeItem(this.currentUserKey);
      this.userSubject.next(null);
    }
  }

  getCurrentUser(): User | null {
    return this.userSubject.value;
  }

  isAuthenticated(): boolean {
    return this.userSubject.value !== null;
  }

  isFirebaseMode(): boolean {
    return this.isFirebaseAvailable;
  }
}
export interface User {
  uid: string;
  email: string;
  displayName?: string;
}