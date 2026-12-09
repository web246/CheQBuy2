'use strict';

document.documentElement.classList.add('js');

const revealGroups = [
  '.hero-copy > *, .hero-visual',
  '.intro-band .proof-item',
  '.journey-intro > *, .prompt-cloud, .journey-cta',
  '.journey-step',
  '.section-heading > *, .service-card',
  '.supplier-heading > *, .supplier-fee, .supplier-stage, .supplier-application, .supplier-tracking',
  '.app-copy > *:not(.visually-hidden), .app-carousel',
  '.questions-heading > *, .faq-item',
  '.contact-inner > *',
  '.footer-main > *, .footer-bottom'
];
const revealTargets = new Set();
revealGroups.forEach(selector => {
  document.querySelectorAll(selector).forEach((element, index) => {
    element.classList.add('reveal-on-scroll');
    element.style.setProperty('--reveal-delay', `${index * 75}ms`);
    revealTargets.add(element);
  });
});

if ('IntersectionObserver' in window && !document.hidden && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
  revealTargets.forEach(element => revealObserver.observe(element));
} else {
  revealTargets.forEach(element => element.classList.add('is-visible'));
}

const siteHeader = document.querySelector('.site-header');
if ('IntersectionObserver' in window) {
  const headerObserver = new IntersectionObserver(([entry]) => {
    siteHeader.classList.toggle('is-scrolled', !entry.isIntersecting);
  });
  headerObserver.observe(document.querySelector('.hero'));
}

const promptCloud = document.querySelector('.prompt-cloud');
const canNudgePrompts = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (promptCloud && canNudgePrompts) {
  const promptChips = [...promptCloud.children];
  const chipOffsets = new Map();
  const promptArea = promptCloud.closest('.journey-section');
  const reach = 185;
  const push = 54;
  let pointer = null;
  let placementQueued = false;

  function placePromptChips() {
    placementQueued = false;
    for (const chip of promptChips) {
      const rect = chip.getBoundingClientRect();
      const [previousX, previousY] = chipOffsets.get(chip) || [0, 0];
      const dx = rect.left + rect.width / 2 - previousX - (pointer?.x ?? -reach * 2);
      const dy = rect.top + rect.height / 2 - previousY - (pointer?.y ?? -reach * 2);
      const distance = Math.hypot(
        Math.max(Math.abs(dx) - rect.width / 2, 0),
        Math.max(Math.abs(dy) - rect.height / 2, 0)
      );
      let x = 0;
      let y = 0;
      if (distance < reach) {
        const force = (1 - distance / reach) ** 2 * push;
        const length = Math.hypot(dx, dy) || 1;
        x = dx / length * force;
        y = dy / length * force;
      }
      chip.style.setProperty('--pointer-x', `${x.toFixed(1)}px`);
      chip.style.setProperty('--pointer-y', `${y.toFixed(1)}px`);
      chipOffsets.set(chip, [x, y]);
    }
  }

  function queuePromptPlacement() {
    if (placementQueued) return;
    placementQueued = true;
    window.requestAnimationFrame(placePromptChips);
  }

  promptArea.addEventListener('pointermove', event => {
    pointer = { x: event.clientX, y: event.clientY };
    queuePromptPlacement();
  });
  promptArea.addEventListener('pointerleave', () => {
    pointer = null;
    queuePromptPlacement();
  });
  window.addEventListener('scroll', () => {
    pointer = null;
    queuePromptPlacement();
  }, { passive: true });
}

const appScreens = [
  ['products.jpeg', 'Products', 'CheQBuy app shop screen showing a catalogue of products'],
  ['product.jpeg', 'Product details', 'CheQBuy app product details screen for a single product']
];

