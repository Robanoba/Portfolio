/**
 * ============================================================================
 * ССЫЛКА НА РЕЗЮМЕ (PDF) — НАСТРАИВАЕТСЯ ЗДЕСЬ
 * ============================================================================
 * Чтобы убрать заглушку и подключить реальное резюме:
 * 1) Положите ваш PDF-файл в папку portfolio/assets/ (например: assets/Pak_Robert_CV.pdf)
 *    и впишите путь: const CV_PDF_URL = "assets/Pak_Robert_CV.pdf";
 * 2) Либо вставьте прямую внешнюю ссылку (Google Drive / Dropbox / сайт):
 *    const CV_PDF_URL = "https://example.com/Pak_Robert_CV.pdf";
 */
const CV_PDF_URL = "assets/docs/Pak_Robert_CV.pdf";
const CV_DOWNLOAD_FILENAME = "UI UX 디자이너_PAK ROBERT.pdf";

(() => {
  "use strict";

  const body = document.body;
  const header = document.getElementById("site-header");
  const navProjects = document.getElementById("nav-projects");
  const navCv = document.getElementById("nav-cv");
  const navAbout = document.getElementById("nav-about");
  const navBrand = document.getElementById("nav-brand");

  const stage16x9 = document.getElementById("stage-16x9");
  const heroBgImg = document.getElementById("hero-bg-img");
  const projectsBgImg = document.getElementById("projects-bg-img");
  const screenHero = document.getElementById("screen-hero");
  const screenProjects = document.getElementById("screen-projects");
  const transitionLayer = document.getElementById("transition-layer");
  const transitionVideoFwd = document.getElementById("transition-video-fwd");
  const transitionVideoRev = document.getElementById("transition-video-rev");
  const designerCard = document.getElementById("designer-card");
  const cardPdfBtn = document.getElementById("card-pdf-btn");

  const macbookScreen = document.getElementById("macbook-screen");
  const caseSlides = Array.from(document.querySelectorAll(".case-slide"));
  const caseDots = Array.from(document.querySelectorAll(".case-dot"));
  const btnPrevCase = document.getElementById("btn-prev-case");
  const btnNextCase = document.getElementById("btn-next-case");

  const caseScreens = {
    "case-1": document.getElementById("screen-case-1"),
    "case-2": document.getElementById("screen-case-2"),
    "case-3": document.getElementById("screen-case-3")
  };
  const aboutScreen = document.getElementById("screen-about");
  const aboutPdfBtn = document.getElementById("about-pdf-btn");
  const backButtons = Array.from(document.querySelectorAll("[data-back-projects]"));
  const sketchfabIframe = document.getElementById("sketchfab-iframe");
  const toastEl = document.getElementById("toast");

  let currentScreen = "hero"; // "hero" | "projects" | "case-1" | "case-2" | "case-3" | "about"
  let activeCase = 0; // 0, 1, 2
  let isTransitioning = false;
  let scrollLockUntil = 0;
  let toastTimer = null;
  let touchStartX = 0;
  let touchStartY = 0;

  /* ---------------------------------------------------------
     Pre-decode Hero & Projects Backgrounds (zero composite blink)
     --------------------------------------------------------- */
  [heroBgImg, projectsBgImg].forEach((img) => {
    if (img && typeof img.decode === "function") {
      img.decode().catch(() => {});
    }
  });

  /* ---------------------------------------------------------
     Responsive 16:9 Stage Metrics
     --------------------------------------------------------- */
  function updateStageMetrics() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (vw <= 768) {
      document.documentElement.style.removeProperty("--s");
      document.documentElement.style.removeProperty("--card-left");
      document.documentElement.style.removeProperty("--arrow-left");
      document.documentElement.style.removeProperty("--arrow-right");
      return;
    }

    const rect = stage16x9.getBoundingClientRect();
    const stageW = rect.width > 0 ? rect.width : Math.min(vw, (vh * 16) / 9);
    const s = stageW / 1920;

    document.documentElement.style.setProperty("--s", s.toFixed(6));
    document.documentElement.style.setProperty("--card-left", `${(130 * s).toFixed(2)}px`);
    document.documentElement.style.setProperty("--arrow-left", `${(174 * s).toFixed(2)}px`);
    document.documentElement.style.setProperty("--arrow-right", `${(174 * s).toFixed(2)}px`);
  }

  /* ---------------------------------------------------------
     Toast & Resume PDF Handling
     --------------------------------------------------------- */
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 3800);
  }

  function openInNewTab(url) {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function handleResumeDownload() {
    const url = CV_PDF_URL.trim();
    if (!url) {
      showToast("Резюме (PDF) пока не прикреплено. Добавьте ссылку или файл в CV_PDF_URL в файле app.js.");
      return;
    }
    openInNewTab(url);
  }

  /* ---------------------------------------------------------
     Screen & Media Lifecycle Management
     --------------------------------------------------------- */
  function pauseAllCaseVideos() {
    document.querySelectorAll(".case-video").forEach((video) => {
      if (!video.paused) video.pause();
    });
  }

  function syncSketchfab(screenName) {
    if (!sketchfabIframe) return;
    if (screenName === "case-1") {
      if (!sketchfabIframe.getAttribute("src")) {
        sketchfabIframe.setAttribute("src", sketchfabIframe.dataset.src || "");
      }
    } else if (sketchfabIframe.getAttribute("src")) {
      sketchfabIframe.removeAttribute("src");
    }
  }

  function updateHeaderState(screenName) {
    navProjects.classList.toggle(
      "is-active",
      screenName === "projects" || screenName.startsWith("case-")
    );
    navAbout.classList.toggle("is-active", screenName === "about");

    let scrollY = 0;
    if (caseScreens[screenName]) scrollY = caseScreens[screenName].scrollTop;
    if (screenName === "about") scrollY = aboutScreen.scrollTop;
    header.classList.toggle("header-scrolled", scrollY > 50);
  }

  function resetTransitionVideos() {
    [transitionVideoFwd, transitionVideoRev].forEach((vid) => {
      if (!vid) return;
      vid.pause();
      vid.classList.remove("is-visible");
      if (vid.readyState >= 1 && vid.currentTime > 0.02) {
        try {
          vid.currentTime = 0;
        } catch (_) {}
      }
    });
    transitionLayer.classList.remove("is-active", "is-instant");
  }

  function setScreen(nextScreen) {
    if (isTransitioning) return;

    const prevScreen = currentScreen;
    if (prevScreen !== nextScreen) {
      pauseAllCaseVideos();
    }

    currentScreen = nextScreen;
    body.setAttribute("data-screen", nextScreen);

    resetTransitionVideos();

    if (nextScreen === "hero") {
      screenProjects.classList.remove("is-active", "is-instant", "projects-ui-hidden");
      screenHero.classList.add("is-active");
      designerCard.classList.remove("card-flying-out");
      scrollLockUntil = performance.now() + 450;
    } else if (nextScreen === "projects") {
      screenHero.classList.remove("is-active");
      screenProjects.classList.remove("is-instant", "projects-ui-hidden");
      screenProjects.classList.add("is-active");
      designerCard.classList.add("card-flying-out");
      scrollLockUntil = performance.now() + 450;
    } else {
      // case-1, case-2, case-3, or about
      const targetEl = caseScreens[nextScreen] || aboutScreen;
      if (targetEl) targetEl.scrollTop = 0;
    }

    syncSketchfab(nextScreen);
    updateHeaderState(nextScreen);
  }

  /* ---------------------------------------------------------
     Zero-Blink Video Frame Helper
     --------------------------------------------------------- */
  function waitForPaintedFrame(video, callback) {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      callback();
    };
    if (typeof video.requestVideoFrameCallback === "function") {
      video.requestVideoFrameCallback(() => finish());
      setTimeout(finish, 120);
    } else {
      requestAnimationFrame(() => requestAnimationFrame(finish));
    }
  }

  /* ---------------------------------------------------------
     Hero -> Forward Transition Video -> Projects Sequence
     --------------------------------------------------------- */
  function startHeroTransition() {
    if (isTransitioning || currentScreen !== "hero") return;
    isTransitioning = true;

    const finishToProjects = () => {
      screenProjects.classList.add("projects-ui-hidden", "is-active");
      currentScreen = "projects";
      body.setAttribute("data-screen", "projects");
      updateHeaderState("projects");

      setTimeout(() => {
        screenProjects.classList.remove("projects-ui-hidden");
        transitionLayer.classList.add("is-instant");
        transitionLayer.classList.remove("is-active");
        transitionVideoFwd.classList.remove("is-visible");
        screenHero.classList.remove("is-active");

        requestAnimationFrame(() => {
          transitionLayer.classList.remove("is-instant");
          if (transitionVideoFwd.readyState >= 1) {
            try {
              transitionVideoFwd.currentTime = 0;
            } catch (_) {}
          }
          isTransitioning = false;
          scrollLockUntil = performance.now() + 450;
        });
      }, 180);
    };

    const onEnded = () => {
      transitionVideoFwd.removeEventListener("ended", onEnded);
      finishToProjects();
    };

    // 1. Fly designer card smoothly upward (above transition layer)
    designerCard.classList.add("card-flying-out");

    // 2. Prepare forward video cleanly without touching currentTime if already at 0
    transitionVideoRev.classList.remove("is-visible");
    transitionVideoRev.pause();
    if (transitionVideoFwd.readyState >= 1 && transitionVideoFwd.currentTime > 0.05) {
      try {
        transitionVideoFwd.currentTime = 0;
      } catch (_) {}
    }

    transitionVideoFwd.addEventListener("ended", onEnded, { once: true });

    const playPromise = transitionVideoFwd.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          waitForPaintedFrame(transitionVideoFwd, () => {
            transitionLayer.classList.add("is-instant", "is-active");
            transitionVideoFwd.classList.add("is-visible");
            requestAnimationFrame(() => {
              screenHero.classList.remove("is-active");
            });
          });
        })
        .catch(() => {
          transitionVideoFwd.removeEventListener("ended", onEnded);
          isTransitioning = false;
          setScreen("projects");
        });
    } else {
      waitForPaintedFrame(transitionVideoFwd, () => {
        transitionLayer.classList.add("is-instant", "is-active");
        transitionVideoFwd.classList.add("is-visible");
        requestAnimationFrame(() => {
          screenHero.classList.remove("is-active");
        });
      });
    }
  }

  /* ---------------------------------------------------------
     Projects -> Reverse Transition Video -> Hero Sequence
     --------------------------------------------------------- */
  function startReverseTransition() {
    if (isTransitioning || currentScreen !== "projects") return;
    isTransitioning = true;

    const finishToHero = () => {
      currentScreen = "hero";
      body.setAttribute("data-screen", "hero");
      updateHeaderState("hero");

      // Show Screen 1 beneath transition layer only right as reverse video ends
      screenHero.classList.add("is-instant", "is-active");

      requestAnimationFrame(() => {
        screenHero.classList.remove("is-instant");
        transitionVideoRev.classList.remove("is-visible");
        designerCard.classList.remove("card-flying-out");

        setTimeout(() => {
          transitionLayer.classList.add("is-instant");
          transitionLayer.classList.remove("is-active");
          screenProjects.classList.remove("projects-ui-hidden", "is-instant");

          requestAnimationFrame(() => {
            transitionLayer.classList.remove("is-instant");
            if (transitionVideoRev.readyState >= 1) {
              try {
                transitionVideoRev.currentTime = 0;
              } catch (_) {}
            }
            isTransitioning = false;
            scrollLockUntil = performance.now() + 450;
          });
        }, 220);
      });
    };

    // 1. Fade MacBook UI content & arrows smoothly to reveal clean dark MacBook frame
    screenProjects.classList.add("projects-ui-hidden");
    designerCard.classList.add("card-flying-out");

    setTimeout(() => {
      transitionVideoFwd.classList.remove("is-visible");
      transitionVideoFwd.pause();
      if (transitionVideoRev.readyState >= 1 && transitionVideoRev.currentTime > 0.05) {
        try {
          transitionVideoRev.currentTime = 0;
        } catch (_) {}
      }

      const onEnded = () => {
        transitionVideoRev.removeEventListener("ended", onEnded);
        finishToHero();
      };
      transitionVideoRev.addEventListener("ended", onEnded, { once: true });

      const playPromise = transitionVideoRev.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            waitForPaintedFrame(transitionVideoRev, () => {
              transitionLayer.classList.add("is-instant", "is-active");
              transitionVideoRev.classList.add("is-visible");
              requestAnimationFrame(() => {
                screenProjects.classList.remove("is-active");
              });
            });
          })
          .catch(() => {
            transitionVideoRev.removeEventListener("ended", onEnded);
            isTransitioning = false;
            setScreen("hero");
          });
      } else {
        waitForPaintedFrame(transitionVideoRev, () => {
          transitionLayer.classList.add("is-instant", "is-active");
          transitionVideoRev.classList.add("is-visible");
          requestAnimationFrame(() => {
            screenProjects.classList.remove("is-active");
          });
        });
      }
    }, 220);
  }

  /* ---------------------------------------------------------
     Screen 2 Case Carousel (Manual Only)
     --------------------------------------------------------- */
  function setActiveCase(nextIndex, direction = 1) {
    const total = caseSlides.length;
    const normalized = ((nextIndex % total) + total) % total;
    if (normalized === activeCase) return;

    const prevSlide = caseSlides[activeCase];
    const nextSlide = caseSlides[normalized];

    prevSlide.classList.remove("is-current", "is-exit-left", "is-exit-right");
    prevSlide.classList.add(direction >= 0 ? "is-exit-left" : "is-exit-right");

    nextSlide.classList.remove("is-exit-left", "is-exit-right");
    nextSlide.style.transition = "none";
    nextSlide.style.transform = `translateX(${direction >= 0 ? 36 : -36}px)`;
    nextSlide.style.opacity = "0";
    void nextSlide.offsetWidth;

    nextSlide.style.transition = "";
    nextSlide.style.transform = "";
    nextSlide.style.opacity = "";
    nextSlide.classList.add("is-current");

    activeCase = normalized;
    caseDots.forEach((dot, idx) => {
      dot.classList.toggle("is-active", idx === activeCase);
    });
  }

  function openActiveCaseDetail() {
    if (currentScreen !== "projects" || isTransitioning) return;
    const currentSlide = caseSlides[activeCase];
    const pdfUrl = currentSlide ? currentSlide.dataset.pdfUrl : "";
    if (pdfUrl) {
      openInNewTab(pdfUrl);
      return;
    }
    setScreen(`case-${activeCase + 1}`);
  }

  /* ---------------------------------------------------------
     Event Listeners: Navigation & Controls
     --------------------------------------------------------- */
  navProjects.addEventListener("click", () => {
    setScreen("projects");
  });

  navAbout.addEventListener("click", () => {
    setScreen("about");
  });

  navBrand.addEventListener("click", () => {
    if (currentScreen !== "hero") {
      setScreen("hero");
    }
  });

  navCv.addEventListener("click", handleResumeDownload);
  cardPdfBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    handleResumeDownload();
  });
  aboutPdfBtn.addEventListener("click", handleResumeDownload);

  btnPrevCase.addEventListener("click", (e) => {
    e.stopPropagation();
    setActiveCase(activeCase - 1, -1);
  });

  btnNextCase.addEventListener("click", (e) => {
    e.stopPropagation();
    setActiveCase(activeCase + 1, 1);
  });

  caseDots.forEach((dot) => {
    dot.addEventListener("click", (e) => {
      e.stopPropagation();
      const target = Number(dot.dataset.goto);
      if (!Number.isNaN(target)) {
        setActiveCase(target, target >= activeCase ? 1 : -1);
      }
    });
  });

  macbookScreen.addEventListener("click", openActiveCaseDetail);
  macbookScreen.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openActiveCaseDetail();
    }
  });

  backButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setScreen("projects");
    });
  });

  /* Scroll Header Contrast on Case & About Screens */
  Object.entries(caseScreens).forEach(([name, el]) => {
    el.addEventListener("scroll", () => {
      if (currentScreen === name) updateHeaderState(name);
    });
  });
  aboutScreen.addEventListener("scroll", () => {
    if (currentScreen === "about") updateHeaderState("about");
  });

  /* ---------------------------------------------------------
     Wheel & Touch Navigation between Screen 1 and Screen 2
     --------------------------------------------------------- */
  window.addEventListener(
    "wheel",
    (e) => {
      if (isTransitioning || performance.now() < scrollLockUntil) return;

      if (currentScreen === "hero" && e.deltaY > 24) {
        startHeroTransition();
      } else if (currentScreen === "projects" && e.deltaY < -35) {
        startReverseTransition();
      }
    },
    { passive: true }
  );

  window.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );

  window.addEventListener(
    "touchend",
    (e) => {
      if (isTransitioning || performance.now() < scrollLockUntil) return;
      if (e.changedTouches.length !== 1) return;

      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;

      if (currentScreen === "hero" && dy < -45 && Math.abs(dy) > Math.abs(dx)) {
        startHeroTransition();
      } else if (currentScreen === "projects") {
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
          setActiveCase(dx < 0 ? activeCase + 1 : activeCase - 1, dx < 0 ? 1 : -1);
        } else if (dy > 55 && Math.abs(dy) > Math.abs(dx)) {
          startReverseTransition();
        }
      }
    },
    { passive: true }
  );

  /* Keyboard Shortcuts */
  window.addEventListener("keydown", (e) => {
    if (isTransitioning) return;

    if (currentScreen === "hero" && (e.key === "ArrowDown" || e.key === "PageDown")) {
      e.preventDefault();
      startHeroTransition();
    } else if (currentScreen === "projects") {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setActiveCase(activeCase - 1, -1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setActiveCase(activeCase + 1, 1);
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        startReverseTransition();
      }
    } else if (currentScreen.startsWith("case-") && e.key === "Escape") {
      setScreen("projects");
    }
  });

  window.addEventListener("resize", updateStageMetrics);
  updateStageMetrics();
  updateHeaderState("hero");
})();
