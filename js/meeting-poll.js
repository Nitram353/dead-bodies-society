// Meeting poll - Doodle-style availability scheduler
// Uses localStorage for local/demo mode. Firebase integration added separately.

(function() {
  const POLL_KEY = 'dbs_poll';
  const MEMBER_KEY = 'dbs_member_name';
  const VOTE_STATES = ['', 'available', 'maybe', 'unavailable'];
  const VOTE_LABELS = { '': '—', available: 'Yes', maybe: 'Maybe', unavailable: 'No' };
  const VOTE_CLASSES = { '': '', available: 'cell-available', maybe: 'cell-maybe', unavailable: 'cell-unavailable' };

  let poll = null;
  let currentMember = '';
  let members = [];
  let flatpickrInstance = null;

  document.addEventListener('DOMContentLoaded', async () => {
    await loadMembers();
    loadState();
    setupMemberSelect();
    setupPollCreation();
    setupActions();
    render();
  });

  async function loadMembers() {
    try {
      const res = await fetch('data/members.json');
      members = await res.json();
    } catch {
      members = [];
    }
  }

  function loadState() {
    currentMember = localStorage.getItem(MEMBER_KEY) || '';

    // Check URL for poll ID
    const params = new URLSearchParams(window.location.search);
    const pollId = params.get('poll');

    // Load poll from localStorage
    const stored = localStorage.getItem(POLL_KEY);
    if (stored) {
      const storedPoll = JSON.parse(stored);
      if (!pollId || storedPoll.id === pollId) {
        poll = storedPoll;
      }
    }
  }

  function savePoll() {
    if (poll) {
      localStorage.setItem(POLL_KEY, JSON.stringify(poll));
    }
  }

  function setupMemberSelect() {
    const select = document.getElementById('member-select');
    if (!select) return;

    members.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m.name;
      opt.textContent = m.name;
      if (m.name === currentMember) opt.selected = true;
      select.appendChild(opt);
    });

    // "Other" option
    const otherOpt = document.createElement('option');
    otherOpt.value = '__other__';
    otherOpt.textContent = 'Other...';
    select.appendChild(otherOpt);

    if (currentMember && !members.find(m => m.name === currentMember)) {
      const customOpt = document.createElement('option');
      customOpt.value = currentMember;
      customOpt.textContent = currentMember;
      customOpt.selected = true;
      select.insertBefore(customOpt, otherOpt);
    }

    select.addEventListener('change', () => {
      if (select.value === '__other__') {
        const name = prompt('Enter your name:');
        if (name && name.trim()) {
          currentMember = name.trim();
          const customOpt = document.createElement('option');
          customOpt.value = currentMember;
          customOpt.textContent = currentMember;
          customOpt.selected = true;
          select.insertBefore(customOpt, otherOpt);
        } else {
          select.value = currentMember || '';
          return;
        }
      } else {
        currentMember = select.value;
      }
      localStorage.setItem(MEMBER_KEY, currentMember);
      render();
    });
  }

  function setupPollCreation() {
    const slotInput = document.getElementById('new-slot-input');
    const addBtn = document.getElementById('add-slot-btn');
    const createBtn = document.getElementById('create-poll-btn');
    const slotsList = document.getElementById('time-slots-list');

    if (!slotInput) return;

    let pendingSlots = [];

    // Initialize Flatpickr if available
    if (typeof flatpickr !== 'undefined') {
      flatpickrInstance = flatpickr(slotInput, {
        enableTime: true,
        dateFormat: 'Y-m-d H:i',
        altInput: true,
        altFormat: 'D, M j, Y at h:iK',
        minDate: 'today',
        theme: 'dark',
        time_24hr: false
      });
    }

    function renderPendingSlots() {
      slotsList.innerHTML = pendingSlots.map((slot, i) => `
        <div class="time-slot-item">
          <span>${formatSlot(slot)}</span>
          <button class="time-slot-remove" data-index="${i}" aria-label="Remove">&times;</button>
        </div>
      `).join('');

      slotsList.querySelectorAll('.time-slot-remove').forEach(btn => {
        btn.addEventListener('click', () => {
          pendingSlots.splice(parseInt(btn.dataset.index), 1);
          renderPendingSlots();
        });
      });
    }

    addBtn.addEventListener('click', () => {
      const val = slotInput.value.trim();
      if (!val) return;

      pendingSlots.push(val);
      slotInput.value = '';
      if (flatpickrInstance) flatpickrInstance.clear();
      renderPendingSlots();
    });

    createBtn.addEventListener('click', () => {
      const title = document.getElementById('poll-title').value.trim();
      if (!title) {
        alert('Please enter a meeting title.');
        return;
      }
      if (pendingSlots.length < 2) {
        alert('Please add at least 2 time slots.');
        return;
      }

      poll = {
        id: generateId(),
        title: title,
        createdBy: currentMember || 'Anonymous',
        timeSlots: [...pendingSlots],
        responses: {},
        status: 'voting',
        confirmedSlot: null,
        meetLink: null,
        createdAt: new Date().toISOString()
      };

      savePoll();
      pendingSlots = [];
      renderPendingSlots();

      // Update URL
      const url = new URL(window.location);
      url.searchParams.set('poll', poll.id);
      window.history.replaceState({}, '', url);

      render();
    });
  }

  function setupActions() {
    document.getElementById('copy-link-btn')?.addEventListener('click', () => {
      const url = new URL(window.location);
      url.searchParams.set('poll', poll?.id || '');
      navigator.clipboard.writeText(url.toString()).then(() => {
        showToast('Link copied to clipboard!');
      }).catch(() => {
        prompt('Copy this link:', url.toString());
      });
    });

    document.getElementById('send-invites-btn')?.addEventListener('click', () => {
      if (typeof emailjs !== 'undefined' && window.EMAILJS_CONFIG) {
        const url = new URL(window.location);
        url.searchParams.set('poll', poll?.id || '');

        members.forEach(member => {
          if (member.email) {
            emailjs.send(
              window.EMAILJS_CONFIG.serviceId,
              window.EMAILJS_CONFIG.pollInviteTemplateId,
              {
                to_name: member.name,
                to_email: member.email,
                poll_title: poll.title,
                poll_url: url.toString()
              }
            );
          }
        });
        showToast('Invitations sent!');
      } else {
        showToast('EmailJS not configured. Share the link manually.', 'error');
      }
    });

    document.getElementById('confirm-meeting-btn')?.addEventListener('click', () => {
      if (!poll) return;

      // Find best slot
      const bestSlot = getBestSlot();
      if (!bestSlot) return;

      poll.status = 'confirmed';
      poll.confirmedSlot = bestSlot;
      savePoll();

      // Try Google Calendar integration
      if (typeof window.createGoogleMeetEvent === 'function') {
        window.createGoogleMeetEvent(poll);
      }

      render();
    });

    document.getElementById('new-poll-btn')?.addEventListener('click', () => {
      if (confirm('Create a new poll? The current poll will be replaced.')) {
        poll = null;
        localStorage.removeItem(POLL_KEY);
        const url = new URL(window.location);
        url.searchParams.delete('poll');
        window.history.replaceState({}, '', url);
        render();
      }
    });
  }

  function render() {
    const pollSection = document.getElementById('poll-section');
    const createSection = document.getElementById('create-poll-section');
    const activeSection = document.getElementById('active-poll-section');
    const confirmedSection = document.getElementById('confirmed-meeting');
    const confirmBtn = document.getElementById('confirm-section');

    if (!currentMember) {
      if (pollSection) pollSection.style.display = 'none';
      return;
    }

    if (pollSection) pollSection.style.display = 'block';

    // Show confirmed meeting
    if (poll && poll.status === 'confirmed') {
      if (confirmedSection) {
        confirmedSection.style.display = 'block';
        document.getElementById('confirmed-datetime').textContent = formatSlot(poll.confirmedSlot);
        const meetLink = document.getElementById('confirmed-meet-link');
        if (poll.meetLink) {
          meetLink.href = poll.meetLink;
          meetLink.style.display = 'inline-flex';
        } else {
          meetLink.style.display = 'none';
        }
      }
    } else if (confirmedSection) {
      confirmedSection.style.display = 'none';
    }

    if (!poll || poll.status === 'confirmed') {
      if (createSection) createSection.style.display = 'block';
      if (activeSection) activeSection.style.display = 'none';
      return;
    }

    // Active poll
    if (createSection) createSection.style.display = 'none';
    if (activeSection) activeSection.style.display = 'block';

    document.getElementById('poll-title-display').textContent = poll.title;

    const respondents = Object.keys(poll.responses).length;
    document.getElementById('poll-status-text').textContent =
      `Created by ${poll.createdBy} \u2022 ${respondents} response${respondents !== 1 ? 's' : ''}`;

    renderGrid();

    // Show confirm button if there are responses
    if (confirmBtn && respondents > 0) {
      confirmBtn.style.display = 'block';
    }
  }

  function renderGrid() {
    const thead = document.getElementById('poll-grid-head');
    const tbody = document.getElementById('poll-grid-body');
    const tfoot = document.getElementById('poll-grid-foot');

    if (!thead || !poll) return;

    // Header row
    thead.innerHTML = `<tr>
      <th>Member</th>
      ${poll.timeSlots.map(slot => `<th><span class="slot-date">${formatSlotDate(slot)}</span><span class="slot-time">${formatSlotTime(slot)}</span></th>`).join('')}
    </tr>`;

    // Get all respondents + current member
    const respondentNames = new Set(Object.keys(poll.responses));
    if (currentMember) respondentNames.add(currentMember);

    // Body rows
    tbody.innerHTML = Array.from(respondentNames).map(name => {
      const isCurrentUser = name === currentMember;
      const responses = poll.responses[name] || {};

      return `<tr>
        <td>${escapeHtml(name)}${isCurrentUser ? ' (you)' : ''}</td>
        ${poll.timeSlots.map(slot => {
          const vote = responses[slot] || '';
          const cellClass = VOTE_CLASSES[vote] || '';
          const label = VOTE_LABELS[vote] || '—';

          if (isCurrentUser) {
            return `<td class="cell-vote ${cellClass}" data-member="${escapeHtml(name)}" data-slot="${escapeHtml(slot)}">${label}</td>`;
          } else {
            return `<td class="${cellClass}">${label}</td>`;
          }
        }).join('')}
      </tr>`;
    }).join('');

    // Add click handlers for current user's cells
    tbody.querySelectorAll('.cell-vote').forEach(cell => {
      cell.addEventListener('click', () => {
        const member = cell.dataset.member;
        const slot = cell.dataset.slot;
        if (member !== currentMember) return;

        if (!poll.responses[member]) poll.responses[member] = {};
        const current = poll.responses[member][slot] || '';
        const currentIdx = VOTE_STATES.indexOf(current);
        const nextIdx = (currentIdx + 1) % VOTE_STATES.length;
        poll.responses[member][slot] = VOTE_STATES[nextIdx];

        savePoll();
        renderGrid();
      });
    });

    // Totals row
    const totals = poll.timeSlots.map(slot => {
      let count = 0;
      for (const name of Object.keys(poll.responses)) {
        if (poll.responses[name][slot] === 'available') count++;
      }
      return count;
    });

    const maxTotal = Math.max(...totals);

    tfoot.innerHTML = `<tr>
      <td>Available</td>
      ${totals.map((count, i) => `<td class="${count === maxTotal && maxTotal > 0 ? 'best-slot' : ''}">${count}</td>`).join('')}
    </tr>`;
  }

  function getBestSlot() {
    if (!poll) return null;
    let best = null;
    let bestCount = 0;

    for (const slot of poll.timeSlots) {
      let count = 0;
      for (const name of Object.keys(poll.responses)) {
        if (poll.responses[name][slot] === 'available') count++;
      }
      if (count > bestCount) {
        bestCount = count;
        best = slot;
      }
    }
    return best;
  }

  // Formatting helpers
  function formatSlot(dateStr) {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleString('en-US', {
        weekday: 'short', month: 'short', day: 'numeric',
        year: 'numeric', hour: 'numeric', minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  }

  function formatSlotDate(dateStr) {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  }

  function formatSlotTime(dateStr) {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    } catch {
      return '';
    }
  }

  function generateId() {
    return Math.random().toString(36).substring(2, 9);
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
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
