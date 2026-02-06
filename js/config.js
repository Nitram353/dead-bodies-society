// Configuration for external services
// Replace the placeholder values with your actual credentials

// Firebase Configuration
// 1. Go to https://console.firebase.google.com
// 2. Create a new project
// 3. Enable Firestore Database
// 4. Go to Project Settings > General > Your apps > Web app
// 5. Copy the firebaseConfig object here
window.FIREBASE_CONFIG = {
  apiKey: 'YOUR_FIREBASE_API_KEY',
  authDomain: 'YOUR_PROJECT.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT.appspot.com',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID'
};

// EmailJS Configuration
// 1. Go to https://www.emailjs.com and create an account
// 2. Add an email service (e.g., Gmail)
// 3. Create email templates for: contact form, poll invitation
// 4. Copy your Service ID, Template IDs, and Public Key here
window.EMAILJS_CONFIG = {
  publicKey: 'YOUR_EMAILJS_PUBLIC_KEY',
  serviceId: 'YOUR_EMAILJS_SERVICE_ID',
  contactTemplateId: 'YOUR_CONTACT_TEMPLATE_ID',
  pollInviteTemplateId: 'YOUR_POLL_INVITE_TEMPLATE_ID'
};

// Google Calendar API Configuration
// 1. Go to https://console.cloud.google.com
// 2. Create a new project
// 3. Enable the Google Calendar API
// 4. Configure OAuth consent screen (External, Testing mode)
// 5. Create OAuth 2.0 Client ID (Web application)
// 6. Add authorized JavaScript origins (http://localhost:8000 for dev)
// 7. Copy the Client ID here
window.GOOGLE_CONFIG = {
  clientId: 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com',
  scopes: 'https://www.googleapis.com/auth/calendar.events'
};