const carouselRegion = document.querySelector('#appCarousel');
const carouselControls = document.querySelector('#appCarouselControls');
const screenImage = document.querySelector('#appScreenImage');
const count = document.querySelector('#appCount');
const dots = document.querySelector('#appDots');
const announcement = document.querySelector('#appScreenAnnouncement');
const playToggle = document.querySelector('#appTogglePlay');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const screenPreloads = appScreens.map(([image]) => {
  const preload = new Image();
  preload.src = `img/${image}`;
  return preload;
});
const autoAdvanceDelay = 3600;
let currentScreen = -1;
let imageRequest = 0;
let autoAdvanceTimer = null;
let manuallyPaused = false;

function showScreen(index, { animate = true, announce = false } = {}) {
  currentScreen = (index + appScreens.length) % appScreens.length;
  const [image, label, alt] = appScreens[currentScreen];
  const request = ++imageRequest;
  const updateImage = () => {
    if (request !== imageRequest) return;

    if (animate && !reducedMotion.matches) {
      screenImage.classList.add('is-changing');
      window.setTimeout(() => {
        if (request !== imageRequest) return;
        screenImage.src = `img/${image}`;
        screenImage.alt = alt;
        window.requestAnimationFrame(() => screenImage.classList.remove('is-changing'));
      }, 130);
    } else {
      screenImage.classList.remove('is-changing');
      screenImage.src = `img/${image}`;
      screenImage.alt = alt;
    }
  };
  const preload = screenPreloads[currentScreen];

  if (preload.complete) {
    if (preload.naturalWidth) {
      updateImage();
    } else {
      console.error(`Unable to load CheQBuy app screen: ${preload.src}`);
    }
  } else {
    preload.addEventListener('load', updateImage, { once: true });
    preload.addEventListener('error', () => {
      if (request === imageRequest) console.error(`Unable to load CheQBuy app screen: ${preload.src}`);
    }, { once: true });
  }

  const screenPosition = `${String(currentScreen + 1).padStart(2, '0')} / ${String(appScreens.length).padStart(2, '0')}`;
  count.textContent = screenPosition;
  carouselRegion.setAttribute('aria-label', `CheQBuy app screens. ${label}, screen ${screenPosition}`);
  if (announce) announcement.textContent = `${label}, screen ${screenPosition}`;

  [...dots.children].forEach((dot, dotIndex) => {
    const active = dotIndex === currentScreen;
    dot.classList.toggle('active', active);
    dot.setAttribute('aria-current', active ? 'true' : 'false');
  });
}

appScreens.forEach(([image, label], index) => {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.className = 'carousel-dot';
  dot.setAttribute('aria-label', `Show ${label} screen`);
  dot.addEventListener('click', () => changeScreen(index));
  dots.append(dot);
});

function stopAutoAdvance() {
  window.clearInterval(autoAdvanceTimer);
  autoAdvanceTimer = null;
}

function startAutoAdvance() {
  const carouselFocused = carouselRegion.contains(document.activeElement) || carouselControls.contains(document.activeElement);
  if (autoAdvanceTimer !== null || manuallyPaused || reducedMotion.matches || document.hidden
    || carouselRegion.matches(':hover') || carouselControls.matches(':hover') || carouselFocused) return;
  autoAdvanceTimer = window.setInterval(() => showScreen(currentScreen + 1), autoAdvanceDelay);
}

function syncAutoAdvance() {
  stopAutoAdvance();
  const motionDisabled = reducedMotion.matches;
  playToggle.disabled = motionDisabled;
  playToggle.setAttribute('aria-label', motionDisabled
    ? 'Automatic screen changes are disabled by your reduced motion setting'
    : manuallyPaused ? 'Play automatic screen changes' : 'Pause automatic screen changes');
  playToggle.setAttribute('aria-pressed', String(manuallyPaused));
  playToggle.textContent = manuallyPaused ? '▶' : 'Ⅱ';
  startAutoAdvance();
}

function changeScreen(index) {
  showScreen(index, { announce: true });
  syncAutoAdvance();
}

