// Book catalog, modal, reviews, and rating logic
import { createStarRating } from './star-rating.js';
import { formatDate, generateId, showToast, escapeHtml } from './utils.js';

let books = [];
let reviews = [];
let currentFilter = 'all';

const REVIEWS_KEY = 'dbs_reviews';

document.addEventListener('DOMContentLoaded', async () => {
  await loadData();
  renderBooks();
  setupFilters();
  setupModal();
});

async function loadData() {
  try {
    const [booksRes, seedReviewsRes] = await Promise.all([
      fetch('data/books.json'),
      fetch('data/reviews.json')
    ]);
    books = await booksRes.json();
    const seedReviews = await seedReviewsRes.json();

    // Merge seed reviews with localStorage reviews
    const storedReviews = JSON.parse(localStorage.getItem(REVIEWS_KEY) || '[]');
    const allIds = new Set(storedReviews.map(r => r.id));
    reviews = [...storedReviews];

    // Add seed reviews that aren't already stored
    for (const sr of seedReviews) {
      if (!allIds.has(sr.id)) {
        reviews.push(sr);
      }
    }
    saveReviews();
  } catch (err) {
    console.error('Failed to load book data:', err);
  }
}

function saveReviews() {
  localStorage.setItem(REVIEWS_KEY, JSON.stringify(reviews));
}

function getBookReviews(bookId) {
  return reviews.filter(r => r.bookId === bookId);
}

function getAverageRating(bookId) {
  const bookReviews = getBookReviews(bookId);
  if (bookReviews.length === 0) return 0;
  const sum = bookReviews.reduce((acc, r) => acc + r.rating, 0);
  return sum / bookReviews.length;
}

