const API_URL = "http://localhost:5161/api";

let foods = [];
let activeCategory = "all";
let currentPage = 1;
const pageSize = 4; // Hiển thị 4 món/trang để dễ test phân trang với 8 món mẫu
let cart = JSON.parse(localStorage.getItem("foodstore_cart") || "[]");
let token = localStorage.getItem("foodstore_token") || null;
let currentUser = JSON.parse(localStorage.getItem("foodstore_user") || "null");

const productGrid = document.getElementById("productGrid");
const searchInput = document.getElementById("searchInput");
const money = n => Number(n).toLocaleString("vi-VN") + "đ";

function authHeaders() {
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

function showToast(message) {
  const t = document.getElementById("toast");
  t.textContent = message;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2500);
}

// 1. TẢI DANH SÁCH MÓN ĂN (TÌM KIẾM, LỌC, PHÂN TRANG TỪ SQL SERVER)
async function fetchFoods(page = 1) {
  currentPage = page;
  const keyword = encodeURIComponent(searchInput.value.trim());
  try {
    const res = await fetch(`${API_URL}/products?search=${keyword}&category=${activeCategory}&page=${currentPage}&pageSize=${pageSize}`);
    if (!res.ok) throw new Error("Không thể tải dữ liệu thực đơn.");
    const data = await res.json();
    foods = data.items;

    productGrid.innerHTML = foods.map(f => `
      <article class="product-card">
        <div class="product-image">
          <img src="${f.imageURL}" alt="${f.name}" loading="lazy">
          <span class="tag">${f.label}</span>
        </div>
        <div class="product-info">
          <h3>${f.name}</h3>
          <p>${f.description || ""}</p>
          <div class="product-bottom">
            <span class="price">${money(f.price)}</span>
            <button class="add-button" data-add="${f.productID}" aria-label="Thêm ${f.name} vào giỏ">+</button>
          </div>
        </div>
      </article>
    `).join("");

    document.getElementById("emptyState").hidden = foods.length !== 0;
    renderPagination(data.totalPages);
  } catch (err) {
    showToast("Lỗi kết nối Backend! Hãy kiểm tra server ASP.NET Core.");
  }
}

function renderPagination(totalPages) {
  const pag = document.getElementById("pagination");
  if (totalPages <= 1) {
    pag.innerHTML = "";
    return;
  }
  let html = "";
  for (let i = 1; i <= totalPages; i++) {
    html += `<button class="page-btn ${i === currentPage ? "active" : ""}" data-page="${i}">${i}</button>`;
  }
  pag.innerHTML = html;
}

document.getElementById("pagination").addEventListener("click", e => {
  const btn = e.target.closest("[data-page]");
  if (btn) fetchFoods(Number(btn.dataset.page));
});

// 2. GIỎ HÀNG & ĐẶT HÀNG LƯU XUỐNG DATABASE
function saveCart() {
  localStorage.setItem("foodstore_cart", JSON.stringify(cart));
  renderCart();
}

function addToCart(id) {
  const prod = foods.find(x => x.productID === id);
  if (!prod) return;
  const item = cart.find(x => x.productID === id);
  if (item) item.qty++;
  else cart.push({ productID: prod.productID, name: prod.name, price: prod.price, imageURL: prod.imageURL, qty: 1 });
  saveCart();
  showToast("Đã thêm món vào giỏ hàng!");
}

function renderCart() {
  const count = cart.reduce((s, x) => s + x.qty, 0);
  const total = cart.reduce((s, x) => s + x.qty * x.price, 0);
  document.getElementById("cartCount").textContent = count;
  document.getElementById("cartTotal").textContent = money(total);
  document.getElementById("cartItems").innerHTML = cart.length
    ? cart.map(x => `
      <div class="cart-row">
        <img src="${x.imageURL}" alt="">
        <div class="cart-row-info"><b>${x.name}</b><small>${x.qty} × ${money(x.price)}</small></div>
        <button class="remove-item" data-remove="${x.productID}" aria-label="Xóa món">×</button>
      </div>`).join("")
    : '<p class="cart-empty">Giỏ hàng đang trống.</p>';
}

function toggleCart(open) {
  document.getElementById("cartDrawer").classList.toggle("show", open);
  document.getElementById("overlay").classList.toggle("show", open);
}

