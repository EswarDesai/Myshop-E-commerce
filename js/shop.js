let allProducts = [];
let cart = JSON.parse(localStorage.getItem('myshop_cart')) || [];

async function getCustomerPhone() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  return session?.user?.phone || localStorage.getItem('myshop_customer_phone') || '';
}

async function renderAuthBadge() {
  const phone = await getCustomerPhone();
  const badge = document.getElementById('user-badge');
  const authLink = document.getElementById('auth-link');
  const logoutBtn = document.getElementById('logout-btn');

  if (phone) {
    badge.textContent = phone;
    badge.classList.remove('hidden');
    authLink.classList.add('hidden');
    logoutBtn.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
    authLink.textContent = 'Login';
    authLink.classList.remove('hidden');
    logoutBtn.classList.add('hidden');
  }
}

async function logoutCustomer() {
  await supabaseClient.auth.signOut();
  localStorage.removeItem('myshop_customer_phone');
  localStorage.removeItem('myshop_cart');
  cart = [];
  saveAndRenderCart();
  renderAuthBadge();
  alert('You have been logged out.');
}

function promptCustomerLogin(reasonText) {
  if (confirm(`${reasonText}\n\nGo to the Login page now?`)) {
    window.location.href = 'login.html';
  }
}

async function loadProducts() {
  const { data, error } = await supabaseClient
    .from('products')
    .select('*')
    .order('id', { ascending: true });

  const grid = document.getElementById('product-grid');
  if (error) {
    grid.innerHTML = `<p class="text-red-500">Error loading products: ${error.message}</p>`;
    return;
  }

  allProducts = data || [];
  grid.innerHTML = '';

  if (!allProducts.length) {
    grid.innerHTML = '<p class="text-gray-500">No products available yet.</p>';
    return;
  }

  allProducts.forEach(product => {
    const isOutOfStock = Number(product.stock) <= 0;
    grid.innerHTML += `
      <div class="bg-white rounded-xl shadow-sm overflow-hidden border flex flex-col">
        <img src="${product.image_url || 'https://via.placeholder.com/400'}" alt="${product.name}" class="w-full h-56 object-cover" />
        <div class="p-4 flex-1 flex flex-col justify-between">
          <div>
            <h3 class="font-bold text-lg">${product.name}</h3>
            <p class="text-indigo-600 font-semibold text-lg mt-1">&#8377;${product.price}</p>
            <p class="text-xs mt-1 ${isOutOfStock ? 'text-red-500 font-semibold' : 'text-gray-500'}">
              ${isOutOfStock ? 'Out of Stock' : `In Stock: ${product.stock}`}
            </p>
          </div>
          <button
            onclick="addToCart(${product.id})"
            ${isOutOfStock ? 'disabled' : ''}
            class="mt-4 w-full py-2 rounded-lg font-medium text-sm ${
              isOutOfStock
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }"
          >
            ${isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
          </button>
        </div>
      </div>
    `;
  });
}

async function addToCart(productId) {
  const phone = await getCustomerPhone();
  if (!phone) {
    promptCustomerLogin('Please log in with your mobile number (OTP) to add items to your cart.');
    return;
  }

  const product = allProducts.find(p => p.id === productId);
  if (!product || Number(product.stock) <= 0) return;

  const existing = cart.find(item => item.id === productId);
  if (existing) {
    if (existing.qty >= Number(product.stock)) {
      alert(`Sorry, only ${product.stock} left in stock!`);
      return;
    }
    existing.qty += 1;
  } else {
    cart.push({ id: product.id, name: product.name, price: product.price, qty: 1 });
  }
  saveAndRenderCart();
}

function removeFromCart(productId) {
  cart = cart.filter(item => item.id !== productId);
  saveAndRenderCart();
}

function saveAndRenderCart() {
  localStorage.setItem('myshop_cart', JSON.stringify(cart));
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  document.getElementById('cart-count').textContent = count;
  document.getElementById('cart-total').textContent = total;

  const itemsDiv = document.getElementById('cart-items');
  if (cart.length === 0) {
    itemsDiv.innerHTML = '<p class="text-gray-500 text-sm">Your cart is empty.</p>';
    return;
  }

  itemsDiv.innerHTML = cart.map(item => `
    <div class="flex justify-between items-center bg-gray-50 p-3 rounded-lg border">
      <div>
        <p class="font-medium text-sm">${item.name}</p>
        <p class="text-xs text-gray-500">&#8377;${item.price} &times; ${item.qty}</p>
      </div>
      <button onclick="removeFromCart(${item.id})" class="text-red-500 text-xs font-semibold">Remove</button>
    </div>
  `).join('');
}

function toggleCart() {
  const sidebar = document.getElementById('cart-sidebar');
  sidebar.classList.toggle('translate-x-full');
  sidebar.classList.remove('cart-closed', 'cart-open');
}

async function checkout() {
  if (cart.length === 0) {
    alert('Your cart is empty!');
    return;
  }

  const phone = await getCustomerPhone();
  if (!phone) {
    promptCustomerLogin('Please log in with your mobile number (OTP) before purchasing.');
    return;
  }

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const { data: orderId, error } = await supabaseClient.rpc('place_order_and_deduct_stock', {
    p_customer_phone: phone,
    p_items: cart,
    p_total_amount: total,
    p_payment_id: 'COD_OR_DEMO'
  });

  if (error) {
    alert(`Order failed: ${error.message}`);
    return;
  }

  alert(`Order #${orderId} placed! Stock has been updated.`);
  cart = [];
  saveAndRenderCart();
  toggleCart();
  loadProducts();
}

renderAuthBadge();
loadProducts();
saveAndRenderCart();