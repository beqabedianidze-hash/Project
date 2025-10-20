const BASE_URL = "https://restaurant.stepprojects.ge/api";
const PRODUCTS_ALL_URL = `${BASE_URL}/Products/GetAll`;
const PRODUCTS_FILTER_URL = `${BASE_URL}/Products/GetFiltered`;
const CATEGORY_URL = `${BASE_URL}/Categories/GetCategory`;
const BASKETS_URL = `${BASE_URL}/Baskets`;


const productContainer = document.getElementById("product-container");
const cartCountEl = document.querySelector(".cart-count");
const categoryTabs = document.getElementById("categoryTabs");


const spiceRange = document.getElementById("spice-range");
const spiceLabel = document.getElementById("spice-label");
const noNuts = document.getElementById("no-nuts");
const vegetarian = document.getElementById("vegetarian");
const applyBtn = document.getElementById("apply-btn");
const resetBtn = document.getElementById("reset-btn");


const cartBody = document.getElementById("cart-body");
const cartTotalEl = document.getElementById("cart-total");


async function fetchAllProducts() {
  try {
    const res = await fetch(PRODUCTS_ALL_URL);
    const data = await res.json();
    renderProducts(data);
  } catch (err) {
    console.error("❌ Error loading products:", err);
  }
}


async function fetchProductsByCategory(categoryId) {
  try {
    const res = await fetch(`${CATEGORY_URL}/${categoryId}`);
    const data = await res.json();
    if (data && data.products) renderProducts(data.products);
  } catch (err) {
    console.error("❌ Category fetch error:", err);
  }
}


async function fetchProducts(filters = {}) {
  const sp = Number.isInteger(filters.spiciness) ? filters.spiciness : 0;
  const url = `${PRODUCTS_FILTER_URL}?vegeterian=${!!filters.vegeterian}&nuts=${!!filters.nuts}&spiciness=${sp}`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    renderProducts(data);
  } catch (err) {
    console.error("❌ Error loading filtered products:", err);
  }
}


function renderProducts(products) {
  if (!productContainer) return;
  productContainer.innerHTML = "";

  if (!products || !products.length) {
    productContainer.innerHTML = `<p style="grid-column:1/-1;text-align:center;">No products found.</p>`;
    return;
  }

  products.forEach(p => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <img src="${p.image}" alt="${p.name}">
      <div class="card-content">
        <h3>${p.name}</h3>
        <p class="spice">Spiciness: ${p.spiciness}</p>
        <div class="icons">
          <label class="checkbox-label">
            <input type="checkbox" ${p.nuts ? "checked" : ""} disabled />
            <span class="checkmark nuts"></span> Nuts
          </label>
          <label class="checkbox-label">
            <input type="checkbox" ${p.vegeterian ? "checked" : ""} disabled />
            <span class="checkmark veg"></span> Vegetarian
          </label>
        </div>
      </div>
      <div class="card-footer">
        <div class="price">$ ${p.price}</div>
        <button class="add-btn" data-id="${p.id}">Add to cart</button>
      </div>
    `;
    productContainer.appendChild(card);
  });

  
  document.querySelectorAll(".add-btn").forEach(btn => {
    btn.addEventListener("click", () => addToCart(+btn.dataset.id));
  });
}

async function getCartItems() {
  try {
    const res = await fetch(`${BASKETS_URL}/GetAll`);
    const items = await res.json();
    return items || [];
  } catch {
    return [];
  }
}

async function updateCartCount() {
  const items = await getCartItems();
  const totalQty = items.reduce((s, it) => s + (it.quantity || 0), 0);
  if (cartCountEl) cartCountEl.textContent = totalQty;
}

async function addToCart(productId) {
  try {
    const res = await fetch(`${BASKETS_URL}/AddToBasket`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity: 1, price: 0, productId })
    });
    if (!res.ok) throw new Error("AddToBasket failed");
    await updateCartCount();
  } catch (e) {
    console.error(e);
  }
}

async function updateCartItem(productId, quantity) {
  try {
    const res = await fetch(`${BASKETS_URL}/UpdateBasket`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity, price: 0, productId })
    });
    if (!res.ok) throw new Error("UpdateBasket failed");
  } catch (e) {
    console.error(e);
  }
}

async function deleteCartItem(productId) {
  try {
    const res = await fetch(`${BASKETS_URL}/DeleteProduct/${productId}`, { method: "DELETE" });
    if (!res.ok) throw new Error("DeleteProduct failed");
    await updateCartCount();
  } catch (e) {
    console.error(e);
  }
}


async function renderCart() {
  if (!cartBody) return;
  const items = await getCartItems();
  cartBody.innerHTML = "";
  let total = 0;

  if (!items.length) {
    cartBody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:20px;">🛒 Your cart is empty</td></tr>`;
    if (cartTotalEl) cartTotalEl.textContent = "$0.00";
    return;
  }

  items.forEach(it => {
    const qty = it.quantity || 1;
    const price = it.product.price;
    const rowTotal = price * qty;
    total += rowTotal;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="cart-product">
        <img src="${it.product.image}" alt="${it.product.name}">
        <div class="cart-name">${it.product.name}</div>
      </td>
      <td>
        <div class="qty-box">
          <button class="qty-btn" data-action="dec" data-id="${it.product.id}">-</button>
          <span>${qty}</span>
          <button class="qty-btn" data-action="inc" data-id="${it.product.id}">+</button>
        </div>
      </td>
      <td>$${price.toFixed(2)}</td>
      <td>$${rowTotal.toFixed(2)}</td>
      <td>
        <button class="delete-btn" data-id="${it.product.id}">X</button>
      </td>
    `;
    cartBody.appendChild(tr);
  });

  if (cartTotalEl) cartTotalEl.textContent = `$${total.toFixed(2)}`;

 
  document.querySelectorAll(".qty-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = +btn.dataset.id;
      const action = btn.dataset.action;
      const itemsNow = await getCartItems();
      const item = itemsNow.find(x => x.product.id === id);
      if (!item) return;
      const newQty = action === "inc" ? item.quantity + 1 : Math.max(1, item.quantity - 1);
      await updateCartItem(id, newQty);
      renderCart();
    });
  });


  document.querySelectorAll(".delete-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = +btn.dataset.id;
      await deleteCartItem(id);
      renderCart();
    });
  });
}


if (spiceRange) {
  spiceRange.addEventListener("input", () => {
    const v = +spiceRange.value;
    spiceLabel.textContent = v === 0 ? "Not Chosen" : v;
  });
}

applyBtn?.addEventListener("click", () => {
  const filters = {
    spiciness: +spiceRange.value,
    nuts: noNuts.checked,
    vegeterian: vegetarian.checked
  };
  fetchProducts(filters);
});

resetBtn?.addEventListener("click", () => {
  spiceRange.value = 0;
  spiceLabel.textContent = "Not Chosen";
  noNuts.checked = false;
  vegetarian.checked = false;
  fetchAllProducts();
});


if (categoryTabs) {
  categoryTabs.querySelectorAll("button").forEach(btn => {
    btn.addEventListener("click", () => {
      categoryTabs.querySelectorAll("button").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      const id = btn.dataset.id;
      if (id === "all") fetchAllProducts();
      else fetchProductsByCategory(id);
    });
  });
}


(async function init() {
  if (productContainer) {
    await fetchAllProducts();
    await updateCartCount();
  }
  if (cartBody) {
    await renderCart();
    await updateCartCount();
  }
})();
