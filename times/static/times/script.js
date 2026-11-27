const API = "/api/times/";
const lista = document.getElementById("lista");
const formulario = document.getElementById("formulario");
const mensagem = document.getElementById("mensagem");
const painel = document.getElementById("painel-cadastro");

const filtro = { conferencia: "", divisao: "" };
const ordemDivisoes = ["Leste", "Norte", "Sul", "Oeste"];

// ---------- Filtros ----------
function configurarFiltro(idGrupo, chave) {
    const grupo = document.getElementById(idGrupo);
    for (const chip of grupo.querySelectorAll(".chip")) {
        chip.onclick = () => {
            grupo.querySelectorAll(".chip").forEach((c) => c.classList.remove("ativo"));
            chip.classList.add("ativo");
            filtro[chave] = chip.dataset.valor;
            carregarTimes();
        };
    }
}
configurarFiltro("filtro-conferencia", "conferencia");
configurarFiltro("filtro-divisao", "divisao");

// ---------- Listar (GET) ----------
async function carregarTimes() {
    const parametros = new URLSearchParams();
    if (filtro.conferencia) parametros.append("conferencia", filtro.conferencia);
    if (filtro.divisao) parametros.append("divisao", filtro.divisao);

    const resposta = await fetch(API + "?" + parametros.toString());
    const dados = await resposta.json();
    const times = dados.times;

    document.getElementById("total-times").textContent = times.length;
    document.getElementById("total-titulos").textContent =
        times.reduce((soma, t) => soma + t.titulos_super_bowl, 0);
    document.getElementById("total-favoritos").textContent =
        times.filter((t) => t.favorito).length;

    lista.innerHTML = "";
    if (times.length === 0) {
        const vazio = document.createElement("p");
        vazio.className = "vazio";
        vazio.textContent = "Nenhum time encontrado com esses filtros.";
        lista.appendChild(vazio);
        return;
    }

    // Agrupa os times por conferência + divisão (ex.: "AFC Norte")
    const grupos = {};
    for (const time of times) {
        const chave = time.conferencia + " " + time.divisao;
        if (!grupos[chave]) grupos[chave] = [];
        grupos[chave].push(time);
    }

    const chaves = Object.keys(grupos).sort((a, b) => {
        const [confA, divA] = a.split(" ");
        const [confB, divB] = b.split(" ");
        if (confA !== confB) return confA.localeCompare(confB);
        return ordemDivisoes.indexOf(divA) - ordemDivisoes.indexOf(divB);
    });

    for (const chave of chaves) {
        const [conf, div] = chave.split(" ");
        const secao = document.createElement("section");
        secao.className = "divisao";

        const titulo = document.createElement("h2");
        const tag = document.createElement("span");
        tag.className = "tag-conf " + conf;
        tag.textContent = conf;
        titulo.append(tag, " Divisão " + div);

        const grade = document.createElement("div");
        grade.className = "grade";
        for (const time of grupos[chave]) {
            grade.appendChild(criarCard(time));
        }

        secao.append(titulo, grade);
        lista.appendChild(secao);
    }
}

function criarCard(time) {
    const card = document.createElement("article");
    card.className = "card" + (time.favorito ? " favorito" : "");

    // Escudo (se a imagem falhar, mostra a sigla)
    const escudo = document.createElement("div");
    escudo.className = "escudo";
    const reserva = document.createElement("span");
    reserva.className = "sigla-reserva";
    reserva.textContent = time.sigla;
    if (time.escudo) {
        const img = document.createElement("img");
        img.src = time.escudo;
        img.alt = "Escudo do " + time.nome;
        img.onerror = () => img.replaceWith(reserva);
        escudo.appendChild(img);
    } else {
        escudo.appendChild(reserva);
    }

    const nomes = document.createElement("div");
    const nome = document.createElement("h3");
    nome.textContent = time.nome;
    const sigla = document.createElement("span");
    sigla.className = "sigla";
    sigla.textContent = time.sigla + " · " + time.conferencia + " " + time.divisao;
    nomes.append(nome, sigla);

    const topo = document.createElement("div");
    topo.className = "card-topo";
    topo.append(escudo, nomes);

    // Informações
    const info = document.createElement("dl");
    info.className = "info";
    const linhas = [
        ["Cidade", time.cidade],
        ["Estádio", time.estadio],
        ["Fundação", time.ano_fundacao],
    ];
    for (const [rotulo, valor] of linhas) {
        const dt = document.createElement("dt");
        dt.textContent = rotulo;
        const dd = document.createElement("dd");
        dd.textContent = valor;
        info.append(dt, dd);
    }

    const trofeus = document.createElement("div");
    trofeus.className = "trofeus";
    const rotuloTrofeus = document.createElement("span");
    rotuloTrofeus.textContent = "🏆 Títulos do Super Bowl";
    const qtd = document.createElement("strong");
    qtd.textContent = time.titulos_super_bowl;
    trofeus.append(rotuloTrofeus, qtd);

    // Botões
    const acoes = document.createElement("div");
    acoes.className = "card-acoes";

    const botaoFavorito = document.createElement("button");
    botaoFavorito.className = "fav";
    botaoFavorito.textContent = time.favorito ? "★ Favorito" : "☆ Favoritar";
    botaoFavorito.onclick = () => alterarFavorito(time);

    const botaoEditar = document.createElement("button");
    botaoEditar.className = "editar";
    botaoEditar.textContent = "✎ Editar";
    botaoEditar.onclick = () => abrirEdicao(time);

    const botaoExcluir = document.createElement("button");
    botaoExcluir.className = "excluir";
    botaoExcluir.textContent = "Excluir";
    botaoExcluir.onclick = () => excluirTime(time);

    acoes.append(botaoFavorito, botaoEditar, botaoExcluir);
    card.append(topo, info, trofeus, acoes);
    return card;
}

