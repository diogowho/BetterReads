// chama a API, guarda o JWT num cookie e redireciona para a página inicial
const form = document.querySelector("#auth-form");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  let res = await fetch(form.dataset.endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  let body = await res.json();
  if (!res.ok) {
    alert(body.message || "Erro");
    return;
  }
  // o registo não devolve token, faz login a seguir
  if (form.dataset.endpoint === "/api/auth/register") {
    res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: data.email, password: data.password }),
    });
    body = await res.json();
  }
  document.cookie = `token=${body.token}; path=/`;
  window.location.href = "/";
});
