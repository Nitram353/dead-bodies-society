// Custom star rating widget

export function createStarRating(container, { rating = 0, readonly = false, onRate = null } = {}) {
  const STAR_COUNT = 5;
  container.classList.add('star-rating');
  if (readonly) container.classList.add('star-rating--readonly');

  let currentRating = rating;

  function render() {
    container.innerHTML = '';
    for (let i = 1; i <= STAR_COUNT; i++) {
      const star = document.createElement('span');
      star.className = 'star-rating__star';
      star.dataset.value = i;
      star.setAttribute('role', readonly ? 'img' : 'button');
      star.setAttribute('aria-label', `${i} star${i > 1 ? 's' : ''}`);

      if (i <= Math.floor(currentRating)) {
        star.classList.add('star-rating__star--filled');
      } else if (i === Math.ceil(currentRating) && currentRating % 1 !== 0) {
        star.classList.add('star-rating__star--half');
      }

      star.innerHTML = '&#9733;';
      container.appendChild(star);
    }

    if (readonly) {
      const value = document.createElement('span');
      value.className = 'star-rating__value';
      value.textContent = currentRating.toFixed(1);
      container.appendChild(value);
    }
  }

  if (!readonly) {
    container.addEventListener('mouseover', (e) => {
      const star = e.target.closest('.star-rating__star');
      if (!star) return;
      const val = parseInt(star.dataset.value);
      highlightStars(val);
    });

    container.addEventListener('mouseout', () => {
      highlightStars(currentRating);
    });

    container.addEventListener('click', (e) => {
      const star = e.target.closest('.star-rating__star');
      if (!star) return;
      currentRating = parseInt(star.dataset.value);
      highlightStars(currentRating);
      if (onRate) onRate(currentRating);
    });
  }

  function highlightStars(val) {
    const stars = container.querySelectorAll('.star-rating__star');
    stars.forEach((star, i) => {
      star.classList.toggle('star-rating__star--filled', i < val);
      star.classList.remove('star-rating__star--half');
    });
  }

  render();

  return {
    getValue: () => currentRating,
    setValue: (val) => { currentRating = val; render(); }
  };
}
