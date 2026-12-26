(function () {
  function storyDetails() {
    return Array.prototype.slice.call(document.querySelectorAll("details.story-details"));
  }

  function syncToggle() {
    var button = document.querySelector("[data-stories-toggle]");
    if (!button) return;
    var items = storyDetails();
    var allOpen = items.length > 0 && items.every(function (item) {
      return item.open;
    });
    button.textContent = allOpen ? "Collapse all" : "Expand all";
    button.setAttribute("aria-pressed", allOpen ? "true" : "false");
  }

  function setAll(open) {
    storyDetails().forEach(function (item) {
      item.open = open;
    });
    syncToggle();
  }

  document.addEventListener("DOMContentLoaded", function () {
    storyDetails().forEach(function (item) {
      item.addEventListener("toggle", syncToggle);

      var closer = item.querySelector("[data-story-collapse]");
      if (!closer) return;
      closer.addEventListener("click", function () {
        item.open = false;
        var summary = item.querySelector("summary");
        if (summary) summary.focus();
        item.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
    });

    var toggle = document.querySelector("[data-stories-toggle]");
    if (toggle) {
      toggle.addEventListener("click", function () {
        var items = storyDetails();
        var shouldOpen = !items.every(function (item) {
          return item.open;
        });
        setAll(shouldOpen);
      });
    }

    syncToggle();
  });
})();