productGrid.addEventListener("click", e => {
  const btn = e.target.closest("[data-add]");
  if (btn) addToCart(Number(btn.dataset.add));
});
document.getElementById("cartItems").addEventListener("click", e => {
  const btn = e.target.closest("[data-remove]");
  if (btn) {
    cart = cart.filter(x => x.productID !== Number(btn.dataset.remove));
    saveCart();
  }
});
document.getElementById("categoryList").addEventListener("click", e => {
  const btn = e.target.closest("[data-category]");
  if (!btn) return;
  activeCategory = btn.dataset.category;
  document.querySelectorAll(".category").forEach(x => x.classList.toggle("active", x === btn));
  fetchFoods(1);
});

let searchTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => fetchFoods(1), 300);
});

document.getElementById("openCart").addEventListener("click", () => toggleCart(true));
document.getElementById("closeCart").addEventListener("click", () => toggleCart(false));
document.getElementById("overlay").addEventListener("click", () => toggleCart(false));

document.getElementById("checkoutBtn").addEventListener("click", async () => {
  if (!cart.length) return showToast("Giỏ hàng của bạn đang trống.");
  if (!token) {
    toggleCart(false);
    openAuth("login");
    return showToast("Vui lòng đăng nhập để tiến hành đặt hàng!");
  }
  const phone = document.getElementById("checkoutPhone").value.trim();
  const shippingAddress = document.getElementById("checkoutAddress").value.trim();
  if (!phone || !shippingAddress) return showToast("Vui lòng nhập SĐT và địa chỉ nhận hàng.");

  try {
    const res = await fetch(`${API_URL}/orders`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        phone,
        shippingAddress,
        items: cart.map(c => ({ productID: c.productID, quantity: c.qty }))
      })
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.message || "Đặt hàng thất bại.");

    cart = [];
    saveCart();
    document.getElementById("checkoutPhone").value = "";
    document.getElementById("checkoutAddress").value = "";
    toggleCart(false);
    showToast(`Đặt hàng thành công! Mã đơn #${data.orderId}`);
  } catch {
    showToast("Lỗi kết nối máy chủ khi đặt hàng.");
  }
});

// 3. ĐĂNG KÝ, ĐĂNG NHẬP, QUẢN LÝ HỒ SƠ & ĐĂNG XUẤT
const authOverlay = document.getElementById("authOverlay");
const profileOverlay = document.getElementById("profileOverlay");

function openAuth(tab = "login") {
  authOverlay.classList.add("show");
  setAuthTab(tab);
}
function closeAuth() { authOverlay.classList.remove("show"); }
function setAuthTab(tab) {
  document.querySelectorAll(".auth-tab[data-auth-tab]").forEach(b => b.classList.toggle("active", b.dataset.authTab === tab));
  document.getElementById("loginForm").hidden = tab !== "login";
  document.getElementById("registerForm").hidden = tab !== "register";
  document.getElementById("authTitle").textContent = tab === "login" ? "Đăng nhập" : "Tạo tài khoản";
}

function saveSession(newToken, user) {
  token = newToken;
  currentUser = user;
  localStorage.setItem("foodstore_token", token);
  localStorage.setItem("foodstore_user", JSON.stringify(user));
  updateAccountButton();
}

function updateAccountButton() {
  document.getElementById("accountLabel").textContent = currentUser ? currentUser.fullName.split(" ").pop() : "Tài khoản";
}

document.getElementById("openAuth").addEventListener("click", () => {
  if (currentUser) openProfileModal();
  else openAuth("login");
});
document.getElementById("closeAuth").addEventListener("click", closeAuth);
authOverlay.addEventListener("click", e => { if (e.target === authOverlay) closeAuth(); });
document.querySelectorAll(".auth-tab[data-auth-tab]").forEach(b => b.addEventListener("click", () => setAuthTab(b.dataset.authTab)));

document.getElementById("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;
  try {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.message || "Sai email hoặc mật khẩu.");

    saveSession(data.token, data.user);
    e.target.reset();
    closeAuth();
    showToast(`Xin chào, ${data.user.fullName}!`);
    if (data.user.role === "Admin") openAdmin();
  } catch {
    showToast("Không kết nối được tới API đăng nhập.");
  }
});

document.getElementById("registerForm").addEventListener("submit", async e => {
  e.preventDefault();
  const fullName = document.getElementById("registerName").value.trim();
  const email = document.getElementById("registerEmail").value.trim();
  const password = document.getElementById("registerPassword").value;
  try {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, email, password })
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.message || "Đăng ký thất bại.");

    saveSession(data.token, data.user);
    e.target.reset();
    closeAuth();
    showToast("Tạo tài khoản khách hàng thành công!");
  } catch {
    showToast("Không kết nối được tới API đăng ký.");
  }
});

