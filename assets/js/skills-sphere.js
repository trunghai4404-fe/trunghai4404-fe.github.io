(function () {
    "use strict";

    var DEFAULT_HUD_TEXT = "Drag to spin \u00b7 Hover to inspect";
    var IDLE_VX = 0.0028;
    var IDLE_VY = 0.0042;

    function initSkillsSphere() {
        var section = document.getElementById("technical-skills");
        if (!section) return;

        var stage = document.getElementById("skill-sphere-stage");
        var cloud = document.getElementById("skill-sphere-cloud");
        var hud = document.getElementById("skill-sphere-hud");
        var gridList = section.querySelector(".technical-skill__list");
        var viewBtns = section.querySelectorAll(".skill-view-btn[data-view]");
        var filterBtns = section.querySelectorAll(".skill-filter-btn[data-filter]");
        var groups = section.querySelectorAll(".technical-skill__group[data-category]");
        var dividers = section.querySelectorAll(".divider, .divider--short");

        if (!stage || !cloud || !gridList || groups.length === 0) return;

        // 1. Extract skills from existing DOM groups (single source of truth)
        var skills = [];
        groups.forEach(function (group) {
            var category = group.getAttribute("data-category") || "core";
            var labelEl = group.querySelector(".technical-skill__group-label");
            var categoryLabel = labelEl ? labelEl.textContent.trim() : category;
            var items = group.querySelectorAll(".technical-skill__item");
            items.forEach(function (item) {
                var label = item.textContent.trim();
                if (label) {
                    skills.push({
                        label: label,
                        category: category,
                        categoryLabel: categoryLabel
                    });
                }
            });
        });

        var total = skills.length;
        if (total === 0) return;

        // 2. Fibonacci sphere placement
        var goldenAngle = Math.PI * (3 - Math.sqrt(5));
        var nodes = [];
        cloud.innerHTML = "";

        skills.forEach(function (skill, idx) {
            var y = total === 1 ? 0 : 1 - (idx / (total - 1)) * 2;
            var r = Math.sqrt(Math.max(0, 1 - y * y));
            var theta = goldenAngle * idx;
            var x = Math.cos(theta) * r;
            var z = Math.sin(theta) * r;

            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "skill-sphere__tag skill-sphere__tag--" + skill.category;
            btn.textContent = skill.label;
            btn.setAttribute("data-category", skill.category);
            btn.setAttribute("aria-label", skill.label + " (" + skill.categoryLabel + ")");
            cloud.appendChild(btn);

            nodes.push({
                x: x,
                y: y,
                z: z,
                el: btn,
                skill: skill
            });
        });

        // 3. State & interaction variables
        var prefersReducedMotion = window.matchMedia &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        var activeFilter = "all";
        var activeView = "grid";
        var isVisible = true;
        var rafId = null;

        var vx = prefersReducedMotion ? 0 : IDLE_VX;
        var vy = prefersReducedMotion ? 0 : IDLE_VY;
        var isDragging = false;
        var isHoveringTag = false;
        var hoverTargetX = 0;
        var hoverTargetY = 0;
        var isPointerInsideStage = false;
        var lastPointerX = 0;
        var lastPointerY = 0;
        var activePointerId = null;
        var radius = 170;

        function updateRadius() {
            var w = stage.clientWidth || 320;
            var h = stage.clientHeight || 360;
            var computed = Math.min(w, h) * 0.41;
            radius = Math.max(125, Math.min(195, computed));
        }

        updateRadius();
        window.addEventListener("resize", updateRadius);

        // Rotate a point around X and Y axes
        function rotatePoint(node, angleX, angleY) {
            // Rotate around Y
            var cosY = Math.cos(angleY);
            var sinY = Math.sin(angleY);
            var x1 = node.x * cosY - node.z * sinY;
            var z1 = node.z * cosY + node.x * sinY;

            // Rotate around X
            var cosX = Math.cos(angleX);
            var sinX = Math.sin(angleX);
            var y2 = node.y * cosX - z1 * sinX;
            var z2 = z1 * cosX + node.y * sinX;

            node.x = x1;
            node.y = y2;
            node.z = z2;
        }

        function renderFrame() {
            nodes.forEach(function (node) {
                var depth = (node.z + 1.5) / 2.5; // ~0.2 .. 1.0
                if (depth < 0.1) depth = 0.1;
                if (depth > 1) depth = 1;

                var px = node.x * radius;
                var py = node.y * radius;
                var scale = 0.68 + depth * 0.48;
                var isDimmed = activeFilter !== "all" && node.skill.category !== activeFilter;
                var opacity = isDimmed ? 0.12 : (0.25 + depth * 0.75);

                node.el.style.transform =
                    "translate3d(" + px.toFixed(2) + "px, " + py.toFixed(2) + "px, 0) " +
                    "translate(-50%, -50%) scale(" + scale.toFixed(3) + ")";
                node.el.style.opacity = opacity.toFixed(3);
                node.el.style.zIndex = String(Math.round(depth * 100));
            });
        }

        function tick() {
            rafId = null;
            if (activeView !== "sphere" || !isVisible) return;

            if (!isDragging) {
                if (isPointerInsideStage && !prefersReducedMotion) {
                    vx += (hoverTargetX - vx) * 0.05;
                    vy += (hoverTargetY - vy) * 0.05;
                } else if (!prefersReducedMotion) {
                    vx = vx * 0.94 + IDLE_VX * 0.06;
                    vy = vy * 0.94 + IDLE_VY * 0.06;
                } else {
                    vx *= 0.92;
                    vy *= 0.92;
                }
            }

            var stepFactor = isHoveringTag && !isDragging ? 0.15 : 1;
            var angleX = vx * stepFactor;
            var angleY = vy * stepFactor;

            if (Math.abs(angleX) > 0.00001 || Math.abs(angleY) > 0.00001) {
                nodes.forEach(function (node) {
                    rotatePoint(node, angleX, angleY);
                });
            }

            renderFrame();
            rafId = window.requestAnimationFrame(tick);
        }

        function startLoop() {
            if (rafId === null && activeView === "sphere" && isVisible) {
                renderFrame();
                rafId = window.requestAnimationFrame(tick);
            }
        }

        function stopLoop() {
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
                rafId = null;
            }
        }

        // Initial render so tags are positioned even before first animation tick
        renderFrame();

        // 4. Pointer Drag & Hover Steering on Stage
        stage.addEventListener("pointerdown", function (e) {
            if (e.button !== 0 && e.pointerType === "mouse") return;
            isDragging = true;
            activePointerId = e.pointerId;
            lastPointerX = e.clientX;
            lastPointerY = e.clientY;
            if (stage.setPointerCapture) {
                try { stage.setPointerCapture(e.pointerId); } catch (_) {}
            }
        });

        stage.addEventListener("pointermove", function (e) {
            var rect = stage.getBoundingClientRect();
            if (isDragging && e.pointerId === activePointerId) {
                var dx = e.clientX - lastPointerX;
                var dy = e.clientY - lastPointerY;
                lastPointerX = e.clientX;
                lastPointerY = e.clientY;
                vy = -dx * 0.0045;
                vx = -dy * 0.0045;
                startLoop();
            } else if (e.pointerType === "mouse" && rect.width > 0 && rect.height > 0) {
                isPointerInsideStage = true;
                var normX = ((e.clientX - rect.left) / rect.width) - 0.5;
                var normY = ((e.clientY - rect.top) / rect.height) - 0.5;
                hoverTargetY = -normX * 0.018;
                hoverTargetX = -normY * 0.018;
            }
        });

        function endDrag(e) {
            if (isDragging && e.pointerId === activePointerId) {
                isDragging = false;
                activePointerId = null;
                if (stage.releasePointerCapture) {
                    try { stage.releasePointerCapture(e.pointerId); } catch (_) {}
                }
            }
        }

        stage.addEventListener("pointerup", endDrag);
        stage.addEventListener("pointercancel", endDrag);
        stage.addEventListener("pointerleave", function () {
            isPointerInsideStage = false;
            isDragging = false;
            activePointerId = null;
        });

        // 5. Hover Inspect on Individual Skill Tags
        nodes.forEach(function (node) {
            node.el.addEventListener("mouseenter", function () {
                isHoveringTag = true;
                if (hud) {
                    hud.textContent = node.skill.label + " \u00b7 " + node.skill.categoryLabel;
                }
            });
            node.el.addEventListener("mouseleave", function () {
                isHoveringTag = false;
                if (hud) {
                    hud.textContent = DEFAULT_HUD_TEXT;
                }
            });
            node.el.addEventListener("focus", function () {
                isHoveringTag = true;
                if (hud) {
                    hud.textContent = node.skill.label + " \u00b7 " + node.skill.categoryLabel;
                }
            });
            node.el.addEventListener("blur", function () {
                isHoveringTag = false;
                if (hud) {
                    hud.textContent = DEFAULT_HUD_TEXT;
                }
            });
        });

        // 6. Category Filtering
        function applyFilter(filter) {
            activeFilter = filter;

            filterBtns.forEach(function (btn) {
                var isMatch = btn.getAttribute("data-filter") === filter;
                btn.classList.toggle("active", isMatch);
                btn.setAttribute("aria-pressed", isMatch ? "true" : "false");
            });

            // Sphere tags
            nodes.forEach(function (node) {
                var matches = filter === "all" || node.skill.category === filter;
                node.el.classList.toggle("is-dimmed", !matches);
                node.el.classList.toggle("is-highlighted", filter !== "all" && matches);
            });

            // Grid groups & dividers
            groups.forEach(function (group) {
                var matches = filter === "all" || group.getAttribute("data-category") === filter;
                group.classList.toggle("is-hidden", !matches);
            });
            dividers.forEach(function (div) {
                div.classList.toggle("is-hidden", filter !== "all");
            });

            renderFrame();
        }

        filterBtns.forEach(function (btn) {
            btn.addEventListener("click", function () {
                var filter = btn.getAttribute("data-filter") || "all";
                applyFilter(filter);
            });
        });

        // 7. View Toggle (3D Sphere vs Grid View)
        function applyView(view) {
            activeView = view;

            viewBtns.forEach(function (btn) {
                var isMatch = btn.getAttribute("data-view") === view;
                btn.classList.toggle("active", isMatch);
                btn.setAttribute("aria-pressed", isMatch ? "true" : "false");
            });

            if (view === "sphere") {
                stage.classList.remove("is-hidden");
                gridList.classList.add("is-hidden");
                updateRadius();
                startLoop();
            } else {
                stage.classList.add("is-hidden");
                gridList.classList.remove("is-hidden");
                stopLoop();
            }
        }

        viewBtns.forEach(function (btn) {
            btn.addEventListener("click", function () {
                var view = btn.getAttribute("data-view") || "sphere";
                applyView(view);
            });
        });

        // 8. Pause animation when section is off-screen
        if ("IntersectionObserver" in window) {
            var observer = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    isVisible = entry.isIntersecting;
                    if (isVisible && activeView === "sphere") {
                        startLoop();
                    } else {
                        stopLoop();
                    }
                });
            }, { threshold: 0.05 });
            observer.observe(section);
        }

        startLoop();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initSkillsSphere);
    } else {
        initSkillsSphere();
    }
})();
