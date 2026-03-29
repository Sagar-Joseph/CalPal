@echo off
echo 🚀 Deploying Calories Tracker to Firebase...

echo 📦 Building project...
npm run build

if %errorlevel% neq 0 (
    echo ❌ Build failed. Please fix errors and try again.
    exit /b 1
)

echo ✅ Build successful!

echo 🔥 Deploying to Firebase...
firebase deploy

if %errorlevel% equ 0 (
    echo 🎉 Deployment successful!
    echo 🌐 Your app is now live!
) else (
    echo ❌ Deployment failed. Please check your Firebase configuration.
    exit /b 1
)