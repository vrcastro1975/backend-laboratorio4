const searchForm = document.getElementById("search-form");
const listingResults = document.getElementById("listing-results");
const paginationInfo = document.getElementById("pagination-info");
const listingDetail = document.getElementById("listing-detail");
const reviewForm = document.getElementById("review-form");
const reviewResponse = document.getElementById("review-response");
const reviewListingIdInput = document.getElementById("review-listing-id");

const renderListings = (payload) => {
  paginationInfo.textContent = `Página ${payload.pagination.page} de ${payload.pagination.totalPages}. Total: ${payload.pagination.total}`;

  listingResults.innerHTML = payload.items
    .map(
      (item) => `
        <li class="listing-item">
          <strong>${item.name}</strong>
          <p>${item.summary || ""}</p>
          <button data-id="${item.id}" class="btn-detail">Ver detalle</button>
        </li>
      `
    )
    .join("");

  document.querySelectorAll(".btn-detail").forEach((button) => {
    button.addEventListener("click", async () => {
      const id = button.getAttribute("data-id");
      reviewListingIdInput.value = id;
      await loadListingDetail(id);
    });
  });
};

const loadListingDetail = async (id) => {
  const response = await fetch(`/api/listings/${id}`);
  const payload = await response.json();

  if (!response.ok) {
    listingDetail.innerHTML = `<p>Error: ${payload.message ?? "No disponible"}</p>`;
    return;
  }

  listingDetail.innerHTML = `
    <h3>${payload.name}</h3>
    <p><strong>Dirección:</strong> ${payload.address}</p>
    <p><strong>Camas:</strong> ${payload.beds} | <strong>Baños:</strong> ${payload.bathrooms}</p>
    <p>${payload.description || ""}</p>
    <h4>Últimas reseñas</h4>
    <ul>
      ${
        payload.latestReviews.length
          ? payload.latestReviews
              .map(
                (review) =>
                  `<li><strong>${review.name}</strong> (${new Date(
                    review.date
                  ).toLocaleString()}): ${review.comments}</li>`
              )
              .join("")
          : "<li>Sin reseñas</li>"
      }
    </ul>
  `;
};

searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const country = document.getElementById("country").value.trim();
  const page = document.getElementById("page").value || "1";
  const pageSize = document.getElementById("page-size").value || "5";

  const query = new URLSearchParams({
    page,
    pageSize,
  });
  if (country) {
    query.set("country", country);
  }

  const response = await fetch(`/api/listings?${query.toString()}`);
  const payload = await response.json();
  renderListings(payload);
});

reviewForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const listingId = reviewListingIdInput.value.trim();
  const name = document.getElementById("review-name").value.trim();
  const comments = document.getElementById("review-comments").value.trim();

  const response = await fetch(`/api/listings/${listingId}/reviews`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name, comments }),
  });
  const payload = await response.json();

  reviewResponse.textContent = JSON.stringify(payload, null, 2);
  if (response.ok) {
    await loadListingDetail(listingId);
  }
});