document.querySelector('#appPrev').addEventListener('click', () => changeScreen(currentScreen - 1));
document.querySelector('#appNext').addEventListener('click', () => changeScreen(currentScreen + 1));
playToggle.addEventListener('click', () => {
  manuallyPaused = !manuallyPaused;
  syncAutoAdvance();
});
carouselRegion.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') changeScreen(currentScreen - 1);
  if (event.key === 'ArrowRight') changeScreen(currentScreen + 1);
});
carouselRegion.addEventListener('pointerenter', stopAutoAdvance);
carouselRegion.addEventListener('pointerleave', startAutoAdvance);
carouselControls.addEventListener('pointerenter', stopAutoAdvance);
carouselControls.addEventListener('pointerleave', startAutoAdvance);
carouselRegion.addEventListener('focusin', stopAutoAdvance);
carouselRegion.addEventListener('focusout', event => {
  if (!carouselRegion.contains(event.relatedTarget)) startAutoAdvance();
});
carouselControls.addEventListener('focusin', stopAutoAdvance);
carouselControls.addEventListener('focusout', event => {
  if (!carouselControls.contains(event.relatedTarget)) startAutoAdvance();
});
document.addEventListener('visibilitychange', syncAutoAdvance);
reducedMotion.addEventListener('change', syncAutoAdvance);
showScreen(0, { animate: false });
syncAutoAdvance();

const whatsappChatButton = document.querySelector('#whatsappChatButton');
const whatsappChatPanel = document.querySelector('#whatsappChatPanel');
const whatsappChatClose = document.querySelector('#whatsappChatClose');

function setWhatsAppChat(open) {
  whatsappChatPanel.hidden = !open;
  whatsappChatButton.setAttribute('aria-expanded', String(open));
  whatsappChatButton.setAttribute('aria-label', open ? 'Close WhatsApp chat' : 'Open WhatsApp chat');
  if (open) whatsappChatClose.focus();
}

whatsappChatButton.addEventListener('click', () => {
  setWhatsAppChat(whatsappChatPanel.hidden);
});
whatsappChatClose.addEventListener('click', () => {
  setWhatsAppChat(false);
  whatsappChatButton.focus();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !whatsappChatPanel.hidden) {
    setWhatsAppChat(false);
    whatsappChatButton.focus();
  }
});

const menuToggle = document.querySelector('#menuToggle');
const siteNav = document.querySelector('#siteNav');

menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Open navigation' : 'Close navigation');
  siteNav.classList.toggle('is-open', !isOpen);
});

siteNav.addEventListener('click', event => {
  if (event.target.closest('a')) {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
    siteNav.classList.remove('is-open');
  }
});

const supplierApplicationForm = document.querySelector('#supplierApplicationForm');
const supplierWizard = document.querySelector('#supplierWizard');
const supplierPanels = [...supplierApplicationForm.querySelectorAll('[data-supplier-step]')];
const supplierProgress = [...supplierWizard.querySelectorAll('[data-supplier-progress]')];
const supplierStepNumber = document.querySelector('#supplierStepNumber');
let currentSupplierStep = 1;

function updateSupplierReview() {
  const reviewFields = [
    ['businessName', '#supplierReviewBusiness'],
    ['contactName', '#supplierReviewContact'],
    ['email', '#supplierReviewEmail'],
    ['phone', '#supplierReviewPhone'],
    ['products', '#supplierReviewProducts']
  ];
  reviewFields.forEach(([name, selector]) => {
    const field = supplierApplicationForm.elements.namedItem(name);
    document.querySelector(selector).textContent = field.value.trim() || '—';
  });

  [
    ['#supplierRegistrationFiles', '#supplierReviewRegistration'],
    ['#supplierSupportingFiles', '#supplierReviewSupporting']
  ].forEach(([inputSelector, listSelector]) => {
    const input = document.querySelector(inputSelector);
    const list = document.querySelector(listSelector);
    list.replaceChildren();
    [...input.files].forEach(file => {
      const item = document.createElement('li');
      item.textContent = `${file.name} · ${formatFileSize(file.size)}`;
      list.append(item);
    });
  });
}

