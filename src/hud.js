export class HUD {
  constructor() {
    this._hud = document.getElementById('hud');
    this._menu = document.getElementById('menu');
    this._results = document.getElementById('results');
    this._timer = document.getElementById('timer');
    this._hitsDisplay = document.getElementById('hits-display');
    this._accuracyDisplay = document.getElementById('accuracy-display');
    this._rHits = document.getElementById('r-hits');
    this._rMisses = document.getElementById('r-misses');
    this._rAccuracy = document.getElementById('r-accuracy');
    this._rScore = document.getElementById('r-score');
  }

  showPlaying() {
    this._menu.style.display = 'none';
    this._results.style.display = 'none';
    this._hud.style.display = 'block';
  }

  update(timeLeft, hits, misses) {
    const secs = Math.ceil(timeLeft);
    this._timer.textContent = `${secs}s`;
    this._timer.classList.toggle('urgent', secs <= 10);

    this._hitsDisplay.textContent = `Hits: ${hits}`;

    const total = hits + misses;
    const acc = total > 0 ? Math.round((hits / total) * 100) : 0;
    this._accuracyDisplay.textContent = `Acc: ${acc}%`;
  }

  showResults({ hits, misses, accuracy, score }) {
    this._hud.style.display = 'none';
    this._rHits.textContent = hits;
    this._rMisses.textContent = misses;
    this._rAccuracy.textContent = `${accuracy}%`;
    this._rScore.textContent = score;
    this._results.style.display = 'flex';
  }

  hideMenu() {
    this._menu.style.display = 'none';
  }

  hideResults() {
    this._results.style.display = 'none';
  }

  showMenu() {
    this._hud.style.display = 'none';
    this._results.style.display = 'none';
    this._menu.style.display = 'flex';
  }
}
