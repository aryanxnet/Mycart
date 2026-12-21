// Har card mein HTML wale − aur + button se Add / Minus + Total Price + sessionStorage
// sessionStorage: tab/app band hote hi cart apne aap 0 ho jayega

const CART_KEY = 'mykart_cart';

// Purana localStorage cart clean karo (agar pehle save tha)
try {
  localStorage.removeItem(CART_KEY);
} catch (e) {}

// sessionStorage se saved cart padhna (tab/app band hone par clear)
function loadCart() {
  try {
    return JSON.parse(sessionStorage.getItem(CART_KEY)) || {};
  } catch (e) {
    return {};
  }
}

// sessionStorage mein cart save karna (same tab me index.html <-> cart.html ke liye)
function saveCart(cart) {
  sessionStorage.setItem(CART_KEY, JSON.stringify(cart));
}

let cart = loadCart();

// Header ka "Cart (0)" link
const cartLink = document.querySelector('a[href="cart.html"]');

// Bottom Sticky "View Cart" Bar + Added Items List Panel
const floatingCartBar = document.querySelector('#floating-cart-bar');
const fcbToggle = document.querySelector('#fcb-toggle');
const fcbCount = document.querySelector('#fcb-count');
const fcbTotal = document.querySelector('#fcb-total');
const fcbListLabel = document.querySelector('#fcb-list-label');

const quickCartPanel = document.querySelector('#quick-cart-panel');
const qcpTitle = document.querySelector('#qcp-title');
const qcpItems = document.querySelector('#qcp-items');
const qcpTotal = document.querySelector('#qcp-total');
const qcpError = document.querySelector('#qcp-error');
const qcpCloseBtn = document.querySelector('#qcp-close-btn');
const qcpClearBtn = document.querySelector('#qcp-clear-btn');
const qcpWhatsappBtn = document.querySelector('#qcp-whatsapp-btn');

// Add-to-Cart Toast Notification
const cartToast = document.createElement('div');
cartToast.id = 'cart-toast';
cartToast.setAttribute('role', 'status');
cartToast.setAttribute('aria-live', 'polite');
cartToast.hidden = true;
document.body.appendChild(cartToast);

let toastTimer = null;

function formatINR(amount) {
  return '₹' + amount.toLocaleString('en-IN');
}

function showCartToast(message) {
  if (quickCartPanel && !quickCartPanel.hidden) return;
  cartToast.textContent = message;
  cartToast.hidden = false;
  cartToast.classList.add('show');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    cartToast.classList.remove('show');
    setTimeout(function () {
      if (!cartToast.classList.contains('show')) {
        cartToast.hidden = true;
      }
    }, 220);
  }, 2000);
}

function bumpCartUI() {
  if (!cartLink) return;
  cartLink.classList.remove('cart-bump');
  void cartLink.offsetWidth;
  cartLink.classList.add('cart-bump');
}

function setQuickCartOpen(isOpen) {
  if (!quickCartPanel || !fcbToggle || !fcbListLabel) return;
  quickCartPanel.hidden = !isOpen;
  fcbToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  fcbListLabel.textContent = isOpen ? 'Hide Cart ▼' : 'View Cart ▲';
  if (isOpen) {
    cartToast.classList.remove('show');
    cartToast.hidden = true;
  }
}

function showQuickError(message) {
  if (!qcpError) return;
  qcpError.textContent = message;
  qcpError.hidden = false;
}

function hideQuickError() {
  if (!qcpError) return;
  qcpError.textContent = '';
  qcpError.hidden = true;
}

// Saare product cards pakadna aur quick-sync map banana
const cards = document.querySelectorAll('.product-card');
const cardControlsByName = {};

function syncAllCards() {
  Object.keys(cardControlsByName).forEach(function (name) {
    const ctrl = cardControlsByName[name];
    const q = cart[name] ? cart[name].qty : 0;
    ctrl.syncQty(q);
  });
}

