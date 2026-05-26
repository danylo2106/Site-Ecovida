document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.querySelector(".menu-toggle");
  const menu = document.querySelector(".nav-menu");
  
  if (toggle && menu) {
    toggle.addEventListener("click", () => {
      menu.classList.toggle("active");
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!expanded));
    });
  }

  
  const widgetToggle = document.getElementById('accessibility-toggle');
  const widgetMenu = document.getElementById('accessibility-menu');
  const btnContrast = document.getElementById('contrast-toggle-widget');
  const btnIncreaseFont = document.getElementById('increase-font');
  const btnDecreaseFont = document.getElementById('decrease-font');
  const btnHighlightLinks = document.getElementById('highlight-links');

  
  if (widgetToggle && widgetMenu) {
    widgetToggle.addEventListener('click', () => {
      widgetMenu.classList.toggle('active');
      const expanded = widgetToggle.getAttribute('aria-expanded') === 'true';
      widgetToggle.setAttribute('aria-expanded', String(!expanded));
    });

    
    document.addEventListener('click', (e) => {
      if (!widgetToggle.contains(e.target) && !widgetMenu.contains(e.target)) {
        widgetMenu.classList.remove('active');
        widgetToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  
  if (btnContrast) {
    const contrasteSalvo = localStorage.getItem("alto-contraste");
    if (contrasteSalvo === "ativo") {
      document.body.classList.add("high-contrast");
      btnContrast.classList.add("active-option");
      btnContrast.setAttribute("aria-pressed", "true");
    }

    btnContrast.addEventListener("click", () => {
      document.body.classList.toggle("high-contrast");
      const ativo = document.body.classList.contains("high-contrast");
      btnContrast.setAttribute("aria-pressed", String(ativo));
      btnContrast.classList.toggle("active-option", ativo);
      localStorage.setItem("alto-contraste", ativo ? "ativo" : "inativo");
    });
  }

  
  let fontSizeLevel = parseInt(localStorage.getItem('font-size-level')) || 0;
  
  const updateFontSize = () => {
    document.body.classList.remove('font-large', 'font-xlarge');
    if (fontSizeLevel === 1) document.body.classList.add('font-large');
    if (fontSizeLevel === 2) document.body.classList.add('font-xlarge');
    localStorage.setItem('font-size-level', fontSizeLevel.toString());
  };
  
  updateFontSize();

  if (btnIncreaseFont) {
    btnIncreaseFont.addEventListener('click', () => {
      if (fontSizeLevel < 2) {
        fontSizeLevel++;
        updateFontSize();
      }
    });
  }

  if (btnDecreaseFont) {
    btnDecreaseFont.addEventListener('click', () => {
      if (fontSizeLevel > 0) {
        fontSizeLevel--;
        updateFontSize();
      }
    });
  }

  
  if (btnHighlightLinks) {
    const linksHighlightSalvo = localStorage.getItem("highlight-links");
    if (linksHighlightSalvo === "ativo") {
      document.body.classList.add("highlight-links");
      btnHighlightLinks.classList.add("active-option");
      btnHighlightLinks.setAttribute("aria-pressed", "true");
    }

    btnHighlightLinks.addEventListener('click', () => {
      document.body.classList.toggle("highlight-links");
      const ativo = document.body.classList.contains("highlight-links");
      btnHighlightLinks.setAttribute("aria-pressed", String(ativo));
      btnHighlightLinks.classList.toggle("active-option", ativo);
      localStorage.setItem("highlight-links", ativo ? "ativo" : "inativo");
    });
  }

  
  const forms = document.querySelectorAll("form");
  forms.forEach(form => {
    form.addEventListener("submit", (e) => {
      const btn = form.querySelector("button[type='submit']");
      if (btn) {
        btn.textContent = "Aguarde...";
        btn.style.opacity = "0.7";
        btn.style.pointerEvents = "none";
        
      }
    });
  });
});