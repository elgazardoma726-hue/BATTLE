(async () => {
  const stage = document.querySelector('#stage');
  const scenes = [...document.querySelectorAll('.scene[data-scene]')]
    .sort((a, b) => Number(a.dataset.scene) - Number(b.dataset.scene));
  const sceneButtons = [...document.querySelectorAll('[data-scene-button]')];
  const navLinks = [...document.querySelectorAll('.main-nav [data-scene-link]')];
  const nav = document.querySelector('.main-nav');
  const menuButton = document.querySelector('.menu-toggle');
  const signInDialog = document.querySelector('.signin-dialog');
  const orderDialog = document.querySelector('#order-dialog');
  const gameGrid = document.querySelector('#game-grid');
  const currentLabel = document.querySelector('#scene-number');
  let games = Array.isArray(window.BATTLE_GAMES) ? window.BATTLE_GAMES : [];
  if (window.BATTLE_DATABASE?.configured) {
    try {
      const cloudGames = await window.BATTLE_DATABASE.getGames();
      if (Array.isArray(cloudGames) && cloudGames.length) games = cloudGames;
    } catch (error) {
      console.error('Could not load the BATTLE cloud catalog; using the bundled catalog.', error);
    }
  }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const genreNames = { shooter: 'ACTION · SHOOTER', city: 'OPEN WORLD · ACTION', rpg: 'ACTION · RPG', survival: 'SURVIVAL · ADVENTURE', race: 'RACING', sport: 'SPORTS', strategy: 'STRATEGY' };
  let currentScene = 0;
  let gameView = 'all';
  let savedGames = new Set();
  try { savedGames = new Set(JSON.parse(localStorage.getItem('battle-favorites') || '[]')); } catch {}

  function coverSource(cover) {
    if (/^(https?:|data:|blob:)/i.test(cover)) return cover;
    return cover === 'battlefield-pro.jpeg' ? `assets/${cover}` : `assets/games/${cover}`;
  }

  function fallbackCover(game) {
    const title = String(game.name).replace(/[&<>"']/g, '').slice(0, 34);
    const hue = ({ shooter: '#e16a2d', rpg: '#9567e8', city: '#308fc1', survival: '#39856b', race: '#dc3853', sport: '#48a16b', strategy: '#b48436' })[game.genre] || '#5475ad';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900"><defs><linearGradient id="g" x2=".8" y2="1"><stop stop-color="#08101f"/><stop offset="1" stop-color="${hue}"/></linearGradient><radialGradient id="r"><stop stop-color="${hue}" stop-opacity=".8"/><stop offset="1" stop-color="#07101f" stop-opacity="0"/></radialGradient></defs><path fill="url(#g)" d="M0 0h600v900H0z"/><circle cx="420" cy="350" r="310" fill="url(#r)"/><path d="M40 750 260 250l300 500" fill="none" stroke="${hue}" stroke-opacity=".35" stroke-width="8"/><text x="42" y="95" fill="#d8e4f5" font-family="Arial" font-size="22" letter-spacing="5">BATTLE / GAME FILE</text><text x="42" y="795" fill="#fff" font-family="Arial" font-size="46" font-weight="700">${title}</text><text x="42" y="850" fill="${hue}" font-family="Arial" font-size="20" letter-spacing="4">COVER ART</text></svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  scenes.forEach(scene => scene.removeAttribute('aria-hidden'));

  function closeMenu() {
    nav.classList.remove('is-open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'فتح قائمة التنقل');
  }

  function updateNavigation(sceneIndex) {
    const sceneChanged = currentScene !== sceneIndex;
    if (sceneChanged) {
      const nextScene = scenes[sceneIndex];
      if (nextScene && !nextScene.classList.contains('is-writing')) {
        nextScene.classList.add('is-writing');
      }
    }
    currentScene = sceneIndex;
    currentLabel.textContent = String(sceneIndex + 1).padStart(2, '0');
    stage.style.setProperty('--scene-progress', String(sceneIndex / Math.max(1, scenes.length - 1)));
    scenes.forEach((scene, index) => scene.classList.toggle('is-current', index === sceneIndex));
    sceneButtons.forEach((button, index) => {
      const active = index === sceneIndex;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    navLinks.forEach(link => {
      const sameScene = Number(link.dataset.sceneLink) === sceneIndex;
      const sameView = !link.dataset.gameView || link.dataset.gameView === gameView;
      const active = sameScene && sameView;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function scrollToScene(sceneIndex) {
    const index = Math.max(0, Math.min(scenes.length - 1, Number(sceneIndex)));
    if (index === 1) setGameView('all');
    closeMenu();
    scenes[index].scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'start' });
  }

  function renderGames() {
    let visibleGames = games.map((game, index) => ({ game, index }));
    if (gameView === 'featured') visibleGames = visibleGames.slice(0, 12);
    if (gameView === 'favorites') visibleGames = visibleGames.filter(({ index }) => savedGames.has(String(index)));
    const cards = visibleGames.map(({ game, index }) => {
      const card = document.createElement('article');
      card.className = 'game-card';
      const image = document.createElement('img');
      image.className = 'game-cover';
      image.loading = 'lazy';
      image.decoding = 'async';
      image.src = coverSource(game.cover);
      image.addEventListener('error', () => { image.src = fallbackCover(game); }, { once: true });
      image.alt = `${game.name} cover art`;

      const top = document.createElement('div');
      top.className = 'game-card-top';
      const number = document.createElement('span');
      number.textContent = `${String(index + 1).padStart(2, '0')} / ${(genreNames[game.genre] || game.genre).split(' · ')[0]}`;
      const favorite = document.createElement('button');
      favorite.className = 'game-favorite';
      favorite.type = 'button';
      favorite.dataset.favoriteGame = String(index);
      favorite.setAttribute('aria-pressed', String(savedGames.has(String(index))));
      favorite.setAttribute('aria-label', savedGames.has(String(index)) ? `إزالة ${game.name} من المفضلة` : `إضافة ${game.name} للمفضلة`);
      favorite.textContent = savedGames.has(String(index)) ? '♥' : '♡';
      top.append(number, favorite);

      const bottom = document.createElement('div');
      bottom.className = 'game-card-bottom';
      const genre = document.createElement('span');
      genre.className = 'game-tag';
      genre.textContent = genreNames[game.genre] || game.genre.toUpperCase();
      const title = document.createElement('h3');
      title.textContent = game.name;
      const price = document.createElement('p');
      price.className = 'game-price';
      price.textContent = `${new Intl.NumberFormat('ar-EG').format(game.priceEgp || 0)} جنيه مصري`;
      price.setAttribute('aria-label', `السعر ${game.priceEgp || 0} جنيه مصري`);
      const order = document.createElement('button');
      order.className = 'buy-link';
      order.type = 'button';
      order.dataset.orderGame = String(index);
      order.append(document.createTextNode('BUY GAME '));
      const arrow = document.createElement('b');
      arrow.textContent = '↗';
      arrow.setAttribute('aria-hidden', 'true');
      order.append(arrow);
      bottom.append(genre, title, price, order);
      card.append(image, top, bottom);
      return card;
    });
    if (!cards.length) {
      const empty = document.createElement('p');
      empty.className = 'games-empty';
      empty.textContent = 'مفيش ألعاب في المفضلة لسه. اضغط على القلب عند أي لعبة عشان تحفظها.';
      gameGrid.replaceChildren(empty);
    } else {
      gameGrid.replaceChildren(...cards);
    }
  }

  function setGameView(view) {
    gameView = view;
    renderGames();
    updateNavigation(currentScene);
  }

  renderGames();
  navLinks.forEach(link => link.addEventListener('click', () => {
    if (link.dataset.gameView) setGameView(link.dataset.gameView);
    closeMenu();
  }));
  sceneButtons.forEach(button => button.addEventListener('click', () => scrollToScene(button.dataset.sceneButton)));

  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    nav.classList.toggle('is-open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'إغلاق قائمة التنقل' : 'فتح قائمة التنقل');
  });

  const sceneObserver = new IntersectionObserver(entries => {
    const candidates = entries.filter(entry => entry.isIntersecting);
    if (!candidates.length) return;
    const middle = window.innerHeight * .48;
    candidates.sort((a, b) => Math.abs(a.boundingClientRect.top - middle) - Math.abs(b.boundingClientRect.top - middle));
    updateNavigation(Number(candidates[0].target.dataset.scene));
  }, { rootMargin: '-32% 0px -48% 0px', threshold: 0 });
  scenes.forEach(scene => sceneObserver.observe(scene));

  document.querySelector('[data-signin-open]').addEventListener('click', () => signInDialog.showModal());
  signInDialog.querySelector('.signin-close').addEventListener('click', () => signInDialog.close());
  signInDialog.addEventListener('click', event => {
    if (event.target === signInDialog) {
      const bounds = signInDialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) signInDialog.close();
    }
  });
  signInDialog.querySelectorAll('[data-provider]').forEach(button => button.addEventListener('click', () => {
    const provider = button.dataset.provider;
    const status = signInDialog.querySelector('.signin-status');
    status.textContent = provider === 'email'
      ? 'Email sign-in needs a secure account service before it can accept real accounts.'
      : `${provider} sign-in needs its OAuth app credentials before it can accept real accounts.`;
    status.classList.add('is-error');
  }));

  gameGrid.addEventListener('click', event => {
    const favoriteButton = event.target.closest('[data-favorite-game]');
    if (favoriteButton) {
      const id = favoriteButton.dataset.favoriteGame;
      if (savedGames.has(id)) savedGames.delete(id);
      else savedGames.add(id);
      try { localStorage.setItem('battle-favorites', JSON.stringify([...savedGames])); } catch {}
      renderGames();
      return;
    }
    const orderButton = event.target.closest('[data-order-game]');
    if (!orderButton) return;
    const game = games[Number(orderButton.dataset.orderGame)];
    if (!game) return;
    document.querySelector('#order-title').textContent = game.name;
    document.querySelector('#order-genre').textContent = genreNames[game.genre] || game.genre.toUpperCase();
    document.querySelector('#order-description').textContent = game.description;
    document.querySelector('#order-price').textContent = `${new Intl.NumberFormat('ar-EG').format(game.priceEgp || 0)} جنيه مصري`;
    document.querySelector('#order-price-note').textContent = 'السعر يشمل إضافة 2 دولار إلى السعر الأصلي، محسوبًا بسعر الصرف بتاريخ 28 ديسمبر 2026.';
    document.querySelector('#order-developer').textContent = game.developer ? `Studio: ${game.developer}` : '';
    document.querySelector('#order-release').textContent = game.release ? `Release: ${game.release}` : '';
    const cover = document.querySelector('#order-cover');
    cover.src = coverSource(game.cover);
    cover.onerror = () => { cover.onerror = null; cover.src = fallbackCover(game); };
    cover.alt = `${game.name} cover art`;
    const orderText = `مرحباً، أريد طلب لعبة ${game.name}. السعر المعروض: ${game.priceEgp} جنيه مصري.`;
    const encodedOrder = encodeURIComponent(orderText);
    document.querySelector('#order-whatsapp').href = `https://wa.me/201285117035?text=${encodedOrder}`;
    document.querySelector('#order-telegram').href = `https://t.me/efb_Almatroosh?text=${encodedOrder}`;
    orderDialog.showModal();
  });

  orderDialog.querySelector('.order-close').addEventListener('click', () => orderDialog.close());
  orderDialog.addEventListener('click', event => {
    if (event.target === orderDialog) {
      const bounds = orderDialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) orderDialog.close();
    }
  });

  let pointerFrame = 0;
  let lastPointer = null;
  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    lastPointer = { x: event.clientX, y: event.clientY };
    if (pointerFrame) return;
    pointerFrame = requestAnimationFrame(() => {
      pointerFrame = 0;
      if (!lastPointer || reducedMotion.matches) return;
      const x = (lastPointer.x / innerWidth - .5) * 5;
      const y = (lastPointer.y / innerHeight - .5) * 4;
      stage.style.setProperty('--px', `${-x * .35}px`);
      stage.style.setProperty('--py', `${-y * .35}px`);
    });
  }, { passive: true });
  window.addEventListener('pointerleave', () => {
    stage.style.setProperty('--px', '0px');
    stage.style.setProperty('--py', '0px');
  });
  const initialIndex = scenes.findIndex(scene => scene.id === location.hash.slice(1));
  if (initialIndex >= 0) {
    scenes[initialIndex].scrollIntoView({ behavior: 'instant', block: 'start' });
    updateNavigation(initialIndex);
  }
})();
