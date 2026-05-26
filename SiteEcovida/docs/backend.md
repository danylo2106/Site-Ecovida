# Documentação do Backend

Esta documentação descreve o funcionamento do backend (Node.js + Express) focado na segurança, banco de dados e roteamento.

## Fluxo de Login e Cadastro

A aplicação usa sessões em memória (`express-session`) para manter o usuário autenticado.

### Cadastro
1. O usuário submete `/cadastro` (POST).
2. Validações verificam campos vazios, limite mínimo de caracteres (6) na senha e e-mails duplicados via banco.
3. Se passar, o `bcrypt.hash()` cria um hash da senha (usando *10 salt rounds*).
4. O hash é salvo no banco, protegendo contra vazamentos. Senhas em texto puro **não** são salvas.

### Login
1. O usuário submete `/login` (POST).
2. O backend consulta o banco em busca daquele `email`.
3. Se encontrado, o `bcrypt.compare()` avalia a senha crua contra o hash salvo no banco.
4. Se correto, `req.session.usuario` é preenchido, logando o usuário.

## Integração com Banco de Dados (SQLite3)

O banco de dados é inicializado pelo arquivo `database.js`.  
- É um banco relacional baseado em um único arquivo: `ecovida.db`.
- O módulo utiliza consultas SQL brutas com parâmetros seguros `(?)` da biblioteca sqlite3.
- Tabelas: `usuarios` e `mensagens` (criadas automaticamente no boot se não existirem).

## Explicação das Rotas (`server.js`)

- **GET /** : Renderiza a home. Verifica via middleware de sessão se `req.session.usuario` existe e passa isso para as views.
- **POST /login**: Autenticação e definição de sessão.
- **POST /logout**: Rota para destruir a sessão e redirecionar para a página principal.
- **GET /cadastro**: Renderiza a tela de registro.
- **POST /cadastro**: Recebe dados do novo usuário, processa e criptografa a senha, armazena no SQLite.
- **GET /sobre, /dicas, /contato**: Renderizam as demais páginas do ecossistema EJS.
- **POST /contato**: Rota para lidar com formulário de mensagem, inserindo-a diretamente no banco de dados na tabela `mensagens` junto com o registro do momento do envio (`new Date().toISOString()`).
