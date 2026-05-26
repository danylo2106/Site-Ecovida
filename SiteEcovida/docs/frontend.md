# Documentação do Frontend

O frontend foi desenvolvido priorizando design moderno, responsividade, acessibilidade e semântica HTML pura com EJS.

## Organização do CSS e JS

- **`public/CSS/style.css`**: Único arquivo contendo toda a base visual. Organizado através de variáveis CSS (custom properties) na pseudo-classe `:root` para gerenciar cores (`--primary-color`), fontes e sombras de forma unificada.
- **`public/JS/main.js`**: Gerencia interações dinâmicas no cliente:
  - Expansão do menu em dispositivos móveis.
  - Alternância de tema (`Alto Contraste`), persistindo a escolha no `localStorage`.
  - Feedback visual (loading) nos botões ao submeter formulários para evitar duplo clique e avisar que algo está processando.

## Estrutura das Páginas (EJS)

Todo o layout base foi particionado para evitar duplicação de código.

### `views/partials/`
- **`header.ejs`**: Contém as meta tags base (`<head>`), o logo, controles de Alto Contraste, link "Pular para conteúdo" para acessibilidade e as rotas do site. Injeta dinamicamente `<title>` baseado nas variáveis do backend.
- **`footer.ejs`**: Contém o rodapé e chama os scripts principais (`main.js` e a injeção do **VLibras** para suporte nativo à linguagem de sinais).

### Páginas Individuais (`views/`)
As demais views (index, contato, sobre, cadastro, dicas) injetam esses partials:
- Utilizamos tags semânticas `<section>`, `<article>`, `<main>` e `role="alert"` em mensagens de erro/sucesso para facilitar a navegação por leitores de tela.
- Os formulários (`contato.ejs`, `cadastro.ejs` e home log-in) possuem flexbox, inputs com foco estilizado e `aria-required`.

## Acessibilidade e SEO

- **Alto Contraste**: Ao invés de uma folha de estilo extra, uma classe no `body` (`.high-contrast`) substitui as variáveis nativas e sobreescreve estilos para maximizar a legibilidade.
- **Semântica ARIA**: IDs únicos interligados com `aria-labelledby`, inputs acompanhados de `autocomplete` apropriado e `aria-required`.
- **Skip-link**: Padrão do mercado. O link é visualmente escondido e só entra na tela quando o usuário navega via `Tab`.
- **Tags Meta**: Descrições SEO incorporadas no header.
