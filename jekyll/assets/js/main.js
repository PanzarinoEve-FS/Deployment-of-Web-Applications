// Small enhancements for the blog. Every page works without JavaScript;
// this adds:
//   1. a light/dark theme switch in the header, remembered between visits
//   2. live search and category filters on the All Posts page

(function () {
  "use strict";

  // ---- 1. Light/dark theme ---------------------------------------------
  // style.css follows the system setting unless <html> has data-theme.
  // The choice is saved in localStorage, and an inline script in
  // default.html applies it before the page draws.

  const root = document.documentElement;
  const themeToggle = document.querySelector(".theme-toggle");
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

  function currentTheme() {
    return root.dataset.theme || (systemDark.matches ? "dark" : "light");
  }

  function updateThemeToggle() {
    const other = currentTheme() === "dark" ? "light" : "dark";
    themeToggle.textContent = other === "dark" ? "Dark mode" : "Light mode";
    themeToggle.setAttribute("aria-label", "Switch to " + other + " theme");
  }

  if (themeToggle) {
    themeToggle.hidden = false;
    updateThemeToggle();

    themeToggle.addEventListener("click", function () {
      const next = currentTheme() === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try {
        localStorage.setItem("theme", next);
      } catch (error) {
        // Storage can be blocked (private windows); the switch still works
        // for this page.
      }
      updateThemeToggle();
    });

    // If no choice was saved, keep the button label in step with the system.
    systemDark.addEventListener("change", updateThemeToggle);
  }

  // ---- 2. All Posts search and filters -----------------------------------
  // Each post in the list has data-category and data-search (lowercase title and
  // text), set in _includes/post-item.html.

  const filterForm = document.querySelector(".post-filter");
  if (!filterForm) return;

  const searchInput = filterForm.querySelector("#post-search");
  const categoryButtons = filterForm.querySelectorAll("[data-filter]");
  const cards = document.querySelectorAll(".archive .post-item");
  const months = document.querySelectorAll(".archive-month");
  const status = document.querySelector(".filter-status");

  // Start from the address bar, so /posts/?category=blog&q=ruby opens filtered.
  const params = new URLSearchParams(window.location.search);
  let category = params.get("category") || "all";
  searchInput.value = params.get("q") || "";

  const knownCategories = Array.from(categoryButtons, function (button) {
    return button.dataset.filter;
  });
  if (!knownCategories.includes(category)) category = "all";

  function applyFilters() {
    const query = searchInput.value.trim().toLowerCase();
    let shown = 0;

    cards.forEach(function (card) {
      const categoryMatches = category === "all" || card.dataset.category === category;
      const queryMatches = query === "" || card.dataset.search.includes(query);
      card.hidden = !(categoryMatches && queryMatches);
      if (!card.hidden) shown += 1;
    });

    // Hide a month heading when none of its posts are showing.
    months.forEach(function (month) {
      month.hidden = !month.querySelector(".post-item:not([hidden])");
    });

    categoryButtons.forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.filter === category));
    });

    if (shown === 0) {
      status.textContent = "No posts match. Try another word or show all posts.";
    } else if (shown < cards.length) {
      status.textContent = "Showing " + shown + " of " + cards.length + " posts.";
    } else {
      status.textContent = "";
    }

    // Keep the address in step, so a filtered list can be bookmarked or shared.
    const url = new URL(window.location.href);
    if (query) {
      url.searchParams.set("q", query);
    } else {
      url.searchParams.delete("q");
    }
    if (category !== "all") {
      url.searchParams.set("category", category);
    } else {
      url.searchParams.delete("category");
    }
    window.history.replaceState(null, "", url);
  }

  categoryButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      category = button.dataset.filter;
      applyFilters();
    });
  });

  searchInput.addEventListener("input", applyFilters);
  filterForm.addEventListener("submit", function (event) {
    event.preventDefault();
  });

  filterForm.hidden = false;
  applyFilters();
})();
