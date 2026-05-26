# Guia de Instalação e Configuração

Siga os passos abaixo para preparar e rodar o projeto localmente.

## Pré-requisitos
- [Node.js](https://nodejs.org/en/) (Versão 14 ou superior)
- NPM (incluso na instalação do Node.js)
- Editor de código (ex: VS Code)

## Instalação das Dependências

1. Clone o repositório ou baixe os arquivos.
2. Abra o terminal na raiz do projeto (onde está o arquivo `package.json`).
3. Rode o comando de instalação para baixar os pacotes necessários:
   ```bash
   npm install
   ```

## Dependências Principais
- `express`: Framework para gerenciar rotas e requisições HTTP.
- `express-session`: Gerenciamento de sessões para controle de login.
- `ejs`: Motor de templates (Template Engine) para renderizar o HTML usando JavaScript dinamicamente.
- `sqlite3`: Banco de dados leve baseado em arquivo.
- `bcrypt`: Biblioteca nativa para encriptação segura de senhas.

## Como Iniciar o Servidor

Após instalar as dependências, inicie o servidor:

```bash
npm start
```
*Se você não tem o script "start" devidamente setado, também pode utilizar:*
```bash
node server.js
```

Acesse no navegador através de:
`http://localhost:3000`
