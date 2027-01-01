(() => {
  const cartStorageKey = 'wenCart';
  let cart = [];

  const qs = (selector, scope = document) => scope.querySelector(selector);
  const qsa = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  const nelliesGardenPage = {
    href: 'nellies-garden.html',
    label: "Nellie's Garden"
  };
  const whiteEagleBsflPage = {
    href: 'white-eagle-bsfl.html',
    label: "White Eagle BSFL"
  };

  const navToggle = qs('.nav-toggle');
  const nav = qs('.site-nav');
  const cartToggle = qs('.cart-toggle');
  const cartPanel = qs('[data-cart-panel]');
  const cartClose = qs('.cart-close');
  const cartItemsContainer = qs('[data-cart-items]');
  const cartCount = qs('[data-cart-count]');
  const cartTotal = qs('[data-cart-total]');
  const checkoutBtn = qs('[data-checkout]');
  const hasShopifyBuyButton = Boolean(qs('[data-shopify-buy-button]'));
  const uiState = {
    navOpen: false,
    cartOpen: false,
    modalOpen: false
  };
  const metaCapiEndpoint = '/api/meta-capi';

  const createMetaEventId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

  const ensureMetaEventId = (eventName) => {
    if (!eventName) return '';
    window.__wenMetaEventIds = window.__wenMetaEventIds || {};
    if (!window.__wenMetaEventIds[eventName]) {
      window.__wenMetaEventIds[eventName] = createMetaEventId();
    }
    return window.__wenMetaEventIds[eventName];
  };

  const readCookie = (name) => {
    if (!name || !document.cookie) return '';
    const encodedName = `${encodeURIComponent(name)}=`;
    const parts = document.cookie.split(';');
    for (const part of parts) {
      const cookie = part.trim();
      if (!cookie.startsWith(encodedName)) continue;
      return decodeURIComponent(cookie.slice(encodedName.length));
    }
    return '';
  };

  const sendPageViewToMetaCapi = () => {
    if (window.__wenMetaCapiPageViewSent) return;
    window.__wenMetaCapiPageViewSent = true;

    const eventId = ensureMetaEventId('PageView');
    if (!eventId) return;

    const payload = {
      event_name: 'PageView',
      event_id: eventId,
      event_source_url: window.location.href,
      fbp: readCookie('_fbp'),
      fbc: readCookie('_fbc')
    };

    fetch(metaCapiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(() => {});
  };

  const syncPageScrollLock = () => {
    const shouldLock = uiState.navOpen || uiState.cartOpen || uiState.modalOpen;
    document.body.style.overflow = shouldLock ? 'hidden' : '';
  };

  const setNavOpen = (isOpen) => {
    uiState.navOpen = Boolean(isOpen);
    if (nav && navToggle) {
      nav.classList.toggle('is-open', uiState.navOpen);
      navToggle.setAttribute('aria-expanded', String(uiState.navOpen));
    }
    syncPageScrollLock();
  };

  const setCartOpen = (isOpen) => {
    uiState.cartOpen = Boolean(isOpen);
    if (cartPanel) {
      cartPanel.classList.toggle('is-open', uiState.cartOpen);
      cartPanel.setAttribute('aria-hidden', String(!uiState.cartOpen));
    }
    syncPageScrollLock();
  };

  const setModalOpen = (isOpen) => {
    uiState.modalOpen = Boolean(isOpen);
    syncPageScrollLock();
  };

  const getProductContainerFromButton = (button) =>
    button.closest('[data-product-card]') ||
    button.closest('.product-card') ||
    button.closest('.product-tile') ||
    button.closest('article');

  const getProductTitleFromContainer = (productContainer) => {
    const productTitle = productContainer?.querySelector('h3');
    return (productTitle?.textContent || '').trim();
  };

  const isComingSoonProduct = (productContainer) => /\(coming soon\)/i.test(getProductTitleFromContainer(productContainer));

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(value);
  };

  const loadCart = () => {
    try {
      const stored = localStorage.getItem(cartStorageKey);
      cart = stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.warn('Unable to parse cart data', error);
      cart = [];
    }
  };

  const saveCart = () => {
    localStorage.setItem(cartStorageKey, JSON.stringify(cart));
  };

  const renderCart = () => {
    if (!cartItemsContainer) return;
    cartItemsContainer.innerHTML = '';

    if (!cart.length) {
      const empty = document.createElement('p');
      empty.className = 'cart-empty';
      empty.textContent = 'Your cart is currently empty. Explore our formulations tailored to every companion animal.';
      cartItemsContainer.appendChild(empty);
    } else {
      cart.forEach((item, index) => {
        const wrapper = document.createElement('div');
        wrapper.className = 'cart-item';

        const meta = document.createElement('div');
        meta.className = 'cart-item__meta';
        const title = document.createElement('strong');
        title.textContent = item.name;
        const qty = document.createElement('span');
        qty.textContent = `Qty: ${item.quantity}`;
        const price = document.createElement('span');
        price.textContent = formatCurrency(item.price * item.quantity);
        meta.append(title, qty, price);

        const removeBtn = document.createElement('button');
        removeBtn.className = 'cart-remove';
        removeBtn.type = 'button';
        removeBtn.setAttribute('aria-label', `Remove ${item.name} from cart`);
        removeBtn.innerHTML = '×';
        removeBtn.addEventListener('click', () => {
          cart.splice(index, 1);
          saveCart();
          renderCart();
          updateCartSummary();
        });

        wrapper.append(meta, removeBtn);
        cartItemsContainer.appendChild(wrapper);
      });
    }
  };

  const updateCartSummary = () => {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cart.reduce((sum, item) => sum + item.quantity * item.price, 0);

    if (cartCount) cartCount.textContent = totalItems;
    if (cartTotal) cartTotal.textContent = formatCurrency(totalPrice);
  };

  const addToCart = (product) => {
    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({ ...product, quantity: 1 });
    }
    saveCart();
    renderCart();
    updateCartSummary();
    openCart();
  };

  const openCart = () => {
    if (!cartPanel) return;
    setNavOpen(false);
    setCartOpen(true);
  };

  const closeCart = () => {
    setCartOpen(false);
  };

  const toggleButtonLoading = (button, isLoading) => {
    if (!button) return;
    if (isLoading) {
      if (!button.dataset.originalLabel) {
        button.dataset.originalLabel = button.textContent;
      }
      const loadingLabel = button.getAttribute('data-loading-text') || 'Sending...';
      button.textContent = loadingLabel;
      button.disabled = true;
    } else {
      const originalLabel = button.dataset.originalLabel;
      if (originalLabel) {
        button.textContent = originalLabel;
      }
      button.disabled = false;
    }
  };

  const defaultFormspreeEndpoint = 'https://formspree.io/f/xqarlbqr';

  const createThankYouModal = () => {
    const existing = qs('[data-thank-you-modal]');
    if (existing) return existing;

    const overlay = document.createElement('div');
    overlay.className = 'wen-modal-overlay';
    overlay.setAttribute('data-thank-you-modal', '');
    overlay.setAttribute('aria-hidden', 'true');

    const modal = document.createElement('div');
    modal.className = 'wen-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'wen-modal-title');
    modal.setAttribute('aria-describedby', 'wen-modal-message');

    const header = document.createElement('div');
    header.className = 'wen-modal__header';

    const title = document.createElement('h2');
    title.className = 'wen-modal__title';
    title.id = 'wen-modal-title';
    title.textContent = 'Thank you!';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'wen-modal__close';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.innerHTML = '×';

    header.append(title, closeBtn);

    const body = document.createElement('div');
    body.className = 'wen-modal__body';

    const message = document.createElement('p');
    message.className = 'wen-modal__message';
    message.id = 'wen-modal-message';
    message.textContent = 'You’re all set.';

    body.appendChild(message);

    modal.append(header, body);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    const close = () => closeThankYouModal();
    closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) close();
    });

    return overlay;
  };

  let thankYouModalLastFocus = null;

  const openThankYouModal = ({ title, message } = {}) => {
    const overlay = createThankYouModal();
    const modalTitle = qs('#wen-modal-title', overlay);
    const modalMessage = qs('#wen-modal-message', overlay);
    const closeBtn = qs('.wen-modal__close', overlay);

    if (modalTitle && title) modalTitle.textContent = title;
    if (modalMessage && message) modalMessage.textContent = message;

    thankYouModalLastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    setModalOpen(true);

    window.requestAnimationFrame(() => {
      closeBtn?.focus();
    });
  };

  const closeThankYouModal = () => {
    const overlay = qs('[data-thank-you-modal]');
    if (overlay) {
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
    }
    setModalOpen(false);

    if (thankYouModalLastFocus) {
      thankYouModalLastFocus.focus();
      thankYouModalLastFocus = null;
    }
  };

  let notifyModalLastFocus = null;

  const createNotifyModal = () => {
    const existing = qs('[data-notify-modal]');
    if (existing) return existing;

    const overlay = document.createElement('div');
    overlay.className = 'wen-modal-overlay';
    overlay.setAttribute('data-notify-modal', '');
    overlay.setAttribute('aria-hidden', 'true');

    const modal = document.createElement('div');
    modal.className = 'wen-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'wen-notify-title');

    const header = document.createElement('div');
    header.className = 'wen-modal__header';

    const title = document.createElement('h2');
    title.className = 'wen-modal__title';
    title.id = 'wen-notify-title';
    title.textContent = 'Get notified when available';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'wen-modal__close';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.innerHTML = '×';

    header.append(title, closeBtn);

    const body = document.createElement('div');
    body.className = 'wen-modal__body';

    const message = document.createElement('p');
    message.className = 'wen-modal__message';
    message.innerHTML = 'Tell us where to reach you for <strong data-notify-product-name>this product</strong>.';

    const form = document.createElement('form');
    form.className = 'wen-notify-form';
    form.setAttribute('data-notify-form', '');
    form.setAttribute('data-endpoint', defaultFormspreeEndpoint);

    const nameRow = document.createElement('div');
    nameRow.className = 'wen-notify-form__row';
    const nameLabel = document.createElement('label');
    nameLabel.setAttribute('for', 'notify-name');
    nameLabel.textContent = 'Name';
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.name = 'name';
    nameInput.id = 'notify-name';
    nameInput.required = true;
    nameInput.autocomplete = 'name';
    nameInput.placeholder = 'Your name';
    nameRow.append(nameLabel, nameInput);

    const emailRow = document.createElement('div');
    emailRow.className = 'wen-notify-form__row';
    const emailLabel = document.createElement('label');
    emailLabel.setAttribute('for', 'notify-email');
    emailLabel.textContent = 'Email address';
    const emailInput = document.createElement('input');
    emailInput.type = 'email';
    emailInput.name = 'email';
    emailInput.id = 'notify-email';
    emailInput.required = true;
    emailInput.autocomplete = 'email';
    emailInput.placeholder = 'you@example.com';
    emailRow.append(emailLabel, emailInput);

    const productInput = document.createElement('input');
    productInput.type = 'hidden';
    productInput.name = 'productName';
    productInput.setAttribute('data-notify-product-input', '');

    const status = document.createElement('p');
    status.className = 'form-status';
    status.setAttribute('data-notify-status', '');
    status.hidden = true;

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'btn btn-primary';
    submitBtn.setAttribute('data-loading-text', 'Sending...');
    submitBtn.textContent = 'Notify Me';

    form.append(nameRow, emailRow, productInput, status, submitBtn);
    body.append(message, form);
    modal.append(header, body);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    const close = () => closeNotifyModal();
    closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) close();
    });

    const setStatus = (type, text) => {
      status.classList.remove('form-status--success', 'form-status--error');
      if (!text) {
        status.hidden = true;
        status.textContent = '';
        return;
      }

      status.hidden = false;
      status.textContent = text;
      if (type === 'success') status.classList.add('form-status--success');
      if (type === 'error') status.classList.add('form-status--error');
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const endpoint = (form.getAttribute('data-endpoint') || '').trim() || defaultFormspreeEndpoint;
      if (!endpoint || endpoint.includes('YOUR_FORM_ID')) {
        setStatus('error', 'Notify submissions are not configured yet. Please email info@whiteeaglenutrition.com.');
        return;
      }

      setStatus('', '');
      toggleButtonLoading(submitBtn, true);

      const selectedProduct = productInput.value || 'a coming soon product';
      const formData = new FormData(form);
      formData.append('formName', 'notify-me');
      formData.append('_subject', `Notify me request: ${selectedProduct}`);
      formData.append('source', window.location.href);
      formData.append('submittedAt', new Date().toISOString());

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            Accept: 'application/json'
          },
          body: formData
        });

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        form.reset();
        closeNotifyModal();
        openThankYouModal({
          title: 'You’re on the list',
          message: `Thanks! We’ll email you when ${selectedProduct} is available.`
        });
      } catch (error) {
        console.error('Notify-me submission failed', error);
        setStatus('error', 'Could not submit right now. Please try again in a moment.');
      } finally {
        toggleButtonLoading(submitBtn, false);
      }
    });

    return overlay;
  };

  const openNotifyModal = (productName) => {
    const overlay = createNotifyModal();
    const productField = qs('[data-notify-product-input]', overlay);
    const productLabel = qs('[data-notify-product-name]', overlay);
    const firstInput = qs('#notify-name', overlay);
    const status = qs('[data-notify-status]', overlay);

    if (status) {
      status.hidden = true;
      status.textContent = '';
      status.classList.remove('form-status--success', 'form-status--error');
    }

    if (productField) {
      productField.value = productName || 'this product';
    }
    if (productLabel) {
      productLabel.textContent = productName || 'this product';
    }

    notifyModalLastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    setModalOpen(true);

    window.requestAnimationFrame(() => {
      firstInput?.focus();
    });
  };

  const closeNotifyModal = () => {
    const overlay = qs('[data-notify-modal]');
    if (overlay) {
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
    }
    setModalOpen(false);

    if (notifyModalLastFocus) {
      notifyModalLastFocus.focus();
      notifyModalLastFocus = null;
    }
  };

  const setupNotifyMeButtons = () => {
    const buttons = qsa('[data-notify-me="true"]');
    if (!buttons.length) return;

    buttons.forEach((button) => {
      button.addEventListener('click', () => {
        const productContainer = getProductContainerFromButton(button);
        const productName = getProductTitleFromContainer(productContainer).replace(/\s*\(coming soon\)\s*$/i, '');
        openNotifyModal(productName || 'this product');
      });
    });
  };

  const setupThankYouModalGlobalEvents = () => {
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        const thankYouOverlay = qs('[data-thank-you-modal]');
        const notifyOverlay = qs('[data-notify-modal]');
        if (thankYouOverlay?.classList.contains('is-open')) {
          closeThankYouModal();
          return;
        }
        if (notifyOverlay?.classList.contains('is-open')) {
          closeNotifyModal();
        }
      }
    });
  };

  const setupNavigation = () => {
    if (!navToggle || !nav) return;

    const isMobileNavViewport = () => window.matchMedia('(max-width: 1340px)').matches;

    setNavOpen(false);

    navToggle.addEventListener('click', () => {
      const isOpen = !uiState.navOpen;
      if (isOpen) {
        closeCart();
      }
      setNavOpen(isOpen);
    });

    qsa('.site-nav a').forEach((link) =>
      link.addEventListener('click', () => {
        setNavOpen(false);
      })
    );

    nav.addEventListener('click', (event) => {
      if (event.target === nav) {
        setNavOpen(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        setNavOpen(false);
      }
    });

    document.addEventListener('click', (event) => {
      if (!isMobileNavViewport() || !uiState.navOpen) return;
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (nav.contains(target) || navToggle.contains(target)) return;
      setNavOpen(false);
    });

    window.addEventListener('resize', () => {
      if (!isMobileNavViewport()) {
        setNavOpen(false);
      }
    });
  };

  const setupPurchaseNavCta = () => {
    const links = qsa('.site-nav a');
    if (!links.length) return;

    const normalizeHref = (href) => (href || '').trim().replace(/^\.?\//, '').replace(/\/+$/, '');

    const purchaseLink = links.find((link) => {
      const href = normalizeHref(link.getAttribute('href'));
      const label = (link.textContent || '').trim();
      return href === 'products.html' || /offer\s*board/i.test(label) || /^products$/i.test(label);
    });

    if (!purchaseLink) return;

    purchaseLink.textContent = 'Purchase';
    purchaseLink.classList.add('nav-purchase');
  };

  const syncActiveNavLink = () => {
    const links = qsa('.site-nav a');
    if (!links.length) return;

    const normalizePath = (value) => {
      const raw = (value || '').split('#')[0].split('?')[0].replace(/^\.?\//, '');
      if (!raw || raw === '/') return 'index.html';
      return raw.toLowerCase();
    };

    const currentPath = normalizePath((window.location.pathname || '').split('/').pop());
    let activeLink = null;

    links.forEach((link) => {
      const href = (link.getAttribute('href') || '').trim();
      if (!href || href.startsWith('#') || /^(https?:|mailto:|tel:)/i.test(href)) {
        link.classList.remove('is-active');
        return;
      }

      const linkPath = normalizePath(href);
      const isMatch = linkPath === currentPath;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) activeLink = link;
    });

    // Fall back to home nav item for root-style paths.
    if (!activeLink && currentPath === 'index.html') {
      const homeLink = links.find((link) => normalizePath(link.getAttribute('href') || '') === 'index.html');
      if (homeLink) homeLink.classList.add('is-active');
    }
  };

  const syncHeaderHeightVar = () => {
    const header = qs('.site-header');
    if (!header) return;

    const update = () => {
      const height = header.offsetHeight || 0;
      if (height) {
        document.documentElement.style.setProperty('--site-header-height', `${height}px`);
      }
    };

    update();
    window.addEventListener('resize', () => window.requestAnimationFrame(update));
  };

  const injectNelliesGardenNavLink = () => {
    const navList = qs('.site-nav ul');
    if (!navList) return;

    const already = qsa('a', navList).some((a) => (a.getAttribute('href') || '').includes(nelliesGardenPage.href));
    if (already) return;

    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = nelliesGardenPage.href;
    a.textContent = nelliesGardenPage.label;

    const currentPath = (window.location.pathname || '').split('/').pop() || 'index.html';
    if (currentPath === nelliesGardenPage.href) {
      a.classList.add('is-active');
    }

    li.appendChild(a);

    navList.appendChild(li);
  };

  const injectWhiteEagleBsflNavLink = () => {
    const navList = qs('.site-nav ul');
    if (!navList) return;

    const already = qsa('a', navList).some((a) => (a.getAttribute('href') || '').includes(whiteEagleBsflPage.href));
    if (already) return;

    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = whiteEagleBsflPage.href;
    a.textContent = whiteEagleBsflPage.label;

    const currentPath = (window.location.pathname || '').split('/').pop() || 'index.html';
    if (currentPath === whiteEagleBsflPage.href) {
      a.classList.add('is-active');
    }

    li.appendChild(a);
    navList.appendChild(li);
  };

  const reorderPrimaryNav = () => {
    const navList = qs('.site-nav ul');
    if (!navList) return;

    const order = [
      /(^|\/)products(\.html)?$/i,
      /(^|\/)ethics(\.html)?$/i,
      /(^|\/)white-eagle-bsfl(\.html)?$/i,
      /(^|\/)nellies-garden(\.html)?$/i,
      /(^|\/)animal-connection(\.html)?$/i,
      /(^|\/)chief-white-eagle(\.html)?$/i,
      /(^|\/)about(\.html)?$/i
    ];

    const rank = (li) => {
      const href = (qs('a', li)?.getAttribute('href') || '').split('#')[0].split('?')[0].replace(/^\.\//, '');
      const path = href.replace(/^\//, '');
      const index = order.findIndex((pattern) => pattern.test(path));
      return index === -1 ? 100 : index;
    };

    qsa('li', navList)
      .map((li, index) => ({ li, index, rank: rank(li) }))
      .sort((a, b) => a.rank - b.rank || a.index - b.index)
      .forEach(({ li }) => navList.appendChild(li));
  };

  const setupPwa = () => {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/service-worker.js').catch((error) => {
        console.warn('Service worker registration failed', error);
      });
    });
  };

  const setupInstallPrompt = () => {
    let deferredPrompt = null;
    const installButtons = qsa('[data-install-app]');
    const installHelp = qs('[data-install-help]');

    const setInstallVisible = (isVisible) => {
      installButtons.forEach((btn) => (btn.hidden = !isVisible));
      // iOS doesn't fire beforeinstallprompt; keep the help text visible there.
      if (installHelp) {
        const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
        installHelp.hidden = isVisible || !isIos ? true : false;
      }
    };

    setInstallVisible(false);

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      deferredPrompt = event;
      setInstallVisible(true);
    });

    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      setInstallVisible(false);
    });

    installButtons.forEach((button) => {
      button.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        try {
          await deferredPrompt.userChoice;
        } finally {
          deferredPrompt = null;
          setInstallVisible(false);
        }
      });
    });
  };

  const setupCart = () => {
    if (cartToggle) {
      cartToggle.addEventListener('click', openCart);
    }

    if (cartClose) {
      cartClose.addEventListener('click', closeCart);
    }

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeCart();
      }
    });

    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', () => {
        if (!cart.length) {
          openThankYouModal({
            title: 'Cart is empty',
            message: 'Add a formulation to your cart to continue to checkout.'
          });
          return;
        }
        openThankYouModal({
          title: 'Checkout',
          message: 'Thank you! Checkout flow will be connected to your e-commerce platform.'
        });
      });
    }
  };

  const disableNativeCartUi = () => {
    if (!hasShopifyBuyButton) return;

    if (cartToggle) {
      cartToggle.hidden = true;
      cartToggle.setAttribute('aria-hidden', 'true');
    }

    if (cartPanel) {
      cartPanel.remove();
      uiState.cartOpen = false;
    }
  };

  const disableComingSoonProductButtons = () => {
    qsa('[data-add-to-cart]').forEach((button) => {
      const productContainer = getProductContainerFromButton(button);
      const isComingSoon = isComingSoonProduct(productContainer);
      if (!isComingSoon) return;

      button.type = 'button';
      button.disabled = false;
      button.setAttribute('aria-disabled', 'false');
      button.dataset.notifyMe = 'true';
      button.textContent = 'Notify Me';
      button.classList.remove('btn-primary');
      button.classList.add('btn-outline');
    });
  };

  const setupProductButtons = () => {
    qsa('[data-add-to-cart]').forEach((button) => {
      if (button.dataset.notifyMe === 'true') return;
      button.addEventListener('click', () => {
        const id = button.getAttribute('data-product-id');
        const name = button.getAttribute('data-product-name');
        const price = parseFloat(button.getAttribute('data-product-price')) || 0;
        if (!id || !name) return;
        addToCart({ id, name, price });
        button.blur();
      });
    });
  };

  const setupProductFiltering = () => {
    const products = qsa('[data-product-card]');
    if (!products.length) return;

    const searchInput = qs('[data-product-search]');
    const buttons = qsa('.chip[data-filter]');

    const initialFilterButton =
      buttons.find((button) => button.classList.contains('is-active')) ||
      buttons.find((button) => button.getAttribute('aria-selected') === 'true');

    let activeFilter = initialFilterButton?.getAttribute('data-filter') || 'all';
    let searchTerm = searchInput ? searchInput.value.trim().toLowerCase() : '';

    const applyFilters = () => {
      products.forEach((product) => {
        const categoryAttr = product.getAttribute('data-category') || '';
        const categories = categoryAttr.split(' ').filter(Boolean);
        const matchesFilter = activeFilter === 'all' || categories.includes(activeFilter);
        const matchesSearch = !searchTerm || product.textContent.toLowerCase().includes(searchTerm);
        product.style.display = matchesFilter && matchesSearch ? '' : 'none';
      });
    };

    if (searchInput) {
      const handleSearch = () => {
        searchTerm = searchInput.value.trim().toLowerCase();
        applyFilters();
      };

      searchInput.addEventListener('input', handleSearch);
      searchInput.addEventListener('search', handleSearch);
    }

    if (buttons.length) {
      buttons.forEach((button) => {
        button.addEventListener('click', () => {
          const selected = button.getAttribute('data-filter') || 'all';
          if (selected === activeFilter) return;

          activeFilter = selected;

          buttons.forEach((btn) => {
            const isActive = btn === button;
            btn.classList.toggle('is-active', isActive);
            btn.setAttribute('aria-selected', String(isActive));
          });

          applyFilters();
        });
      });
    }

    applyFilters();
  };

  const setupAccordions = () => {
    qsa('.accordion').forEach((accordion) => {
      const triggers = qsa('.accordion__trigger', accordion);
      triggers.forEach((trigger) => {
        const content = trigger.nextElementSibling;
        if (!content) return;

        trigger.addEventListener('click', () => {
          const expanded = trigger.getAttribute('aria-expanded') === 'true';
          trigger.setAttribute('aria-expanded', String(!expanded));
          content.hidden = expanded;
        });

        // initialize hidden state
        const expanded = trigger.getAttribute('aria-expanded') === 'true';
        content.hidden = !expanded;
      });
    });
  };

  const setupBundleButton = () => {
    const bundleBtn = qs('[data-open-bundle]');
    if (!bundleBtn) return;
    bundleBtn.addEventListener('click', () => {
      openThankYouModal({
        title: 'Bundle builder coming soon',
        message: 'Contact us for a custom nutrition bundle today.'
      });
    });
  };

  const setupContactForm = () => {
    const form = qs('[data-contact-form]');
    if (!form) return;

    const status = qs('[data-form-status]', form);
    const submitButton = form.querySelector('button[type="submit"]');
    const honeypot = qs('[data-honeypot]', form);

    const getEndpoint = () => {
      const dataEndpoint = (form.getAttribute('data-endpoint') || '').trim();
      if (dataEndpoint) return dataEndpoint;
      const actionEndpoint = (form.getAttribute('action') || '').trim();
      if (actionEndpoint && actionEndpoint !== '#') return actionEndpoint;
      return '';
    };

    const setStatus = (type, message) => {
      if (!status) return;
      status.classList.remove('form-status--success', 'form-status--error');

      if (!message) {
        status.hidden = true;
        status.textContent = '';
        return;
      }

      if (type === 'success') {
        status.classList.add('form-status--success');
      } else if (type === 'error') {
        status.classList.add('form-status--error');
      }

      status.hidden = false;
      status.textContent = message;
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (honeypot && honeypot.value.trim()) {
        return;
      }

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const endpoint = getEndpoint();
      const isPlaceholderEndpoint = endpoint.includes('YOUR_FORM_ID');

      if (!endpoint || isPlaceholderEndpoint) {
        setStatus(
          'error',
          'Online submissions are not configured yet. Email dawn@whiteeaglenutrition.com.'
        );
        return;
      }

      setStatus('', '');
      toggleButtonLoading(submitButton, true);

      const formData = new FormData(form);
      formData.delete('company');
      formData.append('submittedAt', new Date().toISOString());

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            Accept: 'application/json'
          },
          body: formData
        });

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        openThankYouModal({
          title: 'Thank you!',
          message: 'We’ve received your message. Our nutrition team will reply within one business day.'
        });
        setStatus('success', 'Thank you! We’ve received your message.');
        form.reset();
      } catch (error) {
        console.error('Contact form submission failed', error);
        openThankYouModal({
          title: 'Could not send message',
          message: 'Please try again in a moment. If this keeps happening, email dawn@whiteeaglenutrition.com.'
        });
        setStatus('error', 'We could not send your message.');
      } finally {
        toggleButtonLoading(submitButton, false);
      }
    });
  };

  const setupNewsletterForms = () => {
    const forms = qsa('form.newsletter-form, form.subscription-form');
    if (!forms.length) return;

    const getEndpoint = (form) => {
      const dataEndpoint = (form.getAttribute('data-endpoint') || '').trim();
      if (dataEndpoint) return dataEndpoint;
      const actionEndpoint = (form.getAttribute('action') || '').trim();
      if (actionEndpoint && actionEndpoint !== '#') return actionEndpoint;
      return defaultFormspreeEndpoint;
    };

    forms.forEach((form) => {
      const submitButton = form.querySelector('button[type="submit"]');
      form.addEventListener('submit', async (event) => {
        event.preventDefault();

        if (!form.checkValidity()) {
          form.reportValidity();
          return;
        }

        const endpoint = getEndpoint(form);
        const isPlaceholderEndpoint = endpoint.includes('YOUR_FORM_ID');

        if (!endpoint || isPlaceholderEndpoint) {
          openThankYouModal({
            title: 'Unable to subscribe',
            message: 'Online signups are not configured yet. Please email info@whiteeaglenutrition.com.'
          });
          return;
        }

        toggleButtonLoading(submitButton, true);

        const formData = new FormData(form);
        formData.append('formName', form.classList.contains('subscription-form') ? 'subscription-form' : 'newsletter-form');
        formData.append('_subject', 'White Eagle Nutrition newsletter signup');
        formData.append('source', window.location.href);
        formData.append('submittedAt', new Date().toISOString());

        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
              Accept: 'application/json'
            },
            body: formData
          });

          if (!response.ok) {
            throw new Error(`Request failed with status ${response.status}`);
          }

          openThankYouModal({
            title: 'Thank you!',
            message: 'You’re subscribed. Watch your inbox for next month’s science brief.'
          });
          form.reset();
        } catch (error) {
          console.error('Newsletter form submission failed', error);
          openThankYouModal({
            title: 'Could not subscribe',
            message: 'Please try again in a moment. If this keeps happening, email info@whiteeaglenutrition.com.'
          });
        } finally {
          toggleButtonLoading(submitButton, false);
        }
      });
    });
  };

  const setupNonSubmittingSearchForms = () => {
    const forms = qsa('form[role="search"]');
    if (!forms.length) return;
    forms.forEach((form) => {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
      });
    });
  };

  const setupFrassBuyAnchorRouting = () => {
    const path = (window.location.pathname || '').toLowerCase();
    const isProductsPage =
      path.endsWith('/products') ||
      path.endsWith('/products/') ||
      path.endsWith('/products.html') ||
      path === 'products.html';

    if (!isProductsPage) return;

    const legacyHash = '#frass';
    const buyHash = '#frass-buy';

    const routeToBuyAnchor = () => {
      if ((window.location.hash || '').toLowerCase() !== legacyHash) return;

      if (window.history && typeof window.history.replaceState === 'function') {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${buyHash}`);
      } else {
        window.location.hash = buyHash;
      }

      const target = document.getElementById('frass-buy');
      if (target) {
        target.scrollIntoView({ block: 'start' });
      }
    };

    routeToBuyAnchor();
    window.addEventListener('hashchange', routeToBuyAnchor);
  };

  const setupPurchaseOptions = () => {
    const formatMoney = (amount) => `$${Number(amount).toFixed(2)}`;
    const roots = qsa('[data-purchase-panel], [data-purchase-card]');
    if (!roots.length) return;

    const variantKey = (root) => {
      const match = String(root.getAttribute('data-one-time-url') || '').match(/\/cart\/(\d+):1/);
      return match ? match[1] : '';
    };

    const syncStickyCta = (root, subscribe, url, price) => {
      const sticky = qs('.mobile-shop-cta');
      const button = qs('.buy-card__button', root);
      if (!sticky || !sticky.hasAttribute('data-wen-product') || !button || !url || !price) return;
      const label = button.textContent.trim() || sticky.getAttribute('aria-label') || 'Buy';
      sticky.setAttribute('href', url);
      sticky.setAttribute('data-wen-price', Number(price).toFixed(2));
      sticky.setAttribute('data-wen-purchase-type', subscribe ? 'subscribe' : 'one_time');
      if (button && button.getAttribute('data-wen-variant')) {
        sticky.setAttribute('data-wen-variant', button.getAttribute('data-wen-variant'));
      }
      sticky.setAttribute('aria-label', label);
      sticky.innerHTML = `<span data-sticky-price>${formatMoney(price)}${subscribe ? '/mo' : ''}</span> · ${label}`;
    };

    const applyChoice = (root, subscribe, { syncMatches = true } = {}) => {
      const url = subscribe ? root.getAttribute('data-subscribe-url') : root.getAttribute('data-one-time-url');
      const price = subscribe ? root.getAttribute('data-subscribe-price') : root.getAttribute('data-one-time-price');
      const button = qs('.buy-card__button', root);
      const priceNode = qs('[data-purchase-price]', root);
      const unitNode = qs('[data-purchase-unit]', root);
      const cadence = qs('.buy-card__cadence', root);
      qsa('.purchase-type__option', root).forEach((option) => {
        const input = qs('input', option);
        if (input) input.checked = input.value === (subscribe ? 'subscribe' : 'one_time');
        option.classList.toggle('is-selected', Boolean(input && input.checked));
      });
      if (priceNode && price) priceNode.textContent = formatMoney(price);
      if (unitNode && price) {
        const poundsMatch = (qs('h3', root)?.textContent || '').match(/(\d+(?:\.\d+)?)\s*LB/i);
        if (poundsMatch) unitNode.textContent = formatMoney(Number(price) / Number(poundsMatch[1]));
      }
      if (cadence) cadence.hidden = !subscribe;
      else if (subscribe && priceNode && priceNode.parentElement && !qs('.buy-card__cadence', priceNode.parentElement)) {
        const span = document.createElement('span');
        span.className = 'buy-card__cadence';
        span.textContent = '/month';
        priceNode.parentElement.appendChild(span);
      }
      if (button && url) {
        button.setAttribute('href', url);
        button.setAttribute('data-wen-price', Number(price).toFixed(2));
        button.setAttribute('data-wen-purchase-type', subscribe ? 'subscribe' : 'one_time');
      }
      if (syncMatches) {
        const key = variantKey(root);
        roots.forEach((other) => {
          if (other !== root && key && variantKey(other) === key) applyChoice(other, subscribe, { syncMatches: false });
        });
        if (button) syncStickyCta(root, subscribe, url, price);
      }
    };

    roots.forEach((root) => {
      const fieldset = qs('[data-purchase-type]', root);
      if (!fieldset || !qs('.buy-card__button', root)) return;
      fieldset.addEventListener('change', (event) => {
        const input = event.target;
        if (!input || input.name == null) return;
        applyChoice(root, input.value === 'subscribe');
      });
    });
  };

  const setupMobileShopCta = () => {
    const cta = qs('.mobile-shop-cta');
    if (!cta) return;

    let ticking = false;
    let lastY = window.scrollY;
    let hideTimer;

    const heroBuy = qs('.purchase-panel .buy-card__button');
    const syncHeroVisibility = () => {
      if (!heroBuy || typeof heroBuy.getBoundingClientRect !== 'function') return;
      const rect = heroBuy.getBoundingClientRect();
      const heroBuyVisible = rect.bottom > 72 && rect.top < window.innerHeight - 12;
      cta.classList.toggle('is-hero-visible', heroBuyVisible);
    };

    const onScroll = () => {
      const y = window.scrollY;
      const scrollingDown = y > lastY + 4;
      const scrollingUp = y < lastY - 4;

      if (scrollingDown && y > 140) {
        cta.classList.add('is-scrolling');
      } else if (scrollingUp) {
        cta.classList.remove('is-scrolling');
      }
      syncHeroVisibility();

      lastY = y;
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => cta.classList.remove('is-scrolling'), 220);
      ticking = false;
    };

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(onScroll);
        }
      },
      { passive: true }
    );
    syncHeroVisibility();
    window.addEventListener('resize', syncHeroVisibility);

    const scrollTop = qs('.scroll-top');
    if (scrollTop && document.body.classList.contains('page-product-detail')) {
      const syncScrollTop = () => scrollTop.classList.toggle('is-visible', window.scrollY > 240);
      syncScrollTop();
      window.addEventListener('scroll', syncScrollTop, { passive: true });
    }
  };

  const updateYear = () => {
    const yearSpan = qs('[data-current-year]');
    if (yearSpan) yearSpan.textContent = new Date().getFullYear();
  };

  const init = () => {
    if (hasShopifyBuyButton) {
      disableNativeCartUi();
    } else {
      loadCart();
      renderCart();
      updateCartSummary();
    }
    disableComingSoonProductButtons();
    setupNotifyMeButtons();
    syncHeaderHeightVar();
    injectNelliesGardenNavLink();
    injectWhiteEagleBsflNavLink();
    setupPurchaseNavCta();
    reorderPrimaryNav();
    syncActiveNavLink();
    setupNavigation();
    if (!hasShopifyBuyButton) {
      setupCart();
      setupProductButtons();
    }
    setupProductFiltering();
    setupAccordions();
    setupBundleButton();
    setupContactForm();
    setupNewsletterForms();
    setupNonSubmittingSearchForms();
    setupFrassBuyAnchorRouting();
    setupMobileShopCta();
    setupPurchaseOptions();
    setupPwa();
    setupInstallPrompt();
    updateYear();
    setupThankYouModalGlobalEvents();
    sendPageViewToMetaCapi();
  };

  document.addEventListener('DOMContentLoaded', init);
})();

/* Shopify referral attribution: an outbound click is NOT a purchase. */
(function () {
  'use strict';
  var site = 'whiteeaglenutrition.com';
  if (window.__shopifyReferralReady || ![site, 'www.' + site].includes(location.hostname)) return;
  window.__shopifyReferralReady = true;
  var clickIdKeys = ['gclid', 'gbraid', 'wbraid'];
  var campaignKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var clickIdStoreKey = 'wen_google_ads_click_ids';
  var campaignStoreKey = 'wen_campaign_params';
  function denied() {
    return navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' ||
      (window.posthog && typeof window.posthog.has_opted_out_capturing === 'function' && window.posthog.has_opted_out_capturing() === true);
  }
  function readStored(key) {
    try {
      var raw = window.sessionStorage && sessionStorage.getItem(key);
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }
  function writeStored(key, value) {
    try { sessionStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
  }
  function rememberParams(keys, storeKey) {
    if (denied()) return;
    var current;
    try { current = new URL(location.href); } catch (_) { return; }
    var incoming = {};
    var hasIncoming = false;
    keys.forEach(function (name) {
      var value = current.searchParams.get(name);
      if (value) {
        incoming[name] = value;
        hasIncoming = true;
      }
    });
    // A new campaign or click replaces the previous set so missing fields
    // from an earlier visit are not mixed into the later attribution.
    if (hasIncoming) writeStored(storeKey, incoming);
  }
  function posthogId(method) {
    var client = window.posthog;
    if (!client || typeof client[method] !== 'function') return '';
    try { return String(client[method]() || ''); } catch (_) { return ''; }
  }
  function captureProductView() {
    if (denied() || window.__wenProductViewed) return;
    if (!/^\/products\/[^/]+/.test(location.pathname)) return;
    var client = window.posthog;
    if (!client || typeof client.capture !== 'function') return;
    window.__wenProductViewed = true;
    var heading = document.querySelector('h1');
    var firstBuy = document.querySelector('a[data-wen-product]');
    client.capture('product_viewed', {
      site: site,
      page: location.pathname,
      product_name: (firstBuy && firstBuy.getAttribute('data-wen-product')) || (heading && heading.textContent) || '',
      conversion_stage: 'product_view'
    });
  }
  rememberParams(clickIdKeys, clickIdStoreKey);
  rememberParams(campaignKeys, campaignStoreKey);
  captureProductView();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', captureProductView);
  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest && event.target.closest('a[href]');
    if (!link || event.defaultPrevented || denied()) return;
    var target;
    try { target = new URL(link.href, location.href); } catch (_) { return; }
    if (target.protocol !== 'https:' || target.hostname !== 'whiteeaglenutrition.myshopify.com' || target.username || target.password) return;
    // Preserve the product, variant, quantity and existing campaign values.
    // Copy Google Ads click IDs and inbound UTMs from the current URL or this tab's session.
    // Other inbound query values, cookies and customer identifiers stay behind.
    var incoming;
    try { incoming = new URL(location.href); } catch (_) { incoming = null; }
    var storedCampaign = readStored(campaignStoreKey);
    campaignKeys.forEach(function (key) {
      if (target.searchParams.has(key)) return;
      var value = (incoming && incoming.searchParams.get(key)) || storedCampaign[key];
      if (value) target.searchParams.set(key, value);
    });
    if (!target.searchParams.has('utm_source')) target.searchParams.set('utm_source', site);
    if (!target.searchParams.has('utm_medium')) target.searchParams.set('utm_medium', 'referral');
    var stored = readStored(clickIdStoreKey);
    clickIdKeys.forEach(function (key) {
      if (target.searchParams.has(key)) return;
      var value = (incoming && incoming.searchParams.get(key)) || stored[key];
      if (value) target.searchParams.set(key, value);
    });
    var distinctId = posthogId('get_distinct_id');
    var sessionId = posthogId('get_session_id');
    if (distinctId && !target.searchParams.has('attributes[ph_distinct_id]')) {
      target.searchParams.set('attributes[ph_distinct_id]', distinctId);
    }
    if (sessionId && !target.searchParams.has('attributes[ph_session_id]')) {
      target.searchParams.set('attributes[ph_session_id]', sessionId);
    }
    campaignKeys.concat(clickIdKeys).forEach(function (key) {
      var value = target.searchParams.get(key);
      if (value && !target.searchParams.has('attributes[' + key + ']')) {
        target.searchParams.set('attributes[' + key + ']', value);
      }
    });
    link.href = target.href;
    var client = window.posthog;
    if (client && typeof client.capture === 'function') {
      var attr = function (name) {
        return typeof link.getAttribute === 'function' ? link.getAttribute(name) : null;
      };
      var price = attr('data-wen-price');
      client.capture('shopify_click', {
        site: site,
        page: location.pathname,
        destination_host: target.hostname,
        conversion_stage: 'outbound_click',
        product_name: attr('data-wen-product') || undefined,
        variant_name: attr('data-wen-variant') || undefined,
        price: price ? Number(price) : undefined,
        currency: attr('data-wen-currency') || undefined,
        purchase_type: attr('data-wen-purchase-type') || (target.searchParams.get('selling_plan') ? 'subscribe' : 'one_time')
      });
    }
  }, true);
})();
