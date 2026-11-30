(function () {
  "use strict";

  /* ---------- contact form endpoint ----------
     Paste your Google Apps Script Web App URL here after deploying it.
     See google-apps-script.gs and README.md for the 5-minute setup.
     Until this is filled in, the form will show an error instead of sending. */
  var CONTACT_FORM_ENDPOINT = "PASTE_YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE";

  /* ---------- sticky header state ---------- */
  var header = document.querySelector(".site-header");
  var onScroll = function () {
    if (window.scrollY > 12) {
      header.classList.add("is-scrolled");
    } else {
      header.classList.remove("is-scrolled");
    }
  };
  if (header) {
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- mobile nav toggle ---------- */
  var navToggle = document.querySelector(".nav-toggle");
  var navLinks = document.querySelector(".nav-links");
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", function () {
      var open = navLinks.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    navLinks.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        navLinks.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---------- scroll reveal ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach(function (el) {
      io.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  /* ---------- project filter + "show all photos" ---------- */
  var filterBtns = document.querySelectorAll(".filter-btn");
  var projectItems = document.querySelectorAll(".project-item");
  var projectGrid = document.getElementById("project-grid");
  var moreWrap = document.querySelector(".projects-more");
  var moreBtn = document.getElementById("projects-more");
  var INITIAL_COUNT = 12;
  var currentFilter = "all";

  projectItems.forEach(function (item, i) {
    if (i >= INITIAL_COUNT) item.classList.add("is-extra");
  });

  function updateMore() {
    if (!projectGrid || !moreWrap || !moreBtn) return;
    // the "show all" toggle only applies to the full "All work" view
    var canCollapse = currentFilter === "all" && projectItems.length > INITIAL_COUNT;
    moreWrap.hidden = !canCollapse;
    if (!canCollapse) {
      projectGrid.classList.remove("is-collapsed");
      return;
    }
    var collapsed = projectGrid.classList.contains("is-collapsed");
    moreBtn.textContent = collapsed ? "Show all " + projectItems.length + " photos" : "Show fewer photos";
    moreBtn.setAttribute("aria-expanded", collapsed ? "false" : "true");
  }

  if (projectGrid && moreBtn) {
    projectGrid.classList.add("is-collapsed");
    moreBtn.addEventListener("click", function () {
      var wasCollapsed = projectGrid.classList.toggle("is-collapsed") === false;
      updateMore();
      if (!wasCollapsed) {
        projectGrid.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
    updateMore();
  }

  /* ---------- project tiles: staggered entrance animation ---------- */
  var projReduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var projAnim = !!(projectGrid && !projReduce && "IntersectionObserver" in window);

  function playIn(items) {
    items.forEach(function (item, i) {
      item.classList.remove("is-in");
      item.style.setProperty("--d", Math.min(i, 8) * 70 + "ms");
    });
    void projectGrid.offsetWidth; // restart the keyframes
    items.forEach(function (item) {
      item.classList.add("is-in");
    });
  }

  function visibleTiles() {
    return Array.prototype.filter.call(projectItems, function (item) {
      return !item.hidden && item.offsetParent !== null;
    });
  }

  if (projAnim) {
    projectGrid.classList.add("anim-ready");
    var tileIo = new IntersectionObserver(function (entries) {
      var batch = entries
        .filter(function (e) { return e.isIntersecting; })
        .map(function (e) { return e.target; })
        .sort(function (a, b) {
          var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
          return ra.top - rb.top || ra.left - rb.left;
        });
      batch.forEach(function (item) { tileIo.unobserve(item); });
      if (batch.length) playIn(batch);
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    projectItems.forEach(function (item) { tileIo.observe(item); });

    // replay for newly revealed tiles after "Show all"
    if (moreBtn) {
      moreBtn.addEventListener("click", function () {
        if (projectGrid.classList.contains("is-collapsed")) return;
        var extras = visibleTiles().filter(function (item) {
          return item.classList.contains("is-extra");
        });
        playIn(extras);
      });
    }
  }

  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      filterBtns.forEach(function (b) {
        b.classList.remove("is-active");
      });
      btn.classList.add("is-active");
      var filter = btn.getAttribute("data-filter");
      currentFilter = filter;
      projectItems.forEach(function (item) {
        var match = filter === "all" || item.getAttribute("data-category") === filter;
        item.hidden = !match;
      });
      if (filter === "all" && projectGrid) projectGrid.classList.add("is-collapsed");
      updateMore();
      if (projAnim) {
        visibleTiles().forEach(function (item) { tileIo.unobserve(item); });
        playIn(visibleTiles());
      }
    });
  });

  /* ---------- hero stats count-up ---------- */
  var statEls = document.querySelectorAll(".stat-num[data-count]");
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (statEls.length && !reduceMotion && "IntersectionObserver" in window) {
    var countIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        countIo.unobserve(el);
        var target = parseInt(el.getAttribute("data-count"), 10);
        var start = null;
        var duration = 1400;
        var step = function (ts) {
          if (start === null) start = ts;
          var t = Math.min((ts - start) / duration, 1);
          var eased = 1 - Math.pow(1 - t, 3);
          el.textContent = Math.round(target * eased) + "+";
          if (t < 1) window.requestAnimationFrame(step);
        };
        window.requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    statEls.forEach(function (el) {
      countIo.observe(el);
    });
  }

  /* ---------- project lightbox ---------- */
  var lightbox = document.getElementById("lightbox");
  var lightboxImg = document.getElementById("lightbox-img");
  var lightboxCaption = document.getElementById("lightbox-caption");
  var lightboxClose = document.getElementById("lightbox-close");
  var lightboxPrev = document.getElementById("lightbox-prev");
  var lightboxNext = document.getElementById("lightbox-next");
  var currentIndex = -1;

  function visibleItems() {
    return Array.prototype.filter.call(projectItems, function (item) {
      return !item.hidden;
    });
  }

  function showAt(index) {
    var items = visibleItems();
    if (!items.length) return;
    currentIndex = (index + items.length) % items.length;
    var item = items[currentIndex];
    var img = item.querySelector("img");
    var tag = item.querySelector(".project-tag");
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightboxCaption.textContent = tag ? tag.textContent : "";
  }

  function openLightbox(item) {
    var items = visibleItems();
    var index = items.indexOf(item);
    showAt(index === -1 ? 0 : index);
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  projectItems.forEach(function (item) {
    item.addEventListener("click", function () {
      openLightbox(item);
    });
  });

  if (lightboxClose) {
    lightboxClose.addEventListener("click", closeLightbox);
  }
  if (lightboxPrev) {
    lightboxPrev.addEventListener("click", function () {
      showAt(currentIndex - 1);
    });
  }
  if (lightboxNext) {
    lightboxNext.addEventListener("click", function () {
      showAt(currentIndex + 1);
    });
  }
  if (lightbox) {
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", function (e) {
      if (!lightbox.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") showAt(currentIndex - 1);
      if (e.key === "ArrowRight") showAt(currentIndex + 1);
    });
  }

  /* also re-point lightbox navigation when the active filter changes */
  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (lightbox.classList.contains("is-open")) {
        closeLightbox();
      }
    });
  });

  /* ---------- testimonial carousel controls ---------- */
  var testiTrack = document.querySelector(".testi-track");
  var prevBtn = document.querySelector(".testi-prev");
  var nextBtn = document.querySelector(".testi-next");
  if (testiTrack && prevBtn && nextBtn) {
    var scrollByCard = function (dir) {
      var card = testiTrack.querySelector(".testi-card");
      var amount = card ? card.getBoundingClientRect().width + 22 : 320;
      testiTrack.scrollBy({ left: dir * amount, behavior: "smooth" });
    };
    /* auto-advance one card every few seconds; loops back to the start.
       Pauses on hover, touch, keyboard focus, when off-screen or tab hidden. */
    var AUTO_DELAY = 4000;
    var autoTimer = null;
    var paused = false;
    var inView = false;
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var advance = function () {
      var maxLeft = testiTrack.scrollWidth - testiTrack.clientWidth;
      if (testiTrack.scrollLeft >= maxLeft - 4) {
        testiTrack.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        scrollByCard(1);
      }
    };
    var stopAuto = function () {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
    };
    var startAuto = function () {
      stopAuto();
      if (reduceMotion || paused || !inView || document.hidden) return;
      autoTimer = setInterval(advance, AUTO_DELAY);
    };

    prevBtn.addEventListener("click", function () {
      scrollByCard(-1);
      startAuto();
    });
    nextBtn.addEventListener("click", function () {
      scrollByCard(1);
      startAuto();
    });

    var pause = function () { paused = true; stopAuto(); };
    var resume = function () { paused = false; startAuto(); };
    testiTrack.addEventListener("mouseenter", pause);
    testiTrack.addEventListener("mouseleave", resume);
    testiTrack.addEventListener("focusin", pause);
    testiTrack.addEventListener("focusout", resume);
    testiTrack.addEventListener("touchstart", pause, { passive: true });
    testiTrack.addEventListener("touchend", function () {
      setTimeout(resume, AUTO_DELAY);
    }, { passive: true });
    document.addEventListener("visibilitychange", startAuto);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        startAuto();
      }, { threshold: 0.3 }).observe(testiTrack);
    } else {
      inView = true;
      startAuto();
    }
  }

  /* ---------- services carousel controls ---------- */
  var servicesTrack = document.querySelector(".services-track");
  var servicesPrev = document.querySelector(".services-prev");
  var servicesNext = document.querySelector(".services-next");
  if (servicesTrack && servicesPrev && servicesNext) {
    var scrollByService = function (dir) {
      var card = servicesTrack.querySelector(".service-card");
      var amount = card ? card.getBoundingClientRect().width + 18 : 320;
      servicesTrack.scrollBy({ left: dir * amount, behavior: "smooth" });
    };
    servicesPrev.addEventListener("click", function () {
      scrollByService(-1);
    });
    servicesNext.addEventListener("click", function () {
      scrollByService(1);
    });
  }

  /* ---------- current year in footer ---------- */
  var yearEl = document.querySelector("[data-year]");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  /* ---------- contact form: send via Google Apps Script (Gmail) ---------- */
  var contactForm = document.getElementById("contact-form");
  var formStatus = document.getElementById("form-status");
  var formSubmit = document.getElementById("form-submit");

  if (contactForm) {
    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();

      var nameField = document.getElementById("cf-name");
      var emailField = document.getElementById("cf-email");

      if (!nameField.value.trim() || !emailField.value.trim()) {
        formStatus.textContent = "Please fill in your name and email.";
        return;
      }

      if (!CONTACT_FORM_ENDPOINT || CONTACT_FORM_ENDPOINT.indexOf("PASTE_YOUR") === 0) {
        formStatus.textContent = "Form isn't connected yet — see README.md to finish setup.";
        return;
      }

      var originalLabel = formSubmit.textContent;
      formSubmit.disabled = true;
      formSubmit.textContent = "Sending...";
      formStatus.textContent = "Sending your message...";

      var formData = new FormData(contactForm);

      fetch(CONTACT_FORM_ENDPOINT, {
        method: "POST",
        mode: "no-cors",
        body: formData,
      })
        .then(function () {
          window.location.href = "thank-you.html";
        })
        .catch(function () {
          formSubmit.disabled = false;
          formSubmit.textContent = originalLabel;
          formStatus.textContent = "Something went wrong — please email us directly at sales@skinteriorllp.com.";
        });
    });
  }

  /* ---------- project tiles: 3D tilt toward the pointer ---------- */
  var tiltGrid = document.getElementById("project-grid");
  var tiltOk = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (tiltGrid && tiltOk) {
    tiltGrid.classList.add("can-tilt");
    tiltGrid.querySelectorAll(".project-item").forEach(function (tile) {
      tile.addEventListener("pointermove", function (ev) {
        var r = tile.getBoundingClientRect();
        var px = (ev.clientX - r.left) / r.width;
        var py = (ev.clientY - r.top) / r.height;
        tile.classList.add("is-tilting");
        tile.style.setProperty("--ry", ((px - 0.5) * 10).toFixed(2) + "deg");
        tile.style.setProperty("--rx", ((0.5 - py) * 8).toFixed(2) + "deg");
        tile.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
        tile.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
      });
      tile.addEventListener("pointerleave", function () {
        tile.classList.remove("is-tilting");
        tile.style.removeProperty("--rx");
        tile.style.removeProperty("--ry");
      });
    });
  }

  /* ---------- hero: floor plan folds up into the room ---------- */
  var room = document.getElementById("room");
  var roomToggle = document.getElementById("room-toggle");
  var roomFigure = document.getElementById("hero-room");
  if (room && roomToggle) {
    var roomReduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var FOLD_MS = 1700;
    var trackTimer = null;

    var setPlan = function (isPlan) {
      room.classList.remove("is-tracking");
      room.style.setProperty("--tilt-x", "0deg");
      room.style.setProperty("--tilt-z", "0deg");
      room.classList.toggle("is-plan", isPlan);
      roomToggle.setAttribute("aria-pressed", isPlan ? "true" : "false");
      roomToggle.textContent = isPlan ? "Build the room" : "Show the floor plan";
      clearTimeout(trackTimer);
      if (!isPlan) {
        // switch to a snappy transition for pointer tilt once the fold has landed
        trackTimer = setTimeout(function () {
          room.classList.add("is-tracking");
        }, roomReduce ? 0 : FOLD_MS);
      }
    };

    roomToggle.addEventListener("click", function () {
      setPlan(!room.classList.contains("is-plan"));
    });

    // one orchestrated moment: show the drawing briefly, then build the room
    if (roomReduce) {
      setPlan(false);
    } else {
      // build once the drawing is actually on screen (below the fold on phones)
      var autoBuild = function () {
        setTimeout(function () {
          if (room.classList.contains("is-plan") && roomToggle.getAttribute("aria-pressed") === "false") {
            setPlan(false);
          }
        }, 700);
      };
      if ("IntersectionObserver" in window) {
        var roomIo = new IntersectionObserver(function (entries) {
          if (entries[0].isIntersecting) {
            roomIo.disconnect();
            autoBuild();
          }
        }, { threshold: 0.45 });
        roomIo.observe(room.parentNode);
      } else {
        autoBuild();
      }
    }

    // gentle tilt that follows the pointer (fine pointers only)
    var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (finePointer && !roomReduce && roomFigure) {
      var heroEl = document.getElementById("hero") || roomFigure;
      var raf = null;
      heroEl.addEventListener("pointermove", function (ev) {
        if (!room.classList.contains("is-tracking")) return;
        var r = roomFigure.getBoundingClientRect();
        var nx = (ev.clientX - (r.left + r.width / 2)) / (r.width / 2);
        var ny = (ev.clientY - (r.top + r.height / 2)) / (r.height / 2);
        nx = Math.max(-1, Math.min(1, nx));
        ny = Math.max(-1, Math.min(1, ny));
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          room.style.setProperty("--tilt-z", (nx * 9).toFixed(2) + "deg");
          room.style.setProperty("--tilt-x", (-ny * 6).toFixed(2) + "deg");
        });
      });
      heroEl.addEventListener("pointerleave", function () {
        room.style.setProperty("--tilt-x", "0deg");
        room.style.setProperty("--tilt-z", "0deg");
      });
    }
  }
})();
