// Firebase initialization
// This file initializes Firebase and exports Firestore utilities.
// It gracefully degrades if Firebase is not configured.

(function() {
  window.dbsFirebase = {
    initialized: false,
    db: null
  };

  function isConfigured() {
    return window.FIREBASE_CONFIG &&
           window.FIREBASE_CONFIG.apiKey &&
           window.FIREBASE_CONFIG.apiKey !== 'YOUR_FIREBASE_API_KEY';
  }

  if (!isConfigured()) {
    console.info('Firebase not configured. Running in local-only mode. Edit js/config.js to enable Firebase.');
    return;
  }

  // Firebase SDK is loaded via CDN in the HTML files that need it
  // Check if Firebase is available
  if (typeof firebase === 'undefined') {
    console.info('Firebase SDK not loaded. Running in local-only mode.');
    return;
  }

  try {
    firebase.initializeApp(window.FIREBASE_CONFIG);
    window.dbsFirebase.db = firebase.firestore();
    window.dbsFirebase.initialized = true;
    console.info('Firebase initialized successfully.');
  } catch (err) {
    console.error('Firebase initialization failed:', err);
  }

  // Firestore helper functions
  window.dbsFirebase.savePoll = async function(poll) {
    if (!window.dbsFirebase.initialized) return;
    try {
      await window.dbsFirebase.db.collection('polls').doc(poll.id).set(poll);
    } catch (err) {
      console.error('Failed to save poll to Firestore:', err);
    }
  };

  window.dbsFirebase.loadPoll = async function(pollId) {
    if (!window.dbsFirebase.initialized) return null;
    try {
      const doc = await window.dbsFirebase.db.collection('polls').doc(pollId).get();
      return doc.exists ? doc.data() : null;
    } catch (err) {
      console.error('Failed to load poll from Firestore:', err);
      return null;
    }
  };

  window.dbsFirebase.onPollUpdate = function(pollId, callback) {
    if (!window.dbsFirebase.initialized) return () => {};
    return window.dbsFirebase.db.collection('polls').doc(pollId)
      .onSnapshot(doc => {
        if (doc.exists) callback(doc.data());
      }, err => {
        console.error('Poll listener error:', err);
      });
  };

  window.dbsFirebase.saveReview = async function(review) {
    if (!window.dbsFirebase.initialized) return;
    try {
      await window.dbsFirebase.db.collection('reviews').doc(review.id).set(review);
    } catch (err) {
      console.error('Failed to save review to Firestore:', err);
    }
  };
})();
