// envia uma crítica para a API e recarrega a página
const reviewForm = document.querySelector("#review-form");
if (reviewForm) {
  reviewForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(reviewForm));
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookId: Number(reviewForm.dataset.book),
        rating: Number(data.rating),
        text: data.text,
      }),
    });
    const body = await res.json();
    if (res.ok) {
      window.location.reload();
    } else {
      alert(body.message);
    }
  });
}

// adiciona o livro a uma lista personalizada do utilizador
const btnAddLista = document.querySelector("#btn-add-lista");
if (btnAddLista) {
  btnAddLista.addEventListener("click", async () => {
    const listId = Number(document.querySelector("#select-lista").value);
    const bookId = Number(btnAddLista.dataset.book);
    const res = await fetch("/api/lists/me");
    const lists = await res.json();
    const list = lists.find((l) => l.id === listId);
    const bookIds = list.books.map((b) => b.id);
    if (!bookIds.includes(bookId)) bookIds.push(bookId);
    const r = await fetch(`/api/lists/${listId}/books`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookIds }),
    });
    alert(r.ok ? "Livro adicionado à lista" : (await r.json()).message);
  });
}

// marca o livro na estante do utilizador autenticado
const botoesEstante = document.querySelectorAll("[data-status]");
botoesEstante.forEach((btn) => {
  btn.addEventListener("click", async () => {
    const res = await fetch(`/api/shelves/${btn.dataset.book}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: btn.dataset.status }),
    });
    if (res.ok) {
      document.querySelector("#estado-estante").textContent =
        btn.dataset.status;
    } else {
      const body = await res.json();
      alert(body.message);
    }
  });
});
