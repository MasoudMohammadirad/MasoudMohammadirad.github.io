// Back-to-top button: appears after scrolling down, scrolls smoothly to the top.
(function () {
	var b = document.createElement("button");
	b.type = "button";
	b.id = "to-top";
	b.setAttribute("aria-label", "Back to top");
	b.title = "Back to top";
	b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
	document.body.appendChild(b);
	function update() { b.classList.toggle("show", window.scrollY > 600); }
	window.addEventListener("scroll", update, { passive: true });
	b.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
	update();
})();
