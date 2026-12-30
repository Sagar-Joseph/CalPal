import { InjectionToken } from '@angular/core';
import type { FirebaseOptions } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';

// Demo is the safe public default. Set your own Firebase Web SDK config only
// after deploying and testing the owner-only database rules in a separate project.
export const firebaseConfig: FirebaseOptions | null = null;
export const CALPAL_AUTH = new InjectionToken<Auth | null>('CalPal Firebase Auth');
export const CALPAL_DB = new InjectionToken<Firestore | null>('CalPal Firestore');
