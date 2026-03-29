// app.config.ts
import { ApplicationConfig, isDevMode } from '@angular/core'; // Added isDevMode
import { provideRouter } from '@angular/router';
import { provideFirebaseApp, initializeApp } from '@angular/fire/app';
import { provideAuth, getAuth } from '@angular/fire/auth';
import { provideFirestore, getFirestore } from '@angular/fire/firestore';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';

const firebaseConfig = {
  apiKey: "AIzaSyDelkO9OyHX7_HdUAD9urV-91HYivhhpIU",
  authDomain: "calories-tracker-35785.firebaseapp.com",
  projectId: "calories-tracker-35785",
  storageBucket: "calories-tracker-35785.firebasestorage.app",
  messagingSenderId: "136733685764",
  appId: "1:136733685764:web:6294f7e2eb015500dc9d51",
  measurementId: "G-MBW5DHCMSR"
};

// Check if Firebase is properly configured
const isFirebaseConfigured = firebaseConfig.apiKey !== "your-api-key";

let providers: any[] = [
  provideRouter(routes),
  provideServiceWorker('ngsw-worker.js', {
    enabled: !isDevMode(), // CRITICAL FIX: Disables SW in development (localhost)
    registrationStrategy: 'registerWhenStable:30000'
  })
];

if (isFirebaseConfigured) {
  providers.push(
    provideFirebaseApp(() => initializeApp(firebaseConfig)),
    provideAuth(() => getAuth()),
    provideFirestore(() => getFirestore())
  );
} else {
  // Provide null values for services that expect Firebase
  providers.push(
    { provide: 'FIREBASE_APP', useValue: null },
    { provide: 'FIREBASE_AUTH', useValue: null },
    { provide: 'FIREBASE_FIRESTORE', useValue: null }
  );
}

export const config: ApplicationConfig = {
  providers
};