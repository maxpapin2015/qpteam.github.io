(function () {
  const root = document.documentElement;
  const saved = localStorage.getItem("qp-lang");
  let lang = saved || (navigator.language.startsWith("ru") ? "ru" : "en");
  function setLanguage(next) {
    lang = next;
    localStorage.setItem("qp-lang", next);
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.dataset.i18n;
      if (dict[next][key]) el.textContent = dict[next][key];
    });
    document.querySelectorAll("[data-lang]").forEach((el) => {
      el.classList.toggle("active", el.dataset.lang === next);
    });
    root.lang = next;
  }
  const dict = {
    ru: {
      navProducts:"Продукты", navUpdates:"Обновления", navAbout:"О проекте", navAdmin:"Админ",
      heroTag:"Geometry Dash tools", heroTitle:"Инструменты для новых возможностей",
      heroSub:"Мощные моды для записи, редактора и расширенной настройки Geometry Dash.",
      view:"Подробнее", download:"Скачать", pending:"Релиз готовится", version:"Версия",
      updated:"Обновлён", back:"На главную", requirements:"Системные требования",
      functions:"Возможности", compatibility:"Совместимость", downloadText:"Скачать установочный файл",
      safeTitle:"Об Safe Mode", safeText:"Safe Mode предоставляет дополнительные настройки и режимы интерфейса. Он не гарантирует абсолютную защиту прогресса или отсутствие рисков при использовании функций мода.",
      updatesTitle:"История обновлений", updatesSub:"Релизы и изменения продуктов",
      aboutTitle:"QP TEAM", aboutText:"QP TEAM создаёт инструменты для Geometry Dash: макросы, редактор декора и мод-меню.",
      adminTitle:"Админ-панель", adminBack:"Вернуться на сайт"
    },
    en: {
      navProducts:"Products", navUpdates:"Updates", navAbout:"About", navAdmin:"Admin",
      heroTag:"Geometry Dash tools", heroTitle:"Tools for new possibilities",
      heroSub:"Powerful mods for recording, editor workflows and advanced Geometry Dash customization.",
      view:"View details", download:"Download", pending:"Preparing release", version:"Version",
      updated:"Updated", back:"Back to home", requirements:"System requirements",
      functions:"Features", compatibility:"Compatibility", downloadText:"Download installer",
      safeTitle:"About Safe Mode", safeText:"Safe Mode provides additional interface and mode settings. It does not guarantee absolute progress protection or eliminate risks from using mod features.",
      updatesTitle:"Update history", updatesSub:"Product releases and changes",
      aboutTitle:"QP TEAM", aboutText:"QP TEAM creates Geometry Dash tools: macros, decoration editor utilities and a mod menu.",
      adminTitle:"Admin dashboard", adminBack:"Back to website"
    }
  };
  window.QP = { lang, setLanguage, dict };
  setLanguage(lang);
  document.querySelectorAll("[data-lang]").forEach((el) => el.addEventListener("click", () => setLanguage(el.dataset.lang)));
  document.querySelectorAll("[data-menu]").forEach((el) => el.addEventListener("click", () => {
    document.querySelector(".nav-links")?.classList.toggle("open");
  }));
})();
