// remover livro da estante
document.querySelectorAll("[data-remove]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const res = await fetch(`/api/shelves/${btn.dataset.remove}`, {
      method: "DELETE",
    });
    if (res.ok || res.status === 204) window.location.reload();
    else alert((await res.json()).message);
  });
});

// criar lista nova
document.querySelector("#nova-lista").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = new FormData(e.target).get("name");
  const res = await fetch("/api/lists", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (res.ok) window.location.reload();
  else alert((await res.json()).message);
});

// apagar lista
document.querySelectorAll("[data-delete-list]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const res = await fetch(`/api/lists/${btn.dataset.deleteList}`, {
      method: "DELETE",
    });
    if (res.ok || res.status === 204) window.location.reload();
    else alert((await res.json()).message);
  });
});