function showSupplierStep(step) {
  currentSupplierStep = step;
  supplierPanels.forEach(panel => {
    panel.hidden = Number(panel.dataset.supplierStep) !== step;
  });
  supplierProgress.forEach(progressStep => {
    const stepNumber = Number(progressStep.dataset.supplierProgress);
    progressStep.classList.toggle('is-complete', stepNumber < step);
    if (stepNumber === step) {
      progressStep.setAttribute('aria-current', 'step');
    } else {
      progressStep.removeAttribute('aria-current');
    }
  });
  supplierStepNumber.textContent = String(step).padStart(2, '0');
  supplierWizard.scrollIntoView({ block: 'start' });
  supplierPanels.find(panel => Number(panel.dataset.supplierStep) === step)
    .querySelector('h4').focus({ preventScroll: true });
}

supplierApplicationForm.querySelectorAll('[data-supplier-next]').forEach(button => {
  button.addEventListener('click', () => {
    const panel = button.closest('.supplier-panel');
    const invalidField = panel.querySelector(':invalid');
    if (invalidField) {
      invalidField.reportValidity();
      return;
    }
    if (currentSupplierStep === 2) updateSupplierReview();
    showSupplierStep(currentSupplierStep + 1);
  });
});

supplierApplicationForm.querySelectorAll('[data-supplier-back]').forEach(button => {
  button.addEventListener('click', () => showSupplierStep(currentSupplierStep - 1));
});

supplierApplicationForm.addEventListener('submit', event => {
  event.preventDefault();
  if (currentSupplierStep === 3) showSupplierStep(4);
});

const supplierUploadFields = [
  [document.querySelector('#supplierRegistrationFiles'), document.querySelector('#supplierRegistrationList')],
  [document.querySelector('#supplierSupportingFiles'), document.querySelector('#supplierSupportingList')]
];

function formatFileSize(bytes) {
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  return `${size.toFixed(unitIndex ? 1 : 0)} ${units[unitIndex]}`;
}

supplierUploadFields.forEach(([input, list]) => {
  const zone = input.closest('.supplier-upload-zone');
  const error = input.closest('.supplier-upload-field').querySelector('.supplier-upload-error');

  function updateFiles(files) {
    const acceptedFiles = files.filter(file => /\.(pdf|jpe?g|png)$/i.test(file.name));
    const rejectedCount = files.length - acceptedFiles.length;
    const transfer = new DataTransfer();
    acceptedFiles.forEach(file => transfer.items.add(file));
    input.files = transfer.files;
    error.textContent = rejectedCount
      ? 'Some files were not added. Choose PDF, JPG or PNG files.'
      : '';
    error.hidden = !rejectedCount;
    list.replaceChildren();

    [...input.files].forEach((file, index) => {
      const item = document.createElement('li');
      const fileName = document.createElement('span');
      fileName.className = 'supplier-upload-file-name';
      fileName.textContent = file.name;
      const fileSize = document.createElement('span');
      fileSize.className = 'supplier-upload-file-size';
      fileSize.textContent = formatFileSize(file.size);
      const removeButton = document.createElement('button');
      removeButton.className = 'supplier-upload-remove';
      removeButton.type = 'button';
      removeButton.setAttribute('aria-label', `Remove ${file.name}`);
      removeButton.textContent = '×';
      removeButton.addEventListener('click', () => {
        updateFiles([...input.files].filter((_, fileIndex) => fileIndex !== index));
      });
      item.append(fileName, fileSize, removeButton);
      list.append(item);
    });
  }

  input.addEventListener('change', () => updateFiles([...input.files]));
  zone.addEventListener('dragover', event => {
    event.preventDefault();
    zone.classList.add('is-dragging');
  });
  zone.addEventListener('dragleave', () => zone.classList.remove('is-dragging'));
  zone.addEventListener('drop', event => {
    event.preventDefault();
    zone.classList.remove('is-dragging');
    updateFiles([...input.files, ...event.dataTransfer.files]);
  });
});
