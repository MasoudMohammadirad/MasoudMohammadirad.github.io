/* Builds the mailto address only when an email link is clicked,
   so the address never appears in the page source as one piece. */
document.addEventListener("click", function (e) {
  var link = e.target.closest ? e.target.closest("a.js-email") : null;
  if (!link) return;
  e.preventDefault();
  window.location.href = "mailto:" + link.getAttribute("data-u") + "@" + link.getAttribute("data-d");
});