async function openProfileModal() {
  profileOverlay.classList.add("show");
  document.getElementById("profileEmail").value = currentUser.email;
  document.getElementById("profileName").value = currentUser.fullName;
  document.getElementById("profileRoleBadge").textContent = currentUser.role === "Admin" ? "QUẢN TRỊ VIÊN (ADMIN)" : "KHÁCH HÀNG";
  document.getElementById("openAdminFromProfile").hidden = currentUser.role !== "Admin";

  try {
    const res = await fetch(`${API_URL}/orders/my-orders`, { headers: authHeaders() });
    const orders = await res.json();
    document.getElementById("myOrdersList").innerHTML = orders.length
      ? orders.map(o => `
        <div class="order-card">
          <div><b>Đơn #${o.orderID}</b> (${o.itemsCount} món)<br><small>${new Date(o.orderDate).toLocaleString("vi-VN")} • ${money(o.totalAmount)}</small></div>
          <span class="order-status">${o.status}</span>
        </div>`).join("")
      : '<p style="font-size:12px;color:var(--muted)">Bạn chưa có đơn hàng nào.</p>';
  } catch {
    document.getElementById("myOrdersList").innerHTML = "";
  }
}

document.getElementById("closeProfile").addEventListener("click", () => profileOverlay.classList.remove("show"));
document.getElementById("openAdminFromProfile").addEventListener("click", () => {
  profileOverlay.classList.remove("show");
  openAdmin();
});

document.getElementById("profileForm").addEventListener("submit", async e => {
  e.preventDefault();
  const fullName = document.getElementById("profileName").value.trim();
  const newPassword = document.getElementById("profileNewPass").value;
  try {
    const res = await fetch(`${API_URL}/auth/profile`, {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({ fullName, newPassword: newPassword || null })
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.message || "Cập nhật thất bại.");

    saveSession(token, data.user);
    document.getElementById("profileNewPass").value = "";
    showToast(data.message);
  } catch {
    showToast("Lỗi khi cập nhật hồ sơ.");
  }
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  token = null;
  currentUser = null;
  localStorage.removeItem("foodstore_token");
  localStorage.removeItem("foodstore_user");
  profileOverlay.classList.remove("show");
  document.getElementById("adminPanel").hidden = true;
  updateAccountButton();
  showToast("Đã đăng xuất tài khoản.");
});

// 4. KHU VỰC QUẢN TRỊ ADMIN (THỐNG KÊ, CRUD MÓN ĂN, DUYỆT ĐƠN)
let adminAllFoods = [];

async function openAdmin() {
  if (!currentUser || currentUser.role !== "Admin") return;
  document.getElementById("adminPanel").hidden = false;
  await loadAdminStats();
  await loadAdminFoods();
  await loadAdminOrders();
}

document.getElementById("closeAdmin").addEventListener("click", () => document.getElementById("adminPanel").hidden = true);

document.querySelectorAll(".auth-tab[data-admin-tab]").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".auth-tab[data-admin-tab]").forEach(b => b.classList.toggle("active", b === btn));
    const tab = btn.dataset.adminTab;
    document.getElementById("adminFoodsTab").hidden = tab !== "foods";
    document.getElementById("adminOrdersTab").hidden = tab !== "orders";
  });
});

async function loadAdminStats() {
  try {
    const res = await fetch(`${API_URL}/stats/summary`, { headers: authHeaders() });
    if (!res.ok) return;
    const s = await res.json();
    document.getElementById("adminFoodCount").textContent = s.totalProducts;
    document.getElementById("adminOrderCount").textContent = s.totalOrders;
    document.getElementById("adminUserCount").textContent = s.totalUsers;
    document.getElementById("adminRevenue").textContent = money(s.totalRevenue);
  } catch {}
}

async function loadAdminFoods() {
  const res = await fetch(`${API_URL}/products?page=1&pageSize=100`);
  const data = await res.json();
  adminAllFoods = data.items;
  document.getElementById("adminFoodList").innerHTML = adminAllFoods.map(f => `
    <div class="admin-food-row">
      <div><b>${f.name}</b> (${f.categoryID})<br><span>${money(f.price)}</span></div>
      <div class="admin-row-actions">
        <button type="button" class="btn-edit" data-admin-edit="${f.productID}">Sửa</button>
        <button type="button" data-admin-delete="${f.productID}">Xóa</button>
      </div>
    </div>`).join("");
}