function renderQuickCartList(keys, totalQty, totalPrice) {
  if (!qcpItems || !qcpTitle || !qcpTotal) return;

  qcpTitle.textContent = '🛒 View Cart (' + totalQty + ')';
  qcpTotal.textContent = formatINR(totalPrice);
  qcpItems.innerHTML = '';

  keys.forEach(function (key) {
    const item = cart[key];
    const lineTotal = item.price * item.qty;

    const li = document.createElement('li');
    li.className = 'qcp-item';

    const left = document.createElement('div');
    left.className = 'qcp-item-left';

    if (item.image) {
      const thumb = document.createElement('img');
      thumb.src = item.image;
      thumb.alt = item.name;
      thumb.className = 'qcp-item-img';
      left.appendChild(thumb);
    }

    const info = document.createElement('div');
    info.className = 'qcp-item-info';

    const nameEl = document.createElement('span');
    nameEl.className = 'qcp-item-name';
    nameEl.textContent = item.name;

    const metaEl = document.createElement('span');
    metaEl.className = 'qcp-item-meta';
    metaEl.textContent = formatINR(item.price) + ' × ' + item.qty + ' = ' + formatINR(lineTotal);

    info.appendChild(nameEl);
    info.appendChild(metaEl);
    left.appendChild(info);

    const actions = document.createElement('div');
    actions.className = 'qcp-item-actions';

    const minus = document.createElement('button');
    minus.type = 'button';
    minus.className = 'qcp-qty-btn qcp-minus';
    minus.textContent = '−';
    minus.setAttribute('aria-label', 'Decrease ' + item.name);
    minus.addEventListener('click', function () {
      hideQuickError();
      if (cart[key].qty > 1) {
        cart[key].qty -= 1;
      } else {
        delete cart[key];
      }
      saveCart(cart);
      syncAllCards();
      updateHeaderCart(true);
    });

    const qtyText = document.createElement('span');
    qtyText.className = 'qcp-qty-num';
    qtyText.textContent = item.qty;

    const plus = document.createElement('button');
    plus.type = 'button';
    plus.className = 'qcp-qty-btn qcp-plus';
    plus.textContent = '+';
    plus.setAttribute('aria-label', 'Increase ' + item.name);
    plus.addEventListener('click', function () {
      hideQuickError();
      cart[key].qty += 1;
      saveCart(cart);
      syncAllCards();
      updateHeaderCart(true);
    });

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'qcp-del-btn';
    del.textContent = '×';
    del.setAttribute('aria-label', 'Remove ' + item.name);
    del.addEventListener('click', function () {
      hideQuickError();
      delete cart[key];
      saveCart(cart);
      syncAllCards();
      updateHeaderCart(true);
    });

    actions.appendChild(minus);
    actions.appendChild(qtyText);
    actions.appendChild(plus);
    actions.appendChild(del);

    li.appendChild(left);
    li.appendChild(actions);
    qcpItems.appendChild(li);
  });
}

// Header + bottom sticky bar + added items list update karna
function updateHeaderCart(animate) {
  const keys = Object.keys(cart);
  let totalQty = 0;
  let totalPrice = 0;

  keys.forEach(function (key) {
    totalQty += cart[key].qty;
    totalPrice += cart[key].price * cart[key].qty;
  });

  if (totalQty === 0) {
    cartLink.textContent = '🛒 Cart (0)';
    if (floatingCartBar) floatingCartBar.hidden = true;
    setQuickCartOpen(false);
    document.body.classList.remove('has-floating-cart');
  } else {
    const formattedPrice = formatINR(totalPrice);
    cartLink.textContent = '🛒 Cart (' + totalQty + ') • ' + formattedPrice;
    if (fcbCount) fcbCount.textContent = totalQty + (totalQty === 1 ? ' item' : ' items');
    if (fcbTotal) fcbTotal.textContent = formattedPrice;
    if (floatingCartBar) floatingCartBar.hidden = false;
    document.body.classList.add('has-floating-cart');
  }

  renderQuickCartList(keys, totalQty, totalPrice);

  if (animate) {
    bumpCartUI();
  }
}

cards.forEach(function (card) {
  const name = card.querySelector('h3').textContent.trim();
  const priceText = card.querySelector('.price').textContent;
  const price = Number(priceText.replace(/[^0-9]/g, ''));
  const imgEl = card.querySelector('img');
  const image = imgEl ? imgEl.getAttribute('src') : '';

  // Saved cart se purani quantity wapas laana
  let qty = cart[name] ? cart[name].qty : 0;

  const minusBtn = card.querySelector('.minus');
  const plusBtn = card.querySelector('.plus');
  const qtyNum = card.querySelector('.qty-num');

  function syncQty(newQty) {
    qty = newQty;
    qtyNum.textContent = qty;
    minusBtn.disabled = (qty === 0);
  }

  cardControlsByName[name] = { syncQty: syncQty };

  function updateCard(animate) {
    hideQuickError();
    syncQty(qty);

    if (qty > 0) {
      cart[name] = { name: name, price: price, image: image, qty: qty };
    } else {
      delete cart[name];
    }

    saveCart(cart);
    updateHeaderCart(animate);
  }

  // Page load par saved qty dikhao
  syncQty(qty);

  // "+" click -> 1 piece PLUS
  plusBtn.addEventListener('click', function () {
    qty = qty + 1;
    updateCard(true);
    showCartToast('✓ ' + name + ' added to cart');
  });

  // "−" click -> 1 piece MINUS
  minusBtn.addEventListener('click', function () {
    if (qty > 0) {
      qty = qty - 1;
      updateCard(true);
    }
  });
});

// Toggle list panel open/close
if (fcbToggle && quickCartPanel) {
  fcbToggle.addEventListener('click', function () {
    hideQuickError();
    setQuickCartOpen(quickCartPanel.hidden);
  });
}

if (qcpCloseBtn) {
  qcpCloseBtn.addEventListener('click', function () {
    setQuickCartOpen(false);
  });
}

if (qcpClearBtn) {
  qcpClearBtn.addEventListener('click', function () {
    hideQuickError();
    cart = {};
    saveCart(cart);
    syncAllCards();
    updateHeaderCart(true);
  });
}

// config.json padhkar seedha WhatsApp par added items list bhejna
async function sendQuickOrderToWhatsApp() {
  hideQuickError();
  const keys = Object.keys(cart);
  if (keys.length === 0) return;

  let config;
  try {
    const res = await fetch('config.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('status ' + res.status);
    config = await res.json();
  } catch (e) {
    showQuickError(
      'config.json load nahi hui. Five Server ya "python3 -m http.server" se site open karo.'
    );
    return;
  }

  const countryCode = String((config && config.countryCode) || '91').replace(/\D/g, '') || '91';
  let digits = String((config && config.whatsappNumber) || '').replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  const whatsappNumber = digits.length === 10 ? countryCode + digits : (digits.length >= 11 && digits.length <= 15 ? digits : '');

  if (!whatsappNumber) {
    showQuickError('config.json me "whatsappNumber" sahi nahi hai.');
    return;
  }

  const storeName = (config && config.storeName) ? String(config.storeName) : 'MyKart';
  const lines = ['New ' + storeName + ' Order:', ''];
  let totalAmount = 0;

  keys.forEach(function (key, index) {
    const item = cart[key];
    const lineTotal = item.price * item.qty;
    totalAmount += lineTotal;
    lines.push((index + 1) + '. ' + item.name + ' x ' + item.qty + ' = ' + formatINR(lineTotal));
  });

  lines.push('');
  lines.push('Total Amount: ' + formatINR(totalAmount));

  const url = 'https://wa.me/' + whatsappNumber + '?text=' + encodeURIComponent(lines.join('\n'));
  window.open(url, '_blank', 'noopener,noreferrer');

  // WhatsApp par order khulne ke baad cart ko wapas normal (0) karo
  cart = {};
  saveCart(cart);
  syncAllCards();
  updateHeaderCart(false);
  showCartToast('✓ Order opened on WhatsApp! Cart reset to 0.');
}

if (qcpWhatsappBtn) {
  qcpWhatsappBtn.addEventListener('click', sendQuickOrderToWhatsApp);
}

// Page load par header cart + list update
updateHeaderCart(false);

// =========================================
// SEARCH BAR: Type karte hi saman filter!
// =========================================
const searchForm = document.querySelector('.search-form');
const searchInput = document.querySelector('.search-form input');
const banner = document.querySelector('#banner');
const filtersBox = document.querySelector('#filters');
const productsSection = document.querySelector('#products');
const categoryLinks = document.querySelectorAll('#categories a');
const productSections = document.querySelectorAll('main > section:not(#categories):not(#banner)');

// Agar koi saman na mile to ye message dikhega
const noResultMsg = document.createElement('p');
noResultMsg.className = 'no-results';
noResultMsg.textContent = 'Koi product nahi mila. Doosra naam try karo!';
noResultMsg.hidden = true;
document.querySelector('main').appendChild(noResultMsg);

function runSearch() {
  const query = searchInput.value.trim().toLowerCase();
  let totalFound = 0;

  banner.style.display = query ? 'none' : '';
  filtersBox.style.display = query ? 'none' : '';
  productsSection.style.gridColumn = query ? '1 / -1' : '';

  productSections.forEach(function (section) {
    const sectionCards = section.querySelectorAll('.product-card');
    let sectionFound = 0;

    sectionCards.forEach(function (card) {
      const title = card.querySelector('h3').textContent.toLowerCase();
      const category = (card.dataset.category || '').toLowerCase();

      if (title.includes(query) || category.includes(query)) {
        card.style.display = '';
        sectionFound = sectionFound + 1;
        totalFound = totalFound + 1;
      } else {
        card.style.display = 'none';
      }
    });

    section.style.display = (sectionFound === 0) ? 'none' : '';
  });

  noResultMsg.hidden = (totalFound > 0);
}

searchInput.addEventListener('input', runSearch);

searchForm.addEventListener('submit', function (event) {
  event.preventDefault();
  runSearch();
});

categoryLinks.forEach(function (link) {
  link.addEventListener('click', function () {
    if (searchInput.value.trim() !== '') {
      searchInput.value = '';
      runSearch();
    }
  });
});

// Agar cart.html ke search bar se ?q=... aaya ho to turant search chalao
const urlQuery = new URLSearchParams(window.location.search).get('q');
if (urlQuery) {
  searchInput.value = urlQuery;
  runSearch();
}

// =========================================
// HERO BANNER: Random Cat Image
// =========================================
const bannerCat = document.querySelector('#banner-cat');

function loadRandomCat() {
  if (!bannerCat) return;

  fetch('https://api.thecatapi.com/v1/images/search')
    .then(function (res) {
      return res.json();
    })
    .then(function (data) {
      if (data && data[0] && data[0].url) {
        bannerCat.src = data[0].url;
      }
    })
    .catch(function () {
      bannerCat.src = 'images/cat.svg';
    });
}

if (bannerCat) {
  bannerCat.addEventListener('error', function () {
    if (!bannerCat.src.endsWith('images/cat.svg')) {
      bannerCat.src = 'images/cat.svg';
    }
  });

  bannerCat.addEventListener('click', loadRandomCat);
  loadRandomCat();
}