// ---------- Formulário: adicionar (POST) ou editar (PUT) ----------
// Quando editandoId é null, o formulário cadastra uma franquia nova.
// Quando tem um id, o mesmo formulário altera a franquia escolhida.
let editandoId = null;
const tituloPainel = document.getElementById("titulo-painel");
const campos = ["nome", "sigla", "cidade", "conferencia", "divisao",
    "ano_fundacao", "estadio", "titulos_super_bowl", "escudo"];

formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const valor = (id) => document.getElementById(id).value.trim();
    const numero = (id) => (valor(id) === "" ? "" : Number(valor(id)));

    const dadosTime = {
        nome: valor("nome"),
        sigla: valor("sigla"),
        cidade: valor("cidade"),
        conferencia: valor("conferencia"),
        divisao: valor("divisao"),
        ano_fundacao: numero("ano_fundacao"),
        estadio: valor("estadio"),
        escudo: valor("escudo"),
        titulos_super_bowl: valor("titulos_super_bowl") === "" ? 0 : numero("titulos_super_bowl"),
    };

    let resposta;
    if (editandoId === null) {
        resposta = await fetch(API, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(dadosTime),
        });
    } else {
        resposta = await fetch(API + editandoId + "/", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(dadosTime),
        });
    }

    const dados = await resposta.json();
    if (resposta.status === 201 || resposta.status === 200) {
        mensagem.className = "ok";
        mensagem.textContent = editandoId === null
            ? dados.nome + " adicionado ao catálogo!"
            : dados.nome + " atualizado com sucesso!";
        fecharPainel(false);
        carregarTimes();
    } else {
        mensagem.className = "erro";
        mensagem.textContent = dados.erro;
    }
});

function abrirPainel(titulo) {
    tituloPainel.textContent = titulo;
    painel.classList.add("aberto");
    mensagem.textContent = "";
    painel.scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("nome").focus({ preventScroll: true });
}

function fecharPainel(limparMensagem = true) {
    editandoId = null;
    formulario.reset();
    if (limparMensagem) {
        painel.classList.remove("aberto");
        mensagem.textContent = "";
    }
    tituloPainel.textContent = "Adicionar franquia (expansão)";
}

function abrirEdicao(time) {
    editandoId = time.id;
    for (const campo of campos) {
        document.getElementById(campo).value = time[campo];
    }
    abrirPainel("Editar franquia: " + time.nome);
}

document.getElementById("abrir-cadastro").onclick = () => {
    fecharPainel();
    abrirPainel("Adicionar franquia (expansão)");
};
document.getElementById("fechar-cadastro").onclick = () => fecharPainel();

// ---------- Favoritar (PUT só com o campo favorito) ----------
async function alterarFavorito(time) {
    await fetch(API + time.id + "/", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ favorito: !time.favorito }),
    });
    carregarTimes();
}

// ---------- Excluir (DELETE) ----------
async function excluirTime(time) {
    if (!confirm("Excluir o " + time.nome + "?")) {
        return;
    }
    await fetch(API + time.id + "/", { method: "DELETE" });
    carregarTimes();
}

carregarTimes();
