(function () {
    "use strict";

    document.addEventListener("DOMContentLoaded", function () {
        var header = document.getElementById("site-header");
        var menuBtn = document.getElementById("mobile-menu-btn");
        var mobileNav = document.getElementById("mobile-nav");
        var navLinks = document.querySelectorAll(".site-header__nav-link[href^='#']");
        var sections = document.querySelectorAll("main section[id]");

        // Subtle scrolled state with passive listener
        if (header) {
            window.addEventListener("scroll", function () {
                if ((window.scrollY || window.pageYOffset || 0) > 24) {
                    header.classList.add("is-scrolled");
                } else {
                    header.classList.remove("is-scrolled");
                }
            }, { passive: true });
        }

        // Mobile menu toggle
        function setMobileMenu(open) {
            if (!menuBtn || !mobileNav) return;
            menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
            mobileNav.classList.toggle("is-open", open);
        }

        if (menuBtn && mobileNav) {
            menuBtn.addEventListener("click", function () {
                var isOpen = menuBtn.getAttribute("aria-expanded") === "true";
                setMobileMenu(!isOpen);
            });

            mobileNav.querySelectorAll("a").forEach(function (link) {
                link.addEventListener("click", function () {
                    setMobileMenu(false);
                });
            });

            document.addEventListener("keydown", function (e) {
                if (e.key === "Escape") {
                    setMobileMenu(false);
                }
            });
        }

        // IntersectionObserver scroll-spy
        if ("IntersectionObserver" in window && sections.length > 0 && navLinks.length > 0) {
            var setActive = function (id) {
                navLinks.forEach(function (link) {
                    var isMatch = link.getAttribute("href") === "#" + id;
                    link.classList.toggle("active", isMatch);
                });
            };

            var observer = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        setActive(entry.target.id);
                    }
                });
            }, {
                rootMargin: "-35% 0px -55% 0px",
                threshold: 0
            });

            sections.forEach(function (sec) {
                observer.observe(sec);
            });
        }
    });
})();
