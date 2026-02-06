// Google Calendar + Meet integration
// Creates calendar events with Google Meet links when a meeting is confirmed.
// Requires Google Identity Services library and Calendar API.

(function() {
  let tokenClient = null;
  let accessToken = null;

  function isConfigured() {
    return window.GOOGLE_CONFIG &&
           window.GOOGLE_CONFIG.clientId &&
           window.GOOGLE_CONFIG.clientId !== 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com';
  }

  // Called by meeting-poll.js when a meeting is confirmed
  window.createGoogleMeetEvent = async function(poll) {
    if (!isConfigured()) {
      console.info('Google Calendar not configured. Edit js/config.js to enable.');
      showToast('Google Calendar not configured. Add your credentials in js/config.js', 'error');
      return;
    }

    // Check if Google Identity Services is loaded
    if (typeof google === 'undefined' || !google.accounts) {
      console.error('Google Identity Services library not loaded.');
      showToast('Google API not loaded. Check your internet connection.', 'error');
      return;
    }

    try {
      // Get access token via OAuth
      if (!accessToken) {
        accessToken = await requestAccessToken();
      }

      if (!accessToken) {
        showToast('Google sign-in was cancelled.', 'error');
        return;
      }

      // Parse the confirmed slot time
      const startTime = new Date(poll.confirmedSlot);
      const endTime = new Date(startTime.getTime() + 90 * 60 * 1000); // 1.5 hour meeting

      // Load member emails
      let attendees = [];
      try {
        const res = await fetch('data/members.json');
        const members = await res.json();
        attendees = members
          .filter(m => m.email)
          .map(m => ({ email: m.email }));
      } catch {
        // No attendees if members.json doesn't have emails
      }

      // Create calendar event with Google Meet
      const event = {
        summary: `${poll.title} - The Dead Bodies Society`,
        description: 'Book club meeting for The Dead Bodies Society.',
        start: {
          dateTime: startTime.toISOString(),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
        },
        end: {
          dateTime: endTime.toISOString(),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
        },
        attendees: attendees,
        conferenceData: {
          createRequest: {
            requestId: poll.id,
            conferenceSolutionKey: { type: 'hangoutsMeet' }
          }
        },
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'email', minutes: 4320 },  // 3 days
            { method: 'email', minutes: 1440 },  // 1 day
            { method: 'popup', minutes: 60 }      // 1 hour
          ]
        }
      };

      const response = await fetch(
        'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(event)
        }
      );

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error?.message || 'Failed to create event');
      }

      const createdEvent = await response.json();
      const meetLink = createdEvent.conferenceData?.entryPoints?.find(
        ep => ep.entryPointType === 'video'
      )?.uri;

      // Update poll with meet link
      if (meetLink) {
        poll.meetLink = meetLink;

        // Save to localStorage
        localStorage.setItem('dbs_poll', JSON.stringify(poll));

        // Save to Firebase if available
        if (window.dbsFirebase?.initialized) {
          window.dbsFirebase.savePoll(poll);
        }

        // Update the UI
        const meetLinkEl = document.getElementById('confirmed-meet-link');
        if (meetLinkEl) {
          meetLinkEl.href = meetLink;
          meetLinkEl.style.display = 'inline-flex';
        }

        showToast('Meeting created! Calendar invites sent to all members.');
      } else {
        showToast('Meeting created, but no Meet link was generated.');
      }

    } catch (err) {
      console.error('Failed to create Google Calendar event:', err);
      showToast('Failed to create calendar event: ' + err.message, 'error');
      accessToken = null; // Reset token on failure
    }
  };

  function requestAccessToken() {
    return new Promise((resolve) => {
      if (!tokenClient) {
        tokenClient = google.accounts.oauth2.initTokenClient({
          client_id: window.GOOGLE_CONFIG.clientId,
          scope: window.GOOGLE_CONFIG.scopes,
          callback: (response) => {
            if (response.access_token) {
              accessToken = response.access_token;
              resolve(accessToken);
            } else {
              resolve(null);
            }
          }
        });
      }
      tokenClient.requestAccessToken();
    });
  }

  function showToast(message, type = 'success') {
    let toast = document.querySelector('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.className = `toast toast-${type}`;
    toast.offsetHeight;
    toast.classList.add('active');
    setTimeout(() => toast.classList.remove('active'), 3000);
  }
})();
