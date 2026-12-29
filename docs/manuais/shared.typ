#let page-setup() = {
  set page(paper: "a4", margin: 2.5cm)
  set text(size: 11pt, lang: "pt")
  set heading(numbering: "1.1")
}

#let title-block(titulo) = align(center)[
  #text(size: 22pt, weight: "bold")[BetterReads]
  #v(0.5em)
  #text(size: 16pt)[#titulo]
  #v(0.5em)
  #text(size: 12pt)[Universidade Politécnica de Setúbal]
  #v(0.2em)
  #text(size: 12pt)[Programação e Integração de Serviços — CTeSP TPSI]
  #v(0.3em)
  #text(size: 11pt)[Diogo Castro (2024121780), Christian Garcia (2025138837), David Fernandes (2025141513)]
  #v(0.3em)
  #text(size: 11pt)[Docente: Ana Emília Seabra Correia]
  #v(0.3em)
  #text(size: 10pt, style: "italic")[Ano letivo 2026/2027]
]
