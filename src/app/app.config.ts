import { ApplicationConfig, isDevMode, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withHashLocation } from '@angular/router';
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { firebaseConfig, CALPAL_AUTH, CALPAL_DB } from './firebase-config';

const cloudApp = firebaseConfig ? initializeApp(firebaseConfig) : null;
export const config: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection(),
    provideRouter(routes, withHashLocation()),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000'
    }),
    { provide: CALPAL_AUTH, useFactory: () => cloudApp ? getAuth(cloudApp) : null },
    { provide: CALPAL_DB, useFactory: () => cloudApp ? getFirestore(cloudApp) : null }
  ]
};