document.getElementById("adminFoodForm").addEventListener("submit", async e => {
  e.preventDefault();
  const editId = document.getElementById("editFoodId").value;
  const payload = {
    name: document.getElementById("adminFoodName").value.trim(),
    price: Number(document.getElementById("adminFoodPrice").value),
    categoryID: document.getElementById("adminFoodCategory").value,
    description: document.getElementById("adminFoodDesc").value.trim(),
    imageURL: document.getElementById("adminFoodImage").value.trim()
  };

  const url = editId ? `${API_URL}/products/${editId}` : `${API_URL}/products`;
  const method = editId ? "PUT" : "POST";

  try {
    const res = await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(payload) });
    const data = await res.json();
    if (!res.ok) return showToast(data.message || "Thao tác thất bại.");

    resetAdminFoodForm();
    await fetchFoods(currentPage);
    await loadAdminFoods();
    await loadAdminStats();
    showToast(data.message);
  } catch {
    showToast("Lỗi kết nối API quản trị.");
  }
});

function resetAdminFoodForm() {
  document.getElementById("adminFoodForm").reset();
  document.getElementById("editFoodId").value = "";
  document.getElementById("adminFoodSubmitBtn").textContent = "+ Thêm món";
  document.getElementById("cancelEditFoodBtn").hidden = true;
}

document.getElementById("cancelEditFoodBtn").addEventListener("click", resetAdminFoodForm);

document.getElementById("adminFoodList").addEventListener("click", async e => {
  const editBtn = e.target.closest("[data-admin-edit]");
  if (editBtn) {
    const food = adminAllFoods.find(x => x.productID === Number(editBtn.dataset.adminEdit));
    if (!food) return;
    document.getElementById("editFoodId").value = food.productID;
    document.getElementById("adminFoodName").value = food.name;
    document.getElementById("adminFoodPrice").value = food.price;
    document.getElementById("adminFoodCategory").value = food.categoryID;
    document.getElementById("adminFoodDesc").value = food.description || "";
    document.getElementById("adminFoodImage").value = food.imageURL || "";
    document.getElementById("adminFoodSubmitBtn").textContent = "Lưu cập nhật";
    document.getElementById("cancelEditFoodBtn").hidden = false;
    return;
  }

  const delBtn = e.target.closest("[data-admin-delete]");
  if (delBtn && confirm("Bạn có chắc muốn xóa vĩnh viễn món này khỏi SQL Server?")) {
    const res = await fetch(`${API_URL}/products/${delBtn.dataset.adminDelete}`, { method: "DELETE", headers: authHeaders() });
    const data = await res.json();
    if (!res.ok) return showToast(data.message || "Không thể xóa món.");
    await fetchFoods(1);
    await loadAdminFoods();
    await loadAdminStats();
    showToast(data.message);
  }
});

async function loadAdminOrders() {
  const res = await fetch(`${API_URL}/orders`, { headers: authHeaders() });
  if (!res.ok) return;
  const orders = await res.json();
  document.getElementById("adminOrderList").innerHTML = orders.map(o => `
    <div class="admin-food-row">
      <div>
        <b>Đơn #${o.orderID} - ${o.customerName}</b> (${o.phone})<br>
        <small style="color:var(--muted)">${o.shippingAddress} • ${new Date(o.orderDate).toLocaleString("vi-VN")}</small><br>
        <span>${money(o.totalAmount)}</span>
      </div>
      <select class="status-select" data-order-status="${o.orderID}">
        ${["Chờ xác nhận", "Đang giao", "Hoàn thành", "Đã hủy"].map(st => `<option value="${st}" ${o.status === st ? "selected" : ""}>${st}</option>`).join("")}
      </select>
    </div>`).join("");
}

document.getElementById("adminOrderList").addEventListener("change", async e => {
  const sel = e.target.closest("[data-order-status]");
  if (!sel) return;
  const res = await fetch(`${API_URL}/orders/${sel.dataset.orderStatus}/status`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify({ status: sel.value })
  });
  if (res.ok) {
    await loadAdminStats();
    showToast("Đã cập nhật trạng thái đơn hàng!");
  }
});

document.getElementById("menuToggle").addEventListener("click", () => document.getElementById("navLinks").classList.toggle("open"));
document.querySelectorAll("#navLinks a").forEach(a => a.addEventListener("click", () => document.getElementById("navLinks").classList.remove("open")));

// Khởi chạy ứng dụng
updateAccountButton();
fetchFoods(1);
renderCart();