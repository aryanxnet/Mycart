// CART PAGE: sessionStorage se items padhkar dikhana (tab/app band hone par cart 0 ho jayega)

const CART_KEY = 'mykart_cart';

const cartLink = document.querySelector('a[href="cart.html"]');
const itemsContainer = document.querySelector('#cart-items');
const summaryBox = document.querySelector('#cart-summary');
const summaryCount = document.querySelector('#summary-count');
const summarySubtotal = document.querySelector('#summary-subtotal');
const summaryTotal = document.querySelector('#summary-total');
const placeOrderBtn = document.querySelector('#place-order-btn');
const clearCartBtn = document.querySelector('#clear-cart-btn');
const customerNameInput = document.querySelector('#customer-name');
const customerPhoneInput = document.querySelector('#customer-phone');
const customerAddressInput = document.querySelector('#customer-address');
const orderError = document.querySelector('#order-error');

// config.json se store settings aur WhatsApp number padhna
async function loadConfig() {
  const res = await fetch('config.json', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('config.json load nahi hui (status ' + res.status + ')');
  }
  return res.json();
}

// Mobile number ko clean aur valid WhatsApp format (e.g. 919876543210) me banana
function getWhatsAppNumber(config) {
  const countryCode = String((config && config.countryCode) || '91').replace(/\D/g, '') || '91';
  let digits = String((config && config.whatsappNumber) || '').replace(/\D/g, '');

  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  if (digits.length === 10) {
    return countryCode + digits;
  }
  if (digits.length >= 11 && digits.length <= 15) {
    return digits;
  }
  return '';
}

function showOrderError(message) {
  if (!orderError) return;
  orderError.textContent = message;
  orderError.hidden = false;
}

function hideOrderError() {
  if (!orderError) return;
  orderError.textContent = '';
  orderError.hidden = true;
}

function buildOrderMessage(cart, keys, totalAmount, storeName, customer) {
  const lines = ['New ' + storeName + ' Order:', ''];

  keys.forEach(function (key, index) {
    const item = cart[key];
    const lineTotal = item.price * item.qty;
    lines.push((index + 1) + '. ' + item.name + ' x ' + item.qty + ' = ' + formatINR(lineTotal));
  });

  lines.push('');
  lines.push('Total Amount: ' + formatINR(totalAmount));

  if (customer.name || customer.phone || customer.address) {
    lines.push('');
    lines.push('Customer Details:');
    if (customer.name) lines.push('Name: ' + customer.name);
    if (customer.phone) lines.push('Phone: ' + customer.phone);
    if (customer.address) lines.push('Address: ' + customer.address);
  }

  return lines.join('\n');
}

// Purana localStorage cart clean karo (agar pehle save tha)
try {
  localStorage.removeItem(CART_KEY);
} catch (e) {}

// sessionStorage se cart object padhna (tab/app band hone par clear)
function loadCart() {
  try {
    return JSON.parse(sessionStorage.getItem(CART_KEY)) || {};
  } catch (e) {
    return {};
  }
}

