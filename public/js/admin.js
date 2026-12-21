function mostrarErro(res, body) {
  alert(body.message || "Erro");
}

async function postJson(url, method, payload) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    mostrarErro(res, body);
    return false;
  }
  return true;
}

// formulário de livro (criar ou editar)
const formLivro = document.querySelector("#form-livro");
if (formLivro) {
  formLivro.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(formLivro);
    const payload = {
      title: fd.get("title"),
      isbn: fd.get("isbn"),
      authorIds: fd.getAll("authorIds").map(Number),
      genreIds: fd.getAll("genreIds").map(Number),
    };
    if (fd.get("publicationYear"))
      payload.publicationYear = Number(fd.get("publicationYear"));
    if (fd.get("pages")) payload.pages = Number(fd.get("pages"));
    if (fd.get("synopsis")) payload.synopsis = fd.get("synopsis");
    if (fd.get("coverUrl")) payload.coverUrl = fd.get("coverUrl");
    const id = formLivro.dataset.id;
    const ok = await postJson(
      id ? `/api/books/${id}` : "/api/books",
      id ? "PUT" : "POST",
      payload,
    );
    if (ok) window.location.href = "/admin/livros";
  });
}

// importar livro da Open Library pelo ISBN
const formImport = document.querySelector("#form-import");
if (formImport) {
  formImport.addEventListener("submit", async (e) => {
    e.preventDefault();
    const isbn = new FormData(e.target).get("isbn");
    const ok = await postJson("/api/books/import", "POST", { isbn });
    if (ok) window.location.reload();
  });
}

const formAutor = document.querySelector("#form-autor");
if (formAutor) {
  formAutor.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ok = await postJson("/api/authors", "POST", {
      name: new FormData(e.target).get("name"),
    });
    if (ok) window.location.reload();
  });
}
const formGenero = document.querySelector("#form-genero");
if (formGenero) {
  formGenero.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ok = await postJson("/api/genres", "POST", {
      name: new FormData(e.target).get("name"),
    });
    if (ok) window.location.reload();
  });
}

// botões de apagar
function ligaBotoes(seletor, url) {
  document.querySelectorAll(seletor).forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset[Object.keys(btn.dataset)[0]];
      const res = await fetch(`${url}/${id}`, { method: "DELETE" });
      if (res.ok || res.status === 204) window.location.reload();
      else mostrarErro(res, await res.json());
    });
  });
}

ligaBotoes("[data-del-book]", "/api/books");
ligaBotoes("[data-del-autor]", "/api/authors");
ligaBotoes("[data-del-genero]", "/api/genres");
ligaBotoes("[data-del-club]", "/api/clubs");
ligaBotoes("[data-del-review]", "/api/reviews");
