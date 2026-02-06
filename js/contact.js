// Contact form validation and submission

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contact-form');
  if (!form) return;

  form.addEventListener('submit', handleSubmit);

  function handleSubmit(e) {
    e.preventDefault();
    clearErrors();

    const name = form.querySelector('#contact-name').value.trim();
    const email = form.querySelector('#contact-email').value.trim();
    const subject = form.querySelector('#contact-subject').value;
    const message = form.querySelector('#contact-message').value.trim();

    let valid = true;

    if (!name) {
      showError('name-error', 'Please enter your name');
      valid = false;
    }

    if (!email) {
      showError('email-error', 'Please enter your email');
      valid = false;
    } else if (!isValidEmail(email)) {
      showError('email-error', 'Please enter a valid email address');
      valid = false;
    }

    if (!subject) {
      showError('subject-error', 'Please select a subject');
      valid = false;
    }

    if (!message) {
      showError('message-error', 'Please enter a message');
      valid = false;
    } else if (message.length < 10) {
      showError('message-error', 'Message must be at least 10 characters');
      valid = false;
    }

    if (!valid) return;

    // If EmailJS is configured, send the email
    if (typeof emailjs !== 'undefined' && window.EMAILJS_CONFIG) {
      const submitBtn = form.querySelector('.contact-submit');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Transmitting...';

      emailjs.send(
        window.EMAILJS_CONFIG.serviceId,
        window.EMAILJS_CONFIG.contactTemplateId,
        { name, email, subject, message }
      ).then(() => {
        showStatus('success', 'Message transmitted successfully across the cosmos!');
        form.reset();
        submitBtn.disabled = false;
        submitBtn.textContent = 'Transmit Message';
      }).catch(() => {
        showStatus('error', 'Transmission failed. Please try again or email us directly.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Transmit Message';
      });
    } else {
      // No EmailJS configured - show success demo
      showStatus('success', 'Message transmitted successfully across the cosmos! (Demo mode - configure EmailJS to send real emails)');
      form.reset();
    }
  }

  function showError(id, message) {
    const el = document.getElementById(id);
    if (el) el.textContent = message;
  }

  function clearErrors() {
    form.querySelectorAll('.form-error').forEach(el => el.textContent = '');
    const status = document.getElementById('form-status');
    if (status) {
      status.className = 'form-status';
      status.textContent = '';
    }
  }

  function showStatus(type, message) {
    const status = document.getElementById('form-status');
    if (status) {
      status.className = `form-status ${type}`;
      status.textContent = message;
    }
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }
});
