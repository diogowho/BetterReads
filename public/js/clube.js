const pagina = document.querySelector("#pagina-clube");
const clubId = Number(pagina.dataset.club);

const btnJoin = document.querySelector("#btn-join");
if (btnJoin) {
  btnJoin.addEventListener("click", async () => {
    const res = await fetch(`/api/clubs/${clubId}/join`, { method: "POST" });
    if (res.ok) window.location.reload();
    else alert((await res.json()).message);
  });
}

// chat em tempo real para membros
const chat = document.querySelector("#chat");
if (chat) {
  const token = (document.cookie.match(/token=([^;]+)/) || [])[1];
  const socket = io({ auth: { token } });
  const mensagens = document.querySelector("#mensagens");
  socket.emit("join", clubId, (ack) => {
    if (ack && ack.error) console.warn(ack.error);
  });
  socket.on("message", (msg) => {
    const p = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = msg.user ? msg.user.name : "?";
    p.appendChild(strong);
    p.appendChild(document.createTextNode(": " + msg.text));
    mensagens.appendChild(p);
    mensagens.scrollTop = mensagens.scrollHeight;
  });
  document.querySelector("#chat-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.querySelector("#chat-text");
    const text = input.value.trim();
    if (!text) return;
    socket.emit("message", { clubId, text }, (ack) => {
      if (ack && ack.error) alert(ack.error);
    });
    input.value = "";
  });
}

// formulários de gestão (dono ou admin)
const formBook = document.querySelector("#form-book");
if (formBook) {
  formBook.addEventListener("submit", async (e) => {
    e.preventDefault();
    const bookId = Number(new FormData(e.target).get("bookId"));
    const res = await fetch(`/api/clubs/${clubId}/book`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookId }),
    });
    if (res.ok) window.location.reload();
    else alert((await res.json()).message);
  });
}

const formSessao = document.querySelector("#form-sessao");
if (formSessao) {
  formSessao.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    const res = await fetch(`/api/clubs/${clubId}/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionDate: data.sessionDate,
        bookId: data.bookId ? Number(data.bookId) : null,
      }),
    });
    if (res.ok) window.location.reload();
    else alert((await res.json()).message);
  });
}

document.querySelectorAll("[data-del-session]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const res = await fetch(
      `/api/clubs/${clubId}/sessions/${btn.dataset.delSession}`,
      { method: "DELETE" },
    );
    if (res.ok || res.status === 204) window.location.reload();
  });
});

const btnDelClub = document.querySelector("#btn-del-club");
if (btnDelClub) {
  btnDelClub.addEventListener("click", async () => {
    if (!confirm("Apagar este clube?")) return;
    const res = await fetch(`/api/clubs/${clubId}`, { method: "DELETE" });
    if (res.ok || res.status === 204) window.location.href = "/clubes";
    else alert((await res.json()).message);
  });
}
