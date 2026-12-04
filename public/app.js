const form = document.getElementById("parcel-form");
const trackingInput = document.getElementById("tracking");
const priceInput = document.getElementById("price");
const formMessage = document.getElementById("form-message");
const parcelList = document.getElementById("parcel-list");
const notificationList = document.getElementById("notification-list");
const notificationCount = document.getElementById("notification-count");
const refreshButton = document.getElementById("refresh-button");

function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric", month: "long", day: "numeric",
    hour: "numeric", minute: "2-digit"
  }).format(new Date(value));
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);
}
function statusClass(status) {
  return String(status || "").toLowerCase();
}
function renderParcels(parcels) {
  if (!parcels.length) {
    parcelList.innerHTML = '<div class="empty-state">Your registered parcels will appear here.</div>';
    return;
  }
  parcelList.innerHTML = parcels.map(parcel => {
    const dateText = parcel.receivedAt
      ? `Received ${formatDate(parcel.receivedAt)}`
      : `Registered ${formatDate(parcel.createdAt)}`;
    return `<article class="parcel-card">
      <div class="parcel-top">
        <div class="tracking-number">${escapeHtml(parcel.trackingNumber)}</div>
        <span class="status ${statusClass(parcel.status)}">${escapeHtml(parcel.status)}</span>
      </div>
      <div class="parcel-meta">Parcel price: ₱${Number(parcel.price).toLocaleString("en-PH", {minimumFractionDigits: 2, maximumFractionDigits: 2})}<br>${dateText}</div>
    </article>`;
  }).join("");
}
function renderNotifications(parcels) {
  const received = parcels.filter(p => p.status === "Received" && p.receivedAt);
  notificationCount.textContent = received.length;
  if (!received.length) {
    notificationList.innerHTML = '<div class="empty-state">No notifications yet. You will see an update here after a parcel transaction is complete.</div>';
    return;
  }
  notificationList.innerHTML = received.map(parcel => `<article class="notification-card">
    <div class="notification-icon">✓</div>
    <div>
      <div class="notification-title">Transaction Complete</div>
      <div class="notification-body">Parcel ${escapeHtml(parcel.trackingNumber)} has been successfully received.</div>
      <div class="notification-time">${formatDate(parcel.receivedAt)}</div>
    </div>
  </article>`).join("");
}
async function loadParcels() {
  try {
    const response = await fetch("/api/parcels");
    if (!response.ok) throw new Error("Could not load parcels.");
    const parcels = await response.json();
    renderParcels(parcels);
    renderNotifications(parcels);
  } catch (error) {
    parcelList.innerHTML = '<div class="empty-state">Could not connect to the PaPo! server. Please refresh.</div>';
  }
}
form.addEventListener("submit", async event => {
  event.preventDefault();
  formMessage.textContent = "";
  formMessage.className = "form-message";
  const button = form.querySelector("button");
  button.disabled = true;
  try {
    const response = await fetch("/api/parcels", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        trackingNumber: trackingInput.value.trim(),
        price: priceInput.value
      })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to register parcel.");
    formMessage.textContent = result.status === "Processing"
      ? "Parcel registered and sent for processing."
      : "Parcel registered. Export PARCELS.CSV to sync your Arduino microSD.";
    form.reset();
    await loadParcels();
  } catch (error) {
    formMessage.textContent = error.message;
    formMessage.classList.add("error");
  } finally {
    button.disabled = false;
  }
});
refreshButton.addEventListener("click", loadParcels);
loadParcels();
// Poll for Arduino completion messages so the mobile page updates without manual refresh.
setInterval(loadParcels, 3000);
