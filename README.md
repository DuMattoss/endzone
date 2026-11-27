# EndZone · API das franquias da NFL

O EndZone é um catálogo das 32 franquias da NFL. Cada time tem nome, sigla, cidade, conferência, divisão, ano de fundação, estádio, quantidade de títulos do Super Bowl e escudo. A página inicial consome a API com `fetch`: lista os times agrupados por divisão, filtra por conferência e divisão, adiciona franquias (expansão da liga), edita os dados de um time (mudança de cidade, estádio novo, título novo), favorita e exclui, tudo sem recarregar.

Na página, o GET serve o visitante; o POST, o PUT e o DELETE representam quem mantém o catálogo atualizado.

Trabalho final de Programação para Internet, UENP, Campus Luiz Meneghel.

## Como rodar
1. python -m venv venv
2. venv\Scripts\activate  (no Linux/macOS: source venv/bin/activate)
3. pip install -r requirements.txt
4. python manage.py migrate
5. python manage.py runserver

Acesse http://127.0.0.1:8000/ para ver a página e http://127.0.0.1:8000/admin/ para o painel.

Requer Python 3.12 ou mais recente (exigência do Django 6).

## Admin
Usuário: admin
Senha: endzone123

## Dados de teste
Usei a opção de enviar o banco: o arquivo `db.sqlite3` está no repositório, já com os 32 times e o usuário admin.

Também há uma fixture em `times/fixtures/times.json`. Se preferir começar com um banco vazio, apague o `db.sqlite3` e rode:

    python manage.py migrate
    python manage.py loaddata times
    python manage.py createsuperuser

## Model Time
| Campo              | Tipo         | Obrigatório |
|--------------------|--------------|-------------|
| nome               | texto        | sim         |
| sigla              | texto (até 3)| sim, única  |
| cidade             | texto        | sim         |
| conferencia        | AFC ou NFC   | sim         |
| divisao            | Leste, Norte, Sul ou Oeste | sim |
| ano_fundacao       | inteiro      | sim         |
| estadio            | texto        | sim         |
| titulos_super_bowl | inteiro      | não (padrão 0) |
| escudo             | URL          | não         |
| favorito           | verdadeiro/falso | não (padrão false) |

## Rotas da API
| Método | URL              | Descrição        | Respostas     |
|--------|------------------|------------------|---------------|
| GET    | /api/times/      | Lista os times   | 200           |
| POST   | /api/times/      | Cadastra um time | 201, 400      |
| GET    | /api/times/<id>/ | Busca um time    | 200, 404      |
| PUT    | /api/times/<id>/ | Altera um time   | 200, 400, 404 |
| DELETE | /api/times/<id>/ | Exclui um time   | 204, 404      |

A listagem aceita filtros opcionais: `/api/times/?conferencia=AFC&divisao=Norte`.

Outros métodos nessas URLs devolvem 405.

## Validações (400)
- campo obrigatório ausente ou vazio;
- JSON inválido;
- conferência diferente de AFC/NFC ou divisão fora de Leste/Norte/Sul/Oeste;
- `ano_fundacao` ou `titulos_super_bowl` que não seja número inteiro positivo;
- sigla com mais de 3 letras ou repetida.

## Testando pelo console do navegador
Abra http://127.0.0.1:8000/api/times/, aperte F12, vá em Console e cole:

```js
fetch("/api/times/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
        nome: "London Monarchs", sigla: "LON", cidade: "Londres",
        conferencia: "AFC", divisao: "Leste", ano_fundacao: 1991,
        estadio: "Wembley Stadium"
    }),
}).then(r => { console.log(r.status); return r.json(); }).then(console.log);

// Alterar (troque 33 pelo id que apareceu)
fetch("/api/times/33/", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ favorito: true }),
}).then(r => r.json()).then(console.log);

// Excluir
fetch("/api/times/33/", { method: "DELETE" }).then(r => console.log(r.status));
```

## Organização
```
config/           configurações e URLs do projeto
times/
  models.py       model Time
  admin.py        registro no admin (com filtros por conferência e divisão)
  views.py        views da API e da página
  urls.py         rotas da página e da API
  fixtures/       times.json com os 32 times
  templates/times/index.html   página que consome a API
```

## Observações
- Os escudos são carregados por URL (CDN da ESPN). Sem internet, o card mostra a sigla no lugar.
- Dados conferidos em novembro de 2026, já contando o Super Bowl LX (Seattle Seahawks). O ano de fundação segue o ano em que a franquia foi criada, que às vezes é anterior à primeira temporada.
- Projeto acadêmico, sem vínculo com a NFL.
