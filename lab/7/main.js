import { ItemCompra, ControleOrcamento } from "./models.js";
import { ComprasApi } from "./api.js";

const orcamento = new ControleOrcamento(100);
const api = new ComprasApi("https://jsonplaceholder.typicode.com/posts");

let itens = [];

const inputNome = document.querySelector("#nome");
const inputPreco = document.querySelector("#preco");
const inputQuantidade = document.querySelector("#quantidade");
const inputCategoria = document.querySelector("#categoria");
const btnAdicionar = document.querySelector("#btn-adicionar");
const btnDesfazer = document.querySelector("#btn-desfazer");
const btnLimpar = document.querySelector("#btn-limpar");

const mensagemEl = document.querySelector("#mensagem");
const qtdItensEl = document.querySelector("#qtd-itens");
const totalEl = document.querySelector("#total");
const saldoEl = document.querySelector("#saldo");
const descontoEl = document.querySelector("#desconto");
const statusEl = document.querySelector("#status-orcamento");
const listaEl = document.querySelector("#lista");

function atualizarTela() {
  listaEl.textContent = "";

  for (const item of itens) {
    const li = document.createElement("li");
    li.textContent = item.formatarTexto();
    listaEl.appendChild(li);
  }

  const resumo = orcamento.calcularResumo(itens);

  qtdItensEl.textContent = resumo.quantidadeItens;
  totalEl.textContent = `R$ ${resumo.total.toFixed(2)}`;
  saldoEl.textContent = `R$ ${resumo.saldo.toFixed(2)}`;

  if (resumo.estourado) {
    statusEl.textContent = "Orçamento estourado!";
    statusEl.classList.add("alerta");
  } else {
    statusEl.textContent = "Dentro do orçamento";
    statusEl.classList.remove("alerta");
  }

  if (resumo.valorComDesconto !== null) {
    descontoEl.textContent = `Desconto de 10% aplicado! Valor final: R$ ${resumo.valorComDesconto.toFixed(2)}`;
  } else {
    descontoEl.textContent = "";
  }
}

async function carregarLista() {
  mensagemEl.textContent = "Carregando lista...";

  try {
    const dados = await api.listar(5);
    itens = dados.map((dado) => new ItemCompra(dado));

    if (itens.length === 0) {
      mensagemEl.textContent = "Nenhum item na lista.";
    } else {
      mensagemEl.textContent = "";
    }
  } catch (erro) {
    mensagemEl.textContent = erro.message || "Erro ao carregar a lista.";
  } finally {
    atualizarTela();
  }
}

btnAdicionar.addEventListener("click", async () => {
  const nome = inputNome.value.trim();
  const preco = Number(inputPreco.value);
  const quantidade = Number(inputQuantidade.value);
  const categoriaValor = inputCategoria.value.trim();

  if (
    nome === "" ||
    preco <= 0 ||
    Number.isNaN(preco) ||
    quantidade < 1 ||
    Number.isNaN(quantidade)
  ) {
    mensagemEl.textContent =
      "Informe nome válido, preço maior que zero e quantidade mínima 1.";
    return;
  }

  const payload = {
    nome,
    preco,
    quantidade,
    detalhes: categoriaValor ? { categoria: categoriaValor } : null,
  };

  mensagemEl.textContent = "Salvando item...";

  try {
    const itemCriado = await api.criar(payload);
    itens = [...itens, new ItemCompra(itemCriado)];

    mensagemEl.textContent = "";
    inputNome.value = "";
    inputPreco.value = "";
    inputQuantidade.value = "1";
    inputCategoria.value = "";
    inputNome.focus();

    atualizarTela();
  } catch (erro) {
    mensagemEl.textContent = erro.message || "Erro ao salvar item.";
  }
});

btnDesfazer.addEventListener("click", () => {
  itens = itens.slice(0, -1);
  atualizarTela();
});

btnLimpar.addEventListener("click", () => {
  itens = [];
  mensagemEl.textContent = "";
  atualizarTela();
});

carregarLista();
