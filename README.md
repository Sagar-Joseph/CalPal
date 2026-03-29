# Calories Tracker App

A modern, minimalist calorie and protein tracking app built with Angular 17 and Firebase, featuring offline support via localStorage fallback.

## Features

### 🔐 Authentication
- User registration and login with Firebase Authentication
- Automatic fallback to localStorage for offline usage
- Secure user sessions and data isolation

### 👤 Personalized Profiles
- Complete profile setup with personal details
- Automatic TDEE calculation using Mifflin-St Jeor equation
- Activity level selection for accurate calorie recommendations

### 🎯 Goal-Based Tracking
- **Bulk**: +500 calories above maintenance for muscle gain
- **Lose Weight**: -500 calories below maintenance for fat loss
- **Maintain**: Exact maintenance calories

### 🥩 Protein Tracking
- Track protein intake alongside calories
- Protein display in meal history
- Support for fitness goals requiring protein monitoring

### 📱 Modern Design
- Dark theme with glassmorphism effects
- Animated gradients and progress bars
- Progressive Web App (PWA) support for home screen installation
- Responsive design that works on all screen sizes

### 📊 Real-Time Tracking
- Quick meal entry (meal name + calories + protein)
- Daily progress visualization with animated progress bars
- Meal history with timestamps
- Delete meals functionality

### 🔄 Offline Support
- Works without Firebase configuration using localStorage
- Seamless data persistence across sessions
- No setup required for basic functionality

## Tech Stack

- **Frontend**: Angular 17 (Standalone Components)
- **Backend**: Firebase Firestore + Firebase Auth (optional)
- **Storage**: localStorage fallback for offline usage
- **Styling**: Pure CSS with glassmorphism, gradients, and animations
- **PWA**: Angular Service Worker
- **Forms**: Reactive Forms with validation

## Setup Instructions

### 1. Firebase Configuration (Optional)

If you want to use Firebase for cloud data persistence:

1. Create a new Firebase project at [https://console.firebase.google.com/](https://console.firebase.google.com/)
2. Enable Authentication with Email/Password provider
3. Enable Firestore Database
4. Get your Firebase config from Project Settings

Update `src/app/app.config.ts` with your Firebase configuration:

```typescript
const firebaseConfig = {
  apiKey: "your-actual-api-key",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "your-app-id"
};
```

**Note**: If you leave the default placeholder config, the app will automatically use localStorage for all data storage, allowing you to use the app immediately without Firebase setup.

### 2. Installation & Running

```bash
# Install dependencies
npm install

# Start development server
npm start

# Build for production
npm run build
```

### 4. Firebase Deployment

To deploy to Firebase Hosting:

```bash
# Install Firebase CLI (if not already installed)
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Firebase in your project (select Hosting)
firebase init hosting

# Deploy to Firebase
firebase deploy
```

Or use the provided deployment script:

```bash
# Linux/Mac
./deploy.sh

# Windows
deploy.bat
```

Your app will be live at: `https://your-project-id.web.app`

### 5. PWA Setup

The app includes PWA support. After building for production, serve  (or skip with localStorage)
2. **Profile Setup**: Complete personal information and select fitness goal
3. **Daily Tracking**: Add meals with calories and protein throughout the day
4. **Goal Achievement**: Visual feedback on calorie and protein intake vs. targets

## Offline Usage

The app is designed to work without any Firebase configuration:

- **No Setup Required**: Start tracking immediately using localStorage
- **Data Persistence**: Your data is saved locally in your browser
- **Cross-Session**: Data persists between browser sessions
- **Firebase Optional**: Add Firebase later for cloud sync and multi-device access

## Development

### Project Structure

```
src/
├── app/
│   ├── components/
│   │   ├── auth/
│   │   ├── profile/
│   │   └── tracker/
│   ├── services/
│   │   ├── auth.service.ts
│   │   └── firestore.service.ts
│   ├── app.component.ts
│   ├── app.config.ts
│   ├── app.routes.ts
│   └── firestore.service.ts
└── main.ts
```

### Key Architecture Decisions

- **Optional Firebase**: Services gracefully degrade to localStorage when Firebase unavailable
- **Standalone Components**: Modern Angular architecture for better tree-shaking
- **Reactive Forms**: Type-safe form handling with validation
- **Service Layer**: Clean separation between UI and data logicp**: Complete personal information and select fitness goal
3. **Daily Tracking**: Add meals throughout the day and track progress
4. **Goal Achievement**: Visual feedback on calorie intake vs. target

## Data Structure

### User Profile
```typescript
{
  name: string;
  age: number;
  height: number; // cm
  weight: number; // kg
  goal: 'bulk' | 'lose_weight' | 'maintain';
  activityLevel: string;
  tdee: number; // calculated
  targetCalories: number; // calculated
}
```
id: string;
  mealName: string;
  calories: number;
  protein: number; // grams
  timestamp: Date;
}
```
{
  mealName: string;
  calories: number;
  timestamp: Date;
  userId: string;
}
```

## Features in Detail

### TDEE Calculation
Uses the Mifflin-St Jeor equation:
- BMR = 10 × weight(kg) + 6.25 × height(cm) - 5 × age + 5
- TDEE = BMR × Activity Multiplier
- Target = TDEE ± 500 (based on goal)

### Activity Levels
- Sedentary: 1.2x multiplier
- Light: 1.375x multiplier
- Moderate: 1.55x multiplier
- Active: 1.725x multiplier
- Very Active: 1.9x multiplier

## Development

### Project Structure
```
src/
├── app/
│   ├── components/
│   │   ├── auth/          # Login/Register
│   │   ├── profile/       # Profile setup
│   │   └── tracker/       # Main tracker
│   ├── guards/            # Route guards
│   ├── services/          # Auth & Firestore services
│   ├── app.config.ts      # App configuration
│   ├── app.routes.ts      # Routing
│   └── app.component.ts   # Root component
├── assets/                # Static assets
├── styles.css            # Global styles
└── index.html            # Main HTML
```

### Key Components

- **AuthComponent**: Handles login/registration with Firebase Auth
- **ProfileComponent**: Collects user data and calculates TDEE
- **TrackerComponent**: Main calorie tracking interface
- **AuthGuard**: Protects routes requiring authentication

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is open source and available under the MIT License.