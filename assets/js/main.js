(function () {
  "use strict";

  /* ---------- contact form: Web3Forms ----------
     Enquiries are emailed to sales@skinteriorllp.com by Web3Forms.
     The access key is public by design (it only allows sending to that inbox). */
  var CONTACT_FORM_ENDPOINT = "https://api.web3forms.com/submit";
  var WEB3FORMS_ACCESS_KEY = "d32b0a4c-8b22-4e03-a754-ce3dcb94d6ec";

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
  var INITIAL_COUNT = 4; // one ribbon row until "Show all" is pressed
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
        var duration = target > 1000 ? 1800 : 1400;
        var step = function (ts) {
          if (start === null) start = ts;
          var t = Math.min((ts - start) / duration, 1);
          var eased = 1 - Math.pow(1 - t, 3);
          // Indian digit grouping (1,25,000); suffix defaults to "+"
          var suffix = el.hasAttribute("data-suffix") ? el.getAttribute("data-suffix") : "+";
          el.textContent = Math.round(target * eased).toLocaleString("en-IN") + suffix;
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

  /* ---------- contact form: send via Web3Forms ---------- */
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

      var trap = contactForm.querySelector('input[name="botcheck"]');
      if (trap && trap.checked) { return; }

      var originalLabel = formSubmit.textContent;
      formSubmit.disabled = true;
      formSubmit.textContent = "Sending...";
      formStatus.textContent = "Sending your message...";

      var val = function (name) {
        var el = contactForm.elements[name];
        return el ? el.value.trim() : "";
      };
      var payload = {
        access_key: WEB3FORMS_ACCESS_KEY,
        subject: "New website enquiry: " + val("name") + (val("city") ? " (" + val("city") + ")" : ""),
        from_name: "SK Interior LLP website",
        name: val("name"),
        email: val("email"),
        phone: val("phone"),
        city: val("city"),
        message: val("message") || "(no message)",
        page: window.location.href
      };

      var fail = function () {
        formSubmit.disabled = false;
        formSubmit.textContent = originalLabel;
        formStatus.textContent = "Couldn't send right now. Please call +91 98702 00076 or email sales@skinteriorllp.com.";
      };

      fetch(CONTACT_FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (res) { return res.json().catch(function () { return {}; }); })
        .then(function (data) {
          if (data && data.success) {
            window.location.href = "thank-you.html";
          } else {
            fail();
          }
        })
        .catch(fail);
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

  /* ---------- "View project" -> open that project's photos in the lightbox ---------- */
  document.querySelectorAll("[data-open-category]").forEach(function (link) {
    link.addEventListener("click", function (ev) {
      var cat = link.getAttribute("data-open-category");
      var btn = document.querySelector('.filter-btn[data-filter="' + cat + '"]');
      if (!btn) return;
      ev.preventDefault();
      btn.click();
      // open on the same photo the card shows, else the project's first photo
      var first = document.querySelector('.project-item[data-category="' + cat + '"]');
      var card = link.closest(".fp-card");
      var thumb = card && card.querySelector(".fp-img img");
      if (thumb) {
        var file = thumb.getAttribute("src").split("/").pop();
        Array.prototype.some.call(document.querySelectorAll('.project-item[data-category="' + cat + '"] img'), function (img) {
          if ((img.getAttribute("src") || "").split("/").pop() === file) {
            first = img.closest(".project-item");
            return true;
          }
          return false;
        });
      }
      if (first) first.click();
    });
  });

  /* ---------- services index: hover / focus shows that service's photo ---------- */
  var serviceCards = document.querySelectorAll(".services-track .service-card");
  if (serviceCards.length) {
    var setService = function (card) {
      serviceCards.forEach(function (c) {
        c.classList.toggle("is-active", c === card);
      });
    };
    serviceCards.forEach(function (card) {
      card.setAttribute("tabindex", "0");
      card.addEventListener("mouseenter", function () { setService(card); });
      card.addEventListener("focus", function () { setService(card); });
    });
    setService(serviceCards[0]);
  }

  /* ---------- hero: slow crossfade between three projects ---------- */
  var hxSlides = document.querySelectorAll(".hx-slide");
  var hxNames = document.querySelectorAll(".hx-slide-names li");
  if (hxSlides.length > 1 && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
    var hxIndex = 0;
    setInterval(function () {
      if (document.hidden) return;
      hxSlides[hxIndex].classList.remove("is-active");
      if (hxNames[hxIndex]) hxNames[hxIndex].classList.remove("is-active");
      hxIndex = (hxIndex + 1) % hxSlides.length;
      hxSlides[hxIndex].classList.add("is-active");
      if (hxNames[hxIndex]) hxNames[hxIndex].classList.add("is-active");
    }, 6500);
  }

  /* ---------- flagship projects: sector tabs ---------- */
  var fpTabs = document.querySelectorAll(".fp-tab");
  var fpCards = document.querySelectorAll(".fp-card");
  var fpEmpty = document.querySelector(".fp-empty");
  fpTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      var sector = tab.getAttribute("data-sector");
      fpTabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      var label = document.getElementById("fp-showing-label");
      if (label) {
        label.textContent = {
          residence: "residential",
          workspace: "commercial",
          hospitality: "hospitality",
          healthcare: "healthcare"
        }[sector] || sector;
      }
      var shown = 0;
      fpCards.forEach(function (card) {
        var match = sector === "all" || card.getAttribute("data-sector") === sector;
        card.hidden = !match;
        if (match) shown++;
      });
      if (fpEmpty) fpEmpty.hidden = shown > 0;
      var grid = document.querySelector(".fp-grid");
      if (grid) grid.classList.toggle("is-filtered", sector !== "all");
    });
  });

  /* ---------- the way we work: tabs (arrow keys move between steps) ---------- */
  var wowTabs = Array.prototype.slice.call(document.querySelectorAll(".wow-tab"));
  var selectWow = function (tab, focus) {
    wowTabs.forEach(function (t) {
      var on = t === tab;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute("aria-controls"));
      if (panel) {
        panel.hidden = !on;
        panel.classList.toggle("is-active", on);
      }
    });
    if (focus) tab.focus();
  };
  wowTabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { selectWow(tab, false); });
    tab.addEventListener("keydown", function (e) {
      var next = null;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") next = wowTabs[(i + 1) % wowTabs.length];
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = wowTabs[(i - 1 + wowTabs.length) % wowTabs.length];
      if (e.key === "Home") next = wowTabs[0];
      if (e.key === "End") next = wowTabs[wowTabs.length - 1];
      if (next) {
        e.preventDefault();
        selectWow(next, true);
      }
    });
  });

  /* ---------- header work types: jump to that sector in flagship projects ---------- */
  document.querySelectorAll("[data-jump-sector]").forEach(function (link) {
    link.addEventListener("click", function () {
      var tab = document.querySelector('.fp-tab[data-sector="' + link.getAttribute("data-jump-sector") + '"]');
      if (tab) tab.click();
    });
  });

  /* ---------- header: transparent over the hero, solid once it scrolls away ---------- */
  var heroEl = document.getElementById("hero");
  var centerHeader = document.querySelector(".site-header--center");
  if (heroEl && centerHeader) {
    var checkHero = function () {
      var past = heroEl.getBoundingClientRect().bottom <= centerHeader.offsetHeight;
      centerHeader.classList.toggle("is-past-hero", past);
    };
    window.addEventListener("scroll", checkHero, { passive: true });
    window.addEventListener("resize", checkHero);
    checkHero();
  }

  /* ---------- making process: show more + one video at a time ---------- */
  var mkGrid = document.getElementById("mk-grid");
  var mkMore = document.getElementById("mk-more");
  if (mkGrid && mkMore) {
    mkMore.addEventListener("click", function () {
      var open = mkGrid.classList.toggle("is-collapsed") === false;
      mkMore.setAttribute("aria-expanded", open ? "true" : "false");
      mkMore.textContent = open ? "Show fewer" : "Show all 18 clips and photos";
      if (!open) mkGrid.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
  /* clips play muted on a loop while they are on screen, pause when scrolled away */
  var mkVideos = document.querySelectorAll(".mk-card video");
  var mkReduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (mkVideos.length) {
    mkVideos.forEach(function (v) {
      v.muted = true;
      if (mkReduce) {
        v.removeAttribute("autoplay");
        v.pause();
      }
    });
    if (!mkReduce && "IntersectionObserver" in window) {
      var vio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var v = en.target;
          if (en.isIntersecting && v.offsetParent !== null) {
            if (v.preload !== "auto") v.preload = "auto";
            var pr = v.play();
            if (pr && pr.catch) pr.catch(function () {});
          } else {
            v.pause();
          }
        });
      }, { threshold: 0.35 });
      mkVideos.forEach(function (v) { vio.observe(v); });
      // collapsed cards become visible after "Show all": re-check them
      if (mkMore) {
        mkMore.addEventListener("click", function () {
          mkVideos.forEach(function (v) {
            vio.unobserve(v);
            vio.observe(v);
          });
        });
      }
    }
  }
})();
