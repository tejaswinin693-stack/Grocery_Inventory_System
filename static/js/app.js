document.addEventListener("DOMContentLoaded", () => {
    const menuToggle = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");
    if (menuToggle && sidebar) {
        menuToggle.addEventListener("click", () => {
            sidebar.classList.toggle("open");
        });
    }
});

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add("open");
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove("open");
}

function openAddProductModal() {
    openModal("addProductModal");
}

function openEditProductModal(id, code, name, category, price, stock, unit, threshold, expiryDate) {
    document.getElementById("editProductForm").action = `/products/edit/${id}`;
    document.getElementById("edit_product_code").value = code;
    document.getElementById("edit_name").value = name;
    document.getElementById("edit_category").value = category;
    document.getElementById("edit_price").value = price;
    document.getElementById("edit_stock").value = stock;
    document.getElementById("edit_unit").value = unit;
    document.getElementById("edit_threshold").value = threshold;
    document.getElementById("edit_expiry").value = expiryDate || "";
    openModal("editProductModal");
}

let billCart = [];

function filterPosProducts() {
    const query = document.getElementById("posSearch").value.trim().toLowerCase();
    const rows = document.querySelectorAll("#posProductTable tbody tr");
    rows.forEach((row) => {
        const text = row.getAttribute("data-search") || "";
        row.style.display = text.includes(query) ? "" : "none";
    });
}

function showBillError(message) {
    const errorBox = document.getElementById("billError");
    if (!errorBox) return;
    if (message) {
        errorBox.textContent = message;
        errorBox.style.display = "block";
    } else {
        errorBox.style.display = "none";
    }
}

function addToBill(productId, productCode, productName, price, maxStock, unit) {
    showBillError("");
    const existing = billCart.find((item) => item.product_id === productId);

    if (existing) {
        if (existing.quantity + 1 > maxStock) {
            showBillError(`Cannot add more '${productName}'. Only ${maxStock} ${unit} in stock.`);
            return;
        }
        existing.quantity += 1;
    } else {
        if (maxStock <= 0) {
            showBillError(`'${productName}' is out of stock.`);
            return;
        }
        billCart.push({
            product_id: productId,
            product_code: productCode,
            product_name: productName,
            unit_price: price,
            max_stock: maxStock,
            unit: unit,
            quantity: 1,
        });
    }
    renderBillCart();
}

function updateCartQuantity(productId, newQty) {
    showBillError("");
    const qty = parseFloat(newQty);
    const item = billCart.find((i) => i.product_id === productId);
    if (!item) return;

    if (isNaN(qty) || qty <= 0) {
        removeFromBill(productId);
        return;
    }

    if (qty > item.max_stock) {
        showBillError(`Insufficient stock for '${item.product_name}'. Available: ${item.max_stock} ${item.unit}.`);
        item.quantity = item.max_stock;
    } else {
        item.quantity = qty;
    }
    renderBillCart();
}

function removeFromBill(productId) {
    billCart = billCart.filter((item) => item.product_id !== productId);
    renderBillCart();
}

function clearBill() {
    billCart = [];
    showBillError("");
    renderBillCart();
}

function renderBillCart() {
    const tbody = document.getElementById("billItemsBody");
    const totalEl = document.getElementById("billGrandTotal");
    const submitBtn = document.getElementById("generateBillBtn");

    if (!tbody || !totalEl || !submitBtn) return;

    if (billCart.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">No items added yet.</td></tr>`;
        totalEl.textContent = "₹0.00";
        submitBtn.disabled = true;
        return;
    }

    let grandTotal = 0;
    tbody.innerHTML = billCart
        .map((item) => {
            const subtotal = item.unit_price * item.quantity;
            grandTotal += subtotal;
            return `
                <tr>
                    <td>
                        <strong>${item.product_name}</strong><br>
                        <small class="text-muted">₹${item.unit_price.toFixed(2)} / ${item.unit}</small>
                    </td>
                    <td>
                        <input
                            type="number"
                            class="qty-input"
                            step="0.5"
                            min="0.5"
                            max="${item.max_stock}"
                            value="${item.quantity}"
                            onchange="updateCartQuantity(${item.product_id}, this.value)"
                        >
                    </td>
                    <td><strong>₹${subtotal.toFixed(2)}</strong></td>
                    <td>
                        <button type="button" class="btn btn-danger btn-sm" onclick="removeFromBill(${item.product_id})">&times;</button>
                    </td>
                </tr>
            `;
        })
        .join("");

    totalEl.textContent = `₹${grandTotal.toFixed(2)}`;
    submitBtn.disabled = false;
}

async function submitSale() {
    if (billCart.length === 0) return;

    const customerName = document.getElementById("customerName").value.trim() || "Walk-in Customer";
    const submitBtn = document.getElementById("generateBillBtn");
    submitBtn.disabled = true;
    submitBtn.textContent = "Processing...";
    showBillError("");

    try {
        const response = await fetch("/api/sales", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                customer_name: customerName,
                items: billCart.map((i) => ({
                    product_id: i.product_id,
                    quantity: i.quantity,
                })),
            }),
        });

        const data = await response.json();
        if (!response.ok) {
            showBillError(data.error || "Failed to complete sale.");
            submitBtn.disabled = false;
            submitBtn.textContent = "Complete Sale & Print Bill";
            return;
        }

        renderReceiptModal(data.bill);
        openModal("receiptModal");
    } catch (err) {
        showBillError("Network error while completing sale.");
        submitBtn.disabled = false;
        submitBtn.textContent = "Complete Sale & Print Bill";
    }
}

async function viewBillDetails(saleId) {
    try {
        const response = await fetch(`/api/sales/${saleId}`);
        const bill = await response.json();
        if (!response.ok) {
            alert(bill.error || "Could not load bill details.");
            return;
        }
        renderReceiptModal(bill);
        openModal("receiptModal");
    } catch (err) {
        alert("Failed to load bill details.");
    }
}

function renderReceiptModal(bill) {
    const container = document.getElementById("receiptContent");
    if (!container) return;

    const rowsHtml = bill.items
        .map(
            (item) => `
            <tr>
                <td>${item.product_name}<br><small class="text-muted">${item.product_code}</small></td>
                <td>${item.quantity} ${item.unit}</td>
                <td>₹${Number(item.unit_price).toFixed(2)}</td>
                <td><strong>₹${Number(item.subtotal).toFixed(2)}</strong></td>
            </tr>
        `
        )
        .join("");

    container.innerHTML = `
        <div class="receipt-box">
            <div class="receipt-header">
                <h3>🛒 FreshMart Grocery</h3>
                <p class="text-muted">Customer Cash Memo</p>
            </div>
            <div class="receipt-meta">
                <div>
                    <strong>Bill No:</strong> ${bill.bill_number}<br>
                    <strong>Customer:</strong> ${bill.customer_name}
                </div>
                <div>
                    <strong>Date:</strong> ${bill.created_at}
                </div>
            </div>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Item</th>
                        <th>Qty</th>
                        <th>Rate</th>
                        <th>Amount</th>
                    </tr>
                </thead>
                <tbody>
                    ${rowsHtml}
                </tbody>
            </table>
            <div class="bill-total-row" style="margin-top: 14px; padding-top: 10px; border-top: 1px solid #e5e7eb;">
                <strong>Total Paid:</strong>
                <strong class="text-green">₹${Number(bill.total_amount).toFixed(2)}</strong>
            </div>
        </div>
    `;
}

function closeReceiptAndReload() {
    closeModal("receiptModal");
    window.location.reload();
}