function renderBooks() {
  const grid = document.getElementById('books-grid');
  const loading = document.getElementById('books-loading');
  if (!grid) return;

  if (loading) loading.style.display = 'none';

  const filtered = currentFilter === 'all'
    ? books
    : books.filter(b => b.status === currentFilter);

  if (filtered.length === 0) {
    grid.innerHTML = '<p class="text-center" style="grid-column: 1/-1; color: var(--color-text-dim);">No books in this category yet.</p>';
    return;
  }

  grid.innerHTML = filtered.map((book, i) => {
    const avg = getAverageRating(book.id);
    const reviewCount = getBookReviews(book.id).length;
    const statusClass = book.status === 'reading' ? 'badge-reading' : book.status === 'read' ? 'badge-read' : 'badge-upcoming';
    const statusLabel = book.status === 'reading' ? 'Reading Now' : book.status === 'read' ? 'Completed' : 'Up Next';

    return `
      <div class="book-card card animate-fade-in-up delay-${(i % 5) + 1}" data-book-id="${book.id}">
        <div class="book-cover">
          <img src="${book.cover}" alt="${escapeHtml(book.title)} cover" loading="lazy">
          <span class="badge ${statusClass}">${statusLabel}</span>
        </div>
        <div class="book-card-info">
          <h4 class="book-card-title">${escapeHtml(book.title)}</h4>
          <p class="book-card-author">${escapeHtml(book.author)}</p>
          <div class="book-card-rating">
            <span class="book-card-stars">${renderStarsHTML(avg)}</span>
            <span class="book-card-review-count">${reviewCount} review${reviewCount !== 1 ? 's' : ''}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Add click handlers
  grid.querySelectorAll('.book-card').forEach(card => {
    card.addEventListener('click', () => {
      const bookId = card.dataset.bookId;
      openBookModal(bookId);
    });
    card.style.cursor = 'pointer';
  });
}

function renderStarsHTML(rating) {
  let html = '';
  for (let i = 1; i <= 5; i++) {
    if (i <= Math.floor(rating)) {
      html += '<span class="star filled">&#9733;</span>';
    } else if (i === Math.ceil(rating) && rating % 1 >= 0.25) {
      html += '<span class="star half">&#9733;</span>';
    } else {
      html += '<span class="star empty">&#9733;</span>';
    }
  }
  return html;
}

function setupFilters() {
  const filterBtns = document.querySelectorAll('.filter-btn');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderBooks();
    });
  });
}

function setupModal() {
  const overlay = document.getElementById('book-modal-overlay');
  if (!overlay) return;

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  const closeBtn = overlay.querySelector('.modal-close');
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
}

function openBookModal(bookId) {
  const book = books.find(b => b.id === bookId);
  if (!book) return;

  const overlay = document.getElementById('book-modal-overlay');
  const modal = overlay.querySelector('.modal');

  const avg = getAverageRating(bookId);
  const bookReviews = getBookReviews(bookId).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  modal.innerHTML = `
    <button class="modal-close" aria-label="Close">&times;</button>
    <div class="modal-book-header">
      <div class="modal-book-cover">
        <img src="${book.cover}" alt="${escapeHtml(book.title)}" loading="lazy">
      </div>
      <div class="modal-book-info">
        <h3>${escapeHtml(book.title)}</h3>
        <p class="modal-author">by ${escapeHtml(book.author)}</p>
        <div class="modal-meta">
          <span>${book.year}</span>
          <span>${book.pages} pages</span>
          <span>${escapeHtml(book.genre)}</span>
        </div>
        <div id="modal-avg-rating" class="modal-avg-rating"></div>
        <p class="modal-desc">${escapeHtml(book.description)}</p>
      </div>
    </div>

    <div class="divider" style="margin: var(--space-xl) 0;"></div>

    <div class="modal-reviews-section">
      <h4>Reviews (${bookReviews.length})</h4>

      <!-- Add Review Form -->
      <form id="review-form" class="review-form">
        <div class="form-group">
          <label class="form-label">Your Name</label>
          <input type="text" id="review-name" class="form-input" placeholder="Enter your name" required>
        </div>
        <div class="form-group">
          <label class="form-label">Your Rating</label>
          <div id="review-star-input"></div>
        </div>
        <div class="form-group">
          <label class="form-label">Your Review</label>
          <textarea id="review-text" class="form-textarea" placeholder="What did you think?" required></textarea>
        </div>
        <button type="submit" class="btn btn-primary btn-sm">Submit Review</button>
      </form>

      <div id="reviews-list" class="reviews-list">
        ${bookReviews.length === 0 ? '<p style="color: var(--color-text-dim);">No reviews yet. Be the first!</p>' : ''}
        ${bookReviews.map(r => `
          <div class="review-card">
            <div class="review-header">
              <strong>${escapeHtml(r.memberName)}</strong>
              <span class="review-date">${formatDate(r.timestamp)}</span>
            </div>
            <div class="review-stars">${renderStarsHTML(r.rating)}</div>
            <p class="review-text">${escapeHtml(r.text)}</p>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  // Set up average rating display
  const avgContainer = modal.querySelector('#modal-avg-rating');
  if (avg > 0) {
    createStarRating(avgContainer, { rating: avg, readonly: true });
  } else {
    avgContainer.innerHTML = '<span style="color: var(--color-text-dim); font-size: var(--text-sm);">No ratings yet</span>';
  }

  // Set up review star input
  let userRating = 0;
  const starInput = modal.querySelector('#review-star-input');
  createStarRating(starInput, {
    rating: 0,
    readonly: false,
    onRate: (val) => { userRating = val; }
  });

  // Review form handler
  const reviewForm = modal.querySelector('#review-form');
  reviewForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = modal.querySelector('#review-name').value.trim();
    const text = modal.querySelector('#review-text').value.trim();

    if (!name || !text || userRating === 0) {
      showToast('Please fill in all fields and select a rating.', 'error');
      return;
    }

    const newReview = {
      id: generateId(),
      bookId: bookId,
      memberName: name,
      rating: userRating,
      text: text,
      timestamp: new Date().toISOString()
    };

    reviews.push(newReview);
    saveReviews();
    showToast('Review submitted!');

    // Refresh modal and grid
    openBookModal(bookId);
    renderBooks();
  });

  // Close button
  modal.querySelector('.modal-close').addEventListener('click', closeModal);

  overlay.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  const overlay = document.getElementById('book-modal-overlay');
  if (overlay) {
    overlay.classList.remove('active');
    document.body.style.overflow = '';
  }
}