// sessionStorage mein cart object save karna
function saveCart(cart) {
  sessionStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function formatINR(amount) {
  return '₹' + amount.toLocaleString('en-IN');
}

function renderCart() {
  const cart = loadCart();
  const keys = Object.keys(cart);

  let totalQty = 0;
  let totalAmount = 0;

  keys.forEach(function (key) {
    totalQty += cart[key].qty;
    totalAmount += cart[key].price * cart[key].qty;
  });

  // Header cart link update
  if (totalQty === 0) {
    cartLink.textContent = '🛒 Cart (0)';
  } else {
    cartLink.textContent = '🛒 Cart (' + totalQty + ') • ' + formatINR(totalAmount);
  }

  // Summary update
  summaryCount.textContent = totalQty;
  summarySubtotal.textContent = formatINR(totalAmount);
  summaryTotal.textContent = formatINR(totalAmount);

  // Purana HTML clear karo
  itemsContainer.innerHTML = '';

  // Empty cart state
  if (keys.length === 0) {
    summaryBox.hidden = true;
    const emptyBox = document.createElement('div');
    emptyBox.className = 'empty-cart';
    emptyBox.innerHTML =
      '<p class="empty-icon">🛒</p>' +
      '<h2>Your cart is empty!</h2>' +
      '<p>Add items from the store to see them here.</p>' +
      '<a href="index.html" class="btn-primary">Shop Now</a>';
    itemsContainer.appendChild(emptyBox);
    return;
  }

  summaryBox.hidden = false;

  // Har item ka clean card banao
  keys.forEach(function (key) {
    const item = cart[key];
    const subtotal = item.price * item.qty;

    const row = document.createElement('article');
    row.className = 'cart-item';

    const imgWrap = document.createElement('div');
    imgWrap.className = 'cart-item-img';
    const img = document.createElement('img');
    img.src = item.image;
    img.alt = item.name;
    imgWrap.appendChild(img);

    const info = document.createElement('div');
    info.className = 'cart-item-info';

    const title = document.createElement('h3');
    title.textContent = item.name;

    const unitPrice = document.createElement('p');
    unitPrice.className = 'cart-unit-price';
    unitPrice.textContent = formatINR(item.price) + ' each';

    const itemSubtotal = document.createElement('p');
    itemSubtotal.className = 'cart-item-subtotal';
    itemSubtotal.textContent = 'Subtotal: ' + formatINR(subtotal);

    const controls = document.createElement('div');
    controls.className = 'cart-item-controls';

    const qtyBox = document.createElement('div');
    qtyBox.className = 'qty-box';

    const minusBtn = document.createElement('button');
    minusBtn.type = 'button';
    minusBtn.className = 'minus';
    minusBtn.textContent = '−';

    const qtyNum = document.createElement('span');
    qtyNum.className = 'qty-num';
    qtyNum.textContent = item.qty;

    const plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.className = 'plus';
    plusBtn.textContent = '+';

    qtyBox.appendChild(minusBtn);
    qtyBox.appendChild(qtyNum);
    qtyBox.appendChild(plusBtn);

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'remove-item-btn';
    removeBtn.textContent = 'Remove';

    controls.appendChild(qtyBox);
    controls.appendChild(removeBtn);

    info.appendChild(title);
    info.appendChild(unitPrice);
    info.appendChild(itemSubtotal);
    info.appendChild(controls);

    row.appendChild(imgWrap);
    row.appendChild(info);
    itemsContainer.appendChild(row);

    // + click
    plusBtn.addEventListener('click', function () {
      cart[key].qty += 1;
      saveCart(cart);
      renderCart();
    });

    // − click
    minusBtn.addEventListener('click', function () {
      if (cart[key].qty > 1) {
        cart[key].qty -= 1;
      } else {
        delete cart[key];
      }
      saveCart(cart);
      renderCart();
    });

    // Remove click
    removeBtn.addEventListener('click', function () {
      delete cart[key];
      saveCart(cart);
      renderCart();
    });
  });
}

// Clear Cart button
clearCartBtn.addEventListener('click', function () {
  hideOrderError();
  saveCart({});
  renderCart();
});

// Place Order button: config.json se mobile number padhkar WhatsApp par order bhejna
placeOrderBtn.addEventListener('click', async function () {
  hideOrderError();
  const cart = loadCart();
  const keys = Object.keys(cart);
  if (keys.length === 0) return;

  let config;
  try {
    config = await loadConfig();
  } catch (e) {
    showOrderError(
      'config.json load nahi ho paayi. Site ko local server (jaise Live Server ya "python3 -m http.server") ya online host (Netlify/GitHub Pages) se open karo.'
    );
    return;
  }

  const whatsappNumber = getWhatsAppNumber(config);
  if (!whatsappNumber) {
    showOrderError(
      'Pehle myfolder/config.json file me "whatsappNumber" me apna 10-digit mobile number add karo.'
    );
    return;
  }

  let totalQty = 0;
  let totalAmount = 0;
  keys.forEach(function (key) {
    totalQty += cart[key].qty;
    totalAmount += cart[key].price * cart[key].qty;
  });

  const customer = {
    name: customerNameInput ? customerNameInput.value.trim() : '',
    phone: customerPhoneInput ? customerPhoneInput.value.trim() : '',
    address: customerAddressInput ? customerAddressInput.value.trim() : ''
  };

  const storeName = (config && config.storeName) ? String(config.storeName) : 'MyKart';
  const message = buildOrderMessage(cart, keys, totalAmount, storeName, customer);
  const whatsappUrl = 'https://wa.me/' + whatsappNumber + '?text=' + encodeURIComponent(message);

  // WhatsApp new tab me kholo
  window.open(whatsappUrl, '_blank', 'noopener,noreferrer');

  saveCart({});
  summaryCount.textContent = '0';
  summarySubtotal.textContent = formatINR(0);
  summaryTotal.textContent = formatINR(0);
  if (customerNameInput) customerNameInput.value = '';
  if (customerPhoneInput) customerPhoneInput.value = '';
  if (customerAddressInput) customerAddressInput.value = '';
  summaryBox.hidden = true;
  cartLink.textContent = '🛒 Cart (0)';
  itemsContainer.innerHTML = '';

  const doneBox = document.createElement('div');
  doneBox.className = 'empty-cart order-success';

  const icon = document.createElement('p');
  icon.className = 'empty-icon';
  icon.textContent = '✅';

  const heading = document.createElement('h2');
  heading.textContent = 'Order Ready on WhatsApp!';

  const desc = document.createElement('p');
  desc.append('Aapka order (');
  const qtyStrong = document.createElement('strong');
  qtyStrong.textContent = totalQty;
  desc.append(qtyStrong, ' item(s), ');
  const amtStrong = document.createElement('strong');
  amtStrong.textContent = formatINR(totalAmount);
  desc.append(amtStrong, ') WhatsApp me khul gaya hai. Send button dabate hi list mobile par aa jayegi.');

  const actions = document.createElement('div');
  actions.className = 'order-actions';

  const waLink = document.createElement('a');
  waLink.href = whatsappUrl;
  waLink.target = '_blank';
  waLink.rel = 'noopener noreferrer';
  waLink.className = 'btn-whatsapp';
  waLink.textContent = 'Open WhatsApp Again';

  const shopLink = document.createElement('a');
  shopLink.href = 'index.html';
  shopLink.className = 'btn-primary';
  shopLink.textContent = 'Continue Shopping';

  actions.appendChild(waLink);
  actions.appendChild(shopLink);

  doneBox.appendChild(icon);
  doneBox.appendChild(heading);
  doneBox.appendChild(desc);
  doneBox.appendChild(actions);
  itemsContainer.appendChild(doneBox);
});

// Page load hote hi cart dikhao
renderCart();
