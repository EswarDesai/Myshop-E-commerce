async function verifyAdmin() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (!session) {
    window.location.href = 'login.html';
    return false;
  }

  const { data: adminRow } = await supabaseClient
    .from('admin_users')
    .select('email')
    .eq('email', session.user.email)
    .maybeSingle();

  if (!adminRow) {
    alert('Not authorized as admin.');
    await supabaseClient.auth.signOut();
    window.location.href = 'login.html';
    return false;
  }
  return true;
}

async function loadProducts() {
  const { data, error } = await supabaseClient
    .from('products')
    .select('*')
    .order('id', { ascending: true });

  const tbody = document.getElementById('admin-products-body');
  if (error) {
    tbody.innerHTML = `<tr><td colspan="5" class="p-4 text-red-500">${error.message}</td></tr>`;
    return;
  }

  tbody.innerHTML = data.map(p => `
    <tr class="border-b">
      <td class="p-3 font-medium">${p.name}</td>
      <td class="p-3">&#8377;${p.price}</td>
      <td class="p-3">
        <input type="number" min="0" value="${p.stock}" id="stock-${p.id}" class="w-20 border rounded px-2 py-1" />
      </td>
      <td class="p-3">
        <span class="px-2 py-1 rounded text-xs font-semibold ${
          p.stock <= 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
        }">
          ${p.stock <= 0 ? 'Out of Stock' : 'In Stock'}
        </span>
      </td>
      <td class="p-3 text-right space-x-2">
        <button onclick="updateStock(${p.id})" class="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700">Save Stock</button>
        <button onclick="deleteProduct(${p.id})" class="bg-red-100 text-red-600 px-3 py-1 rounded text-xs hover:bg-red-200">Delete</button>
      </td>
    </tr>
  `).join('');
}

async function addProduct(e) {
  e.preventDefault();
  const name = document.getElementById('p-name').value.trim();
  const price = Number(document.getElementById('p-price').value);
  const stock = Number(document.getElementById('p-stock').value);
  const image_url = document.getElementById('p-image').value.trim() || null;

  const { error } = await supabaseClient.from('products').insert([{ name, price, stock, image_url }]);
  if (error) return alert(error.message);

  e.target.reset();
  loadProducts();
}

async function updateStock(id) {
  const newStock = Number(document.getElementById(`stock-${id}`).value);
  const { error } = await supabaseClient.from('products').update({ stock: newStock }).eq('id', id);
  if (error) return alert(error.message);
  loadProducts();
}

async function deleteProduct(id) {
  if (!confirm('Delete this product?')) return;
  const { error } = await supabaseClient.from('products').delete().eq('id', id);
  if (error) return alert(error.message);
  loadProducts();
}

async function loadOrders() {
  const { data, error } = await supabaseClient
    .from('orders')
    .select('*')
    .order('id', { ascending: false });

  const tbody = document.getElementById('admin-orders-body');
  if (error) {
    tbody.innerHTML = `<tr><td colspan="6" class="p-4 text-red-500">${error.message}</td></tr>`;
    return;
  }

  if (!data.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="p-4 text-gray-500">No orders placed yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = data.map(o => {
    const itemsText = (o.items || []).map(i => `${i.name} (×${i.qty})`).join(', ');
    return `
      <tr class="border-b">
        <td class="p-3 font-medium">#${o.id}</td>
        <td class="p-3">${o.customer_phone}</td>
        <td class="p-3">${itemsText}</td>
        <td class="p-3 font-semibold">&#8377;${o.total_amount}</td>
        <td class="p-3 text-xs text-gray-500">${o.payment_id || '—'}</td>
        <td class="p-3">
          <select onchange="updateOrderStatus(${o.id}, this.value)" class="border rounded px-2 py-1 text-xs">
            <option value="Pending" ${o.status === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="Shipped" ${o.status === 'Shipped' ? 'selected' : ''}>Shipped</option>
            <option value="Delivered" ${o.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
          </select>
        </td>
      </tr>
    `;
  }).join('');
}

async function updateOrderStatus(orderId, status) {
  const { error } = await supabaseClient.from('orders').update({ status }).eq('id', orderId);
  if (error) return alert(error.message);
}

async function logout() {
  await supabaseClient.auth.signOut();
  window.location.href = 'login.html';
}

(async () => {
  const ok = await verifyAdmin();
  if (ok) {
    loadProducts();
    loadOrders();
  }
})();