(function () {
  var KEY = "shortlist-theme";

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function apply(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    var button = document.querySelector("[data-theme-toggle]");
    if (!button) return;
    var nextLabel = theme === "dark" ? "Switch to light reading mode" : "Switch to dark reading mode";
    button.setAttribute("aria-label", nextLabel);
    button.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
    button.textContent = theme === "dark" ? "Light mode" : "Dark mode";
  }

  function storedTheme() {
    try {
      var value = localStorage.getItem(KEY);
      if (value === "dark" || value === "light") return value;
    } catch (err) {}
    return null;
  }

  var initial = storedTheme();
  if (!initial) {
    initial = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  apply(initial);

  document.addEventListener("DOMContentLoaded", function () {
    apply(currentTheme());
    var button = document.querySelector("[data-theme-toggle]");
    if (!button) return;
    button.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(KEY, next);
      } catch (err) {}
      apply(next);
    });
  });
})();
