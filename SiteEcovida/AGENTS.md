# Projeto EcoVida

O SiteEcovida é uma plataforma web focada em conscientização ambiental. O objetivo do projeto é oferecer dicas sustentáveis, facilitar o contato com a comunidade e permitir o cadastro de usuários engajados com a causa ecológica.

## Tecnologias Utilizadas
- **Backend:** Node.js, Express, express-session, bcrypt (segurança de senhas)
- **Banco de Dados:** SQLite (arquivo local `ecovida.db`)
- **Frontend:** HTML5 (semântico), CSS3 Vanilla (Variáveis, Flexbox, CSS Grid), JavaScript Vanilla, EJS (Template Engine)
- **Acessibilidade:** VLibras (plugin oficial), Suporte à navegação por teclado e modo de Alto Contraste.

## Estrutura Atual das Pastas (Preservada)
```
/
├── .agent.md          (Este arquivo)
├── app.js             (Arquivo antigo ou secundário, o ponto de entrada oficial é server.js)
├── database.js        (Configuração do SQLite e criação de tabelas)
├── ecovida.db         (Banco de dados em arquivo - gerado automaticamente)
├── package.json       (Dependências e scripts do projeto)
├── server.js          (Ponto de entrada do backend e rotas)
├── docs/              (Documentações detalhadas do projeto)
├── public/            (Arquivos estáticos públicos)
│   ├── CSS/
│   │   └── style.css  (Estilos visuais)
│   └── JS/
│       └── main.js    (Interatividade e acessibilidade no frontend)
└── views/             (Templates EJS)
    ├── cadastro.ejs   (Página de registro)
    ├── contato.ejs    (Página de envio de mensagem)
    ├── dicas.ejs      (Página de dicas)
    ├── index.ejs      (Página inicial e login)
    ├── sobre.ejs      (Página institucional)
    └── partials/      (Componentes reaproveitáveis)
        ├── footer.ejs
        └── header.ejs
```

## Como Rodar o Projeto

1. Certifique-se de ter o Node.js instalado (v14+ recomendado).
2. No terminal, execute `npm install` na raiz do projeto para baixar as dependências (`express`, `sqlite3`, `ejs`, `express-session`, `bcrypt`).
3. Execute `npm start` (ou `node server.js`) para iniciar o servidor.
4. Acesse `http://localhost:3000` em seu navegador.

## Rotas Principais

- `GET /` -> Renderiza a página inicial (index.ejs). Caso logado, mostra o painel. Caso não, mostra o form de login.
- `POST /login` -> Autentica o usuário validando email e hash da senha no banco de dados.
- `POST /logout` -> Destrói a sessão e desloga o usuário.
- `GET /cadastro` -> Renderiza o formulário de cadastro.
- `POST /cadastro` -> Cria a conta utilizando hash seguro via `bcrypt`.
- `GET /sobre` -> Informações institucionais.
- `GET /dicas` -> Página com dicas ecológicas.
- `GET /contato` -> Formulário para envio de mensagem.
- `POST /contato` -> Salva a mensagem enviada no banco de dados.

## Banco de Dados

Utilizamos SQLite com o módulo `sqlite3`.
- Tabela `usuarios`: id, nome, email, senha (hash criptografado).
- Tabela `mensagens`: id, nome, email, mensagem, data_envio.
Todas as transações utilizam queries parametrizadas `(?)` para proteção contra SQL Injection.

## Boas Práticas Utilizadas
- **Backend:** Senhas armazenadas via hash irreversível (bcrypt). Estruturas condicionais limpas e retornos coerentes (HTTP 400, 401, 500).
- **Frontend:** Estilos modulares utilizando variáveis CSS nativas. Micro-animações e feedback visual no clique. Design responsivo via Flexbox/Grid sem necessidade de frameworks pesados.
- **Acessibilidade:** Pular conteúdo (`.skip-link`), alto contraste completo e plugin de LIBRAS nativo.

## Observações para Futuras Melhorias
- Separar as rotas em um diretório `routes/` e os controles em `controllers/`.
- Criar um painel de administrador para ver as mensagens enviadas em `/contato`.
- Atualizar banco para PostgreSQL caso a aplicação tenha um grande volume de acessos.
