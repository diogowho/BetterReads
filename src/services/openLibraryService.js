const OL = "https://openlibrary.org";

// procura livros na Open Library
async function searchBooks(query) {
  const url = `${OL}/search.json?q=${encodeURIComponent(query)}&limit=10&fields=title,author_name,first_publish_year,isbn,cover_i,key`;
  const res = await fetch(url);
  if (!res.ok) {
    const err = new Error("Erro ao contactar a Open Library");
    err.status = 502;
    throw err;
  }
  const data = await res.json();
  return (data.docs || []).map((doc) => ({
    title: doc.title,
    authors: doc.author_name || [],
    firstPublishYear: doc.first_publish_year ?? null,
    isbn: (doc.isbn || [])[0] ?? null,
    coverUrl: doc.cover_i
      ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
      : null,
    openLibraryKey: doc.key,
  }));
}

// vai buscar os dados de um livro à Open Library pelo ISBN
async function fetchBookByIsbn(isbn) {
  const res = await fetch(`${OL}/isbn/${isbn}.json`);
  if (res.status === 404) {
    const err = new Error("Livro não encontrado na Open Library");
    err.status = 404;
    throw err;
  }
  if (!res.ok) {
    const err = new Error("Erro ao contactar a Open Library");
    err.status = 502;
    throw err;
  }
  const book = await res.json();

  // resolve os nomes dos autores a partir das chaves da API
  const authorNames = [];
  for (const a of book.authors || []) {
    const r = await fetch(`${OL}${a.key}.json`);
    if (r.ok) {
      const author = await r.json();
      if (author.name) authorNames.push(author.name);
    }
  }

  let description = book.description ?? null;
  if (description && typeof description === "object")
    description = description.value ?? null;

  const coverId = (book.covers || [])[0];
  return {
    title: book.title,
    firstPublishYear: book.first_publish_year ?? null,
    numberOfPages: book.number_of_pages ?? null,
    description,
    coverUrl: coverId
      ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`
      : null,
    authorNames,
  };
}

module.exports = { searchBooks, fetchBookByIsbn };
