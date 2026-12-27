import { GarmentSvgRenderer } from './GarmentSvgRenderer.js';

export class CatalogDomController {
  constructor({ productRepo, filterCatalogUseCase, manageQuoteUseCase }) {
    this.productRepo = productRepo;
    this.filterCatalogUseCase = filterCatalogUseCase;
    this.manageQuoteUseCase = manageQuoteUseCase;
    this.zoomTrigger = null;

    this.uiState = {
      category: 'Todos',
      fabric: 'Todos',
      search: '',
      selectedColors: {},
      modalProduct: null,
      modalPreview: 'illustration',
      zoomedCatalogImage: false,
      modalColorIdx: 0,
      modalSize: '',
      modalCustomType: 'Bordado Computarizado',
      modalPlacement: 'Pecho Izquierdo',
      modalQty: 12
    };

    this.productRepo.getAll().forEach(p => {
      this.uiState.selectedColors[p.id] = 0;
    });
  }

  init() {
    this.bindGlobalEvents();
    this.renderCatalog();
    this.updateDynamicCounts();
    this.updateCartUI(this.manageQuoteUseCase.getSummary());
  }

  bindGlobalEvents() {
    // Búsqueda
    ['searchInputDesktop', 'searchInputMobile'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', (e) => {
        this.uiState.search = e.target.value;
        const desktop = document.getElementById('searchInputDesktop');
        const mobile = document.getElementById('searchInputMobile');
        const clear = document.getElementById('clearSearchDesktop');
        if (desktop) desktop.value = this.uiState.search;
        if (mobile) mobile.value = this.uiState.search;
        if (clear) clear.classList.toggle('hidden', this.uiState.search.length === 0);
        this.renderCatalog();
      });
    });

    const qtyInput = document.getElementById('modalQtyInput');
    if (qtyInput) {
      qtyInput.addEventListener('change', (e) => this.setModalQty(e.target.value));
      qtyInput.addEventListener('input', (e) => {
        const quantity = this.normalizeQuantity(e.target.value);
        this.uiState.modalQty = quantity;
      });
    }

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (this.uiState.zoomedCatalogImage) {
        this.closeCatalogImage();
        return;
      }
      if (this.uiState.modalProduct) this.closeProductModal();
      this.toggleCartDrawer(false);
    });

    // Delegación para botones con atributos data-* o llamadas expuestas
    window.app = this;
    window.selectCategory = category => this.selectCategory(category);
    window.selectFabric = fabric => this.selectFabric(fabric);
    window.resetFilters = () => this.resetFilters();
    window.clearSearch = () => this.clearSearch();
    window.jumpToCategory = category => this.jumpToCategory(category);
    window.openProductModal = productId => this.openProductModal(productId);
    window.changeCardColor = (productId, colorIdx) => this.changeCardColor(productId, colorIdx);
    window.closeProductModal = () => this.closeProductModal();
    window.openCatalogImage = (src, alt) => this.openCatalogImage(src, alt);
    window.closeCatalogImage = () => this.closeCatalogImage();
    window.selectModalColor = index => this.selectModalColor(index);
    window.selectModalSize = size => this.selectModalSize(size);
    window.selectModalPlacement = place => this.selectModalPlacement(place);
    window.selectCustomType = customType => this.selectCustomType(customType);
    window.changeModalQty = delta => this.changeModalQty(delta);
    window.addCurrentModalToCart = () => this.addCurrentModalToCart();
    window.toggleCartDrawer = open => this.toggleCartDrawer(open);
    window.sendWhatsAppQuote = phone => this.sendWhatsAppQuote(phone);
    window.removeCartItem = itemId => this.removeCartItem(itemId);
    window.updateCartItemQty = (itemId, delta) => this.updateCartItemQty(itemId, delta);
  }

  updateDynamicCounts() {
    const products = this.productRepo.getAll();
    const count = document.getElementById('productCount');
    if (count) count.textContent = products.length;

    document.querySelectorAll('.nav-cat-btn[data-cat="Todos"], .tab-cat-btn[data-tab="Todos"]').forEach(element => {
      if (element.classList.contains('nav-cat-btn')) element.textContent = `Todos (${products.length})`;
    });

    document.querySelectorAll('[data-cat-count]').forEach(element => {
      const category = element.dataset.catCount;
      element.textContent = products.filter(product => product.category === category).length;
    });
  }

  renderCatalog() {
    const grid = document.getElementById('productsGrid');
    const emptyState = document.getElementById('emptyState');
    const countEl = document.getElementById('productCount');

    const filtered = this.filterCatalogUseCase.execute({
      category: this.uiState.category,
      fabric: this.uiState.fabric,
      searchTerm: this.uiState.search
    });

    countEl.textContent = filtered.length;

    if (filtered.length === 0) {
      grid.innerHTML = '';
      emptyState.classList.remove('hidden');
      return;
    }

    emptyState.classList.add('hidden');
    grid.innerHTML = filtered.map(product => this.createProductCardHtml(product)).join('');
  }

  createProductCardHtml(product) {
    const activeColorIdx = this.uiState.selectedColors[product.id] || 0;
    const activeColor = product.colors[activeColorIdx];
    const visibleColors = product.colors.slice(0, 10);
    const extraColorsCount = product.colors.length - 10;

    const swatchesHtml = visibleColors.map((col, idx) => {
      const isActive = idx === activeColorIdx;
      const isWhite = ['#FFFFFF', '#F3EAC2'].includes(col.primary.toUpperCase());
      const bg = col.visor
        ? `linear-gradient(135deg, ${col.primary} 55%, ${col.visor} 55%)`
        : col.front
        ? `linear-gradient(135deg, ${col.front} 55%, ${col.primary} 55%)`
        : col.primary;

      return `
        <button type="button" title="${this.escapeHtml(col.name)}" aria-label="Seleccionar color ${this.escapeHtml(col.name)}"
          onclick="event.stopPropagation(); window.app.changeCardColor('${product.id}', ${idx})"
          class="w-5 h-5 rounded-full swatch-ring ${isActive ? 'swatch-active' : ''} ${isWhite ? 'border border-gray-300' : ''}"
          style="background: ${bg};"></button>
      `;
    }).join('');

    return `
      <article onclick="window.app.openProductModal('${product.id}')" class="group bg-white rounded-2xl border border-gray-200 hover:border-brand-gold shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden cursor-pointer">
        <div>
          <div class="relative bg-brand-gray p-5 flex items-center justify-center h-56 border-b border-gray-100 overflow-hidden">
            <span class="absolute top-3 left-3 bg-brand-black text-brand-gold font-display font-extrabold text-[10px] uppercase px-2.5 py-1 rounded-lg tracking-wider">${this.escapeHtml(product.code)}</span>
            <span class="absolute top-3 right-3 bg-white/90 text-gray-700 font-semibold text-[11px] px-2.5 py-1 rounded-lg border border-gray-200">${this.escapeHtml(product.category)}</span>
            <div class="transform group-hover:scale-105 transition-transform duration-300">
              ${GarmentSvgRenderer.render(product, activeColor, null, false)}
            </div>
            <span class="absolute bottom-2.5 left-3 text-[11px] font-semibold text-gray-700 bg-white/90 px-2.5 py-0.5 rounded-md border border-gray-200">
              Color: <strong>${this.escapeHtml(activeColor.name)}</strong>
            </span>
          </div>
          <div class="p-4 space-y-2.5">
            <div class="text-[11px] font-bold uppercase tracking-wider text-amber-600">${this.escapeHtml(product.fabric)}</div>
            <h3 class="font-display font-extrabold text-sm sm:text-base text-brand-black leading-snug group-hover:text-amber-600 transition">${this.escapeHtml(product.name)}</h3>
            <p class="text-xs text-gray-500 line-clamp-2">Tallas: <span class="text-gray-700 font-medium">${product.sizes.slice(0, 5).join(', ')}${product.sizes.length > 5 ? '...' : ''}</span></p>
            ${product.price > 0 ? `<div class="font-display font-black text-lg text-brand-black">RD$ ${this.formatPrice(product.price)}</div>` : ''}
            <div class="pt-1 flex flex-wrap items-center gap-1.5">
              ${swatchesHtml}
              ${extraColorsCount > 0 ? `<span class="text-[11px] font-bold text-gray-500 ml-1">+${extraColorsCount} más</span>` : ''}
            </div>
          </div>
        </div>
        <div class="p-4 pt-0">
          <button type="button" class="w-full py-2.5 px-4 bg-brand-black group-hover:bg-brand-gold text-white group-hover:text-brand-black font-display font-extrabold text-xs uppercase rounded-xl transition flex items-center justify-center gap-2">
            <i class="fa-solid fa-sliders"></i><span>Personalizar y Cotizar</span>
          </button>
        </div>
      </article>
    `;
  }

  escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    })[character]);
  }

  formatPrice(amount) {
    return new Intl.NumberFormat('es-DO', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  }

  normalizeQuantity(value) {
    const parsed = Number.parseInt(value, 10);
    return Math.max(1, Math.min(5000, Number.isFinite(parsed) ? parsed : 1));
  }

  changeCardColor(productId, colorIdx) {
    this.uiState.selectedColors[productId] = colorIdx;
    this.renderCatalog();
  }

  selectCategory(category) {
    this.uiState.category = category;
    document.querySelectorAll('.nav-cat-btn').forEach(button => {
      const active = button.dataset.cat === category;
      button.className = active
        ? 'nav-cat-btn px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition bg-brand-gold text-brand-black shadow-sm'
        : 'nav-cat-btn px-4 py-1.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition text-gray-600 hover:bg-brand-gray hover:text-brand-black';
    });
    document.querySelectorAll('.tab-cat-btn').forEach(button => {
      const active = button.dataset.tab === category;
      button.className = active
        ? 'tab-cat-btn px-3.5 py-1.5 rounded-xl text-xs font-bold bg-brand-black text-brand-gold transition'
        : 'tab-cat-btn px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-white text-gray-700 hover:bg-gray-100 border border-gray-200 transition';
    });
    this.renderCatalog();
  }

  selectFabric(fabric) {
    this.uiState.fabric = fabric;
    document.querySelectorAll('.fab-btn').forEach(button => {
      const active = button.dataset.fab === fabric;
      button.className = active
        ? 'fab-btn px-3 py-1 rounded-lg text-xs font-bold bg-brand-gold text-brand-black transition'
        : 'fab-btn px-3 py-1 rounded-lg text-xs font-medium bg-white text-gray-700 hover:bg-gray-100 border border-gray-200 transition';
    });
    this.renderCatalog();
  }

  jumpToCategory(category) {
    this.selectCategory(category);
    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
  }

  resetFilters() {
    this.uiState.search = '';
    ['searchInputDesktop', 'searchInputMobile'].forEach(id => {
      const input = document.getElementById(id);
      if (input) input.value = '';
    });
    document.getElementById('clearSearchDesktop')?.classList.add('hidden');
    this.selectFabric('Todos');
    this.selectCategory('Todos');
  }

  clearSearch() {
    this.resetFilters();
  }

  openProductModal(productId) {
    const product = this.productRepo.getById(productId);
    if (!product) return;

    this.uiState.modalProduct = product;
    this.uiState.modalPreview = 'illustration';
    this.uiState.modalColorIdx = this.uiState.selectedColors[product.id] || 0;
    this.uiState.modalSize = product.sizes[0];
    this.uiState.modalCustomType = 'Bordado Computarizado';
    this.uiState.modalQty = 12;

    const placements = product.category === 'Gorras'
      ? ['Frente Gorra', 'Lateral Gorra']
      : ['Pecho Izquierdo', 'Pecho Centro', 'Espalda Completa', 'Manga'];
    this.uiState.modalPlacement = placements[0];

    document.getElementById('modalCategoryBadge').textContent = product.category;
    document.getElementById('modalCodeBadge').textContent = `CÓDIGO: ${product.code}`;
    document.getElementById('modalTitle').textContent = product.name;
    document.getElementById('modalDesc').textContent = product.description;
    document.getElementById('modalPrice').textContent =
      product.price > 0 ? `Precio del combo: RD$ ${this.formatPrice(product.price)}` : '';
    document.getElementById('modalPrice').classList.toggle('hidden', product.price <= 0);
    document.getElementById('modalColorCount').textContent = `${product.colors.length} tonos disponibles`;
    document.getElementById('modalQtyInput').value = 12;

    document.getElementById('placementButtons').innerHTML = placements.map(place => `
      <button type="button" onclick="window.app.selectModalPlacement(this.dataset.place)" data-place="${this.escapeHtml(place)}"
        class="place-btn px-2 py-1.5 rounded-lg text-[11px] font-bold transition ${place === this.uiState.modalPlacement ? 'bg-brand-black text-brand-gold' : 'bg-brand-gray text-gray-700 hover:bg-gray-200'}">
        ${this.escapeHtml(place)}
      </button>
    `).join('');

    this.selectCustomType('Bordado Computarizado');
    this.updateModalUI();

    const modal = document.getElementById('productModal');
    modal.classList.remove('hidden');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  closeProductModal() {
    this.closeCatalogImage(false);
    const modal = document.getElementById('productModal');
    modal.classList.add('hidden');
    modal.setAttribute('aria-hidden', 'true');
    this.uiState.modalProduct = null;
    document.body.style.overflow = '';
  }

  selectModalPreview(view) {
    const product = this.uiState.modalProduct;
    if (!product || !['illustration', 'catalog'].includes(view) || (view === 'catalog' && !product.catalogImages.length)) return;
    this.uiState.modalPreview = view;
    this.updateModalUI();
  }

  openCatalogImage(src, alt) {
    const product = this.uiState.modalProduct;
    if (!product?.catalogImages.some(image => image.src === src)) return;

    const image = document.getElementById('catalogImageZoomImage');
    image.src = src;
    image.alt = alt;

    this.zoomTrigger = document.activeElement;
    const zoom = document.getElementById('catalogImageZoom');
    zoom.classList.remove('hidden');
    zoom.classList.add('flex');
    zoom.setAttribute('aria-hidden', 'false');
    this.uiState.zoomedCatalogImage = true;
    document.getElementById('catalogImageZoomClose').focus();
  }

  closeCatalogImage(restoreFocus = true) {
    const zoom = document.getElementById('catalogImageZoom');
    if (!zoom || !this.uiState.zoomedCatalogImage) return;

    zoom.classList.add('hidden');
    zoom.classList.remove('flex');
    zoom.setAttribute('aria-hidden', 'true');
    const image = document.getElementById('catalogImageZoomImage');
    image.removeAttribute('src');
    image.alt = '';
    this.uiState.zoomedCatalogImage = false;
    const trigger = this.zoomTrigger;
    this.zoomTrigger = null;
    if (restoreFocus) trigger?.focus();
  }

  selectModalColor(index) {
    this.uiState.modalColorIdx = index;
    this.uiState.selectedColors[this.uiState.modalProduct.id] = index;
    this.updateModalUI();
    this.renderCatalog();
  }

  selectModalSize(size) {
    this.uiState.modalSize = size;
    this.updateModalUI();
  }

  selectModalPlacement(place) {
    this.uiState.modalPlacement = place;
    document.querySelectorAll('.place-btn').forEach(button => {
      const active = button.dataset.place === place;
      button.className = active
        ? 'place-btn px-2 py-1.5 rounded-lg text-[11px] font-bold transition bg-brand-black text-brand-gold'
        : 'place-btn px-2 py-1.5 rounded-lg text-[11px] font-bold transition bg-brand-gray text-gray-700 hover:bg-gray-200';
    });
    this.updateModalUI();
  }

  selectCustomType(customType) {
    this.uiState.modalCustomType = customType;
    document.querySelectorAll('.ctype-btn').forEach(button => {
      const active = button.dataset.ctype === customType;
      button.className = active
        ? 'ctype-btn text-left p-2.5 rounded-xl border-2 border-brand-black bg-brand-gold/20 text-xs font-bold text-brand-black transition'
        : 'ctype-btn text-left p-2.5 rounded-xl border border-gray-200 hover:border-gray-400 text-xs font-semibold text-gray-700 transition';
    });
  }

  changeModalQty(delta) {
    const input = document.getElementById('modalQtyInput');
    this.setModalQty(this.normalizeQuantity((Number.parseInt(input.value, 10) || 1) + delta));
  }

  setModalQty(value) {
    this.uiState.modalQty = this.normalizeQuantity(value);
    const input = document.getElementById('modalQtyInput');
    if (input) input.value = this.uiState.modalQty;
  }

  updateModalUI() {
    const product = this.uiState.modalProduct;
    if (!product) return;
    const activeColor = product.colors[this.uiState.modalColorIdx];
    const catalogImageButton = document.getElementById('modalCatalogButton');
    const illustrationButton = document.getElementById('modalIllustrationButton');
    const catalogContainer = document.getElementById('modalCatalogContainer');
    const placementControls = document.getElementById('modalPlacementControls');
    const showCatalogImage = this.uiState.modalPreview === 'catalog' && product.catalogImages.length > 0;

    document.getElementById('modalSelectedColorLabel').textContent = activeColor.name;
    document.getElementById('modalSvgContainer').innerHTML =
      GarmentSvgRenderer.render(product, activeColor, this.uiState.modalPlacement, true);
    document.getElementById('modalSvgContainer').classList.toggle('hidden', showCatalogImage);
    catalogContainer.classList.toggle('hidden', !showCatalogImage);
    document.getElementById('modalCatalogNote').classList.toggle('hidden', !showCatalogImage);
    placementControls.classList.toggle('hidden', showCatalogImage);

    illustrationButton.setAttribute('aria-pressed', String(!showCatalogImage));
    catalogImageButton.setAttribute('aria-pressed', String(showCatalogImage));
    illustrationButton.className = `px-3 py-2 rounded-lg text-xs font-semibold transition ${showCatalogImage ? 'text-gray-600 hover:bg-gray-100' : 'bg-brand-black text-white'}`;
    catalogImageButton.className = `px-3 py-2 rounded-lg text-xs font-semibold transition ${showCatalogImage ? 'bg-brand-black text-white' : 'text-gray-600 hover:bg-gray-100'}`;
    catalogImageButton.classList.toggle('hidden', product.catalogImages.length === 0);

    if (showCatalogImage) {
      const columns = product.catalogImages.length === 1 ? 'grid-cols-1' : product.catalogImages.length === 2 ? 'grid-cols-2' : 'grid-cols-3';
      catalogContainer.className = `grid w-full h-[270px] gap-2 my-2 ${columns}`;
      catalogContainer.innerHTML = product.catalogImages.map(image => `
        <figure class="min-w-0 h-full flex flex-col items-center justify-center rounded-xl bg-white border border-gray-200 p-1.5">
          <button type="button" onclick="window.app.openCatalogImage(this.dataset.src, this.dataset.alt)"
            data-src="${this.escapeHtml(image.src)}" data-alt="${this.escapeHtml(`${product.name}${image.label ? ` - ${image.label}` : ''}`)}"
            aria-label="Ampliar foto de ${this.escapeHtml(product.name)}${image.label ? ` - ${this.escapeHtml(image.label)}` : ''}"
            class="group min-h-0 w-full flex-1 cursor-zoom-in overflow-hidden rounded-lg border-0 bg-transparent p-0 focus:outline-none focus:ring-2 focus:ring-brand-gold">
            <img src="${this.escapeHtml(image.src)}" alt="${this.escapeHtml(`${product.name}${image.label ? ` - ${image.label}` : ''}`)}"
              class="h-full w-full object-contain transition-transform duration-200 group-hover:scale-105" loading="lazy" decoding="async">
            <span class="sr-only">Toca para ampliar</span>
          </button>
          ${image.label ? `<figcaption class="text-[10px] font-semibold text-gray-600 text-center mt-1">${this.escapeHtml(image.label)}</figcaption>` : ''}
        </figure>
      `).join('');
    } else {
      catalogContainer.innerHTML = '';
    }

    document.getElementById('modalSwatches').innerHTML = product.colors.map((color, index) => {
      const active = index === this.uiState.modalColorIdx;
      const isWhite = ['#FFFFFF', '#F3EAC2'].includes(color.primary.toUpperCase());
      const background = color.visor
        ? `linear-gradient(135deg, ${color.primary} 55%, ${color.visor} 55%)`
        : color.front
          ? `linear-gradient(135deg, ${color.front} 55%, ${color.primary} 55%)`
          : color.primary;
      return `
        <button type="button" title="${this.escapeHtml(color.name)}" aria-label="Seleccionar color ${this.escapeHtml(color.name)}"
          onclick="window.app.selectModalColor(${index})"
          class="w-7 h-7 rounded-full swatch-ring ${active ? 'swatch-active' : ''} ${isWhite ? 'border border-gray-300' : ''}"
          style="background: ${background};"></button>
      `;
    }).join('');

    document.getElementById('modalSizes').innerHTML = product.sizes.map(size => {
      const active = size === this.uiState.modalSize;
      return `
        <button type="button" onclick="window.app.selectModalSize(this.dataset.size)" data-size="${this.escapeHtml(size)}"
          class="px-3 py-1.5 rounded-xl text-xs font-bold border transition ${active ? 'bg-brand-black text-brand-gold border-brand-black' : 'bg-white text-gray-700 border-gray-300 hover:border-brand-black'}">
          ${this.escapeHtml(size)}
        </button>
      `;
    }).join('');
  }

  addCurrentModalToCart() {
    const product = this.uiState.modalProduct;
    if (!product) return;
    const activeColor = product.colors[this.uiState.modalColorIdx];
    const quantity = this.normalizeQuantity(document.getElementById('modalQtyInput').value);

    const summary = this.manageQuoteUseCase.addItem({
      productId: product.id,
      code: product.code,
      name: product.name,
      colorName: activeColor.name,
      colorHex: activeColor.primary,
      size: this.uiState.modalSize,
      customType: this.uiState.modalCustomType,
      placement: this.uiState.modalPlacement,
      qty: quantity,
      price: product.price
    });

    this.updateCartUI(summary);
    this.closeProductModal();
    this.showToast(`Agregado: ${quantity}x ${product.name} (${activeColor.name})`);
  }

  removeCartItem(itemId) {
    this.updateCartUI(this.manageQuoteUseCase.removeItem(itemId));
  }

  updateCartItemQty(itemId, delta) {
    this.updateCartUI(this.manageQuoteUseCase.updateQuantity(itemId, delta));
  }

  updateCartUI(summary = this.manageQuoteUseCase.getSummary()) {
    document.getElementById('cartBadge').textContent = summary.totalUniqueItems;
    document.getElementById('cartTotalUnits').textContent =
      `${summary.totalUnits} ${summary.totalUnits === 1 ? 'unidad' : 'unidades'}`;
    const cartTotalPrice = document.getElementById('cartTotalPrice');
    if (cartTotalPrice) {
      cartTotalPrice.textContent = summary.totalPrice > 0
        ? `Total estimado: RD$ ${this.formatPrice(summary.totalPrice)}`
        : '';
      cartTotalPrice.classList.toggle('hidden', summary.totalPrice <= 0);
    }

    const container = document.getElementById('cartItemsContainer');
    if (summary.items.length === 0) {
      container.innerHTML = `
        <div class="text-center py-14 px-4">
          <div class="w-14 h-14 bg-white rounded-full flex items-center justify-center mx-auto mb-3 text-gray-400 text-xl border border-gray-200">
            <i class="fa-solid fa-bag-shopping"></i>
          </div>
          <p class="font-display font-bold text-sm text-brand-black">Tu lista de cotización está vacía</p>
          <p class="text-xs text-gray-500 mt-1">Selecciona una prenda y configura su personalización.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = summary.items.map(item => `
      <div class="bg-white p-3.5 rounded-xl border border-gray-200 shadow-sm space-y-2">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="text-[10px] font-mono font-bold bg-brand-black text-brand-gold px-1.5 py-0.5 rounded">${this.escapeHtml(item.code)}</span>
            <h4 class="font-display font-extrabold text-xs text-brand-black mt-1">${this.escapeHtml(item.name)}</h4>
          </div>
          <button onclick="window.app.removeCartItem('${item.id}')" class="text-gray-400 hover:text-red-600 text-xs p-1" title="Eliminar" aria-label="Eliminar ${this.escapeHtml(item.name)}">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-[11px] text-gray-600">
          <span class="inline-flex items-center gap-1 bg-brand-gray px-2 py-0.5 rounded-md font-medium">
            <span class="w-2.5 h-2.5 rounded-full border border-gray-300" style="background:${this.escapeHtml(item.colorHex)}"></span>
            ${this.escapeHtml(item.colorName)}
          </span>
          <span class="bg-brand-gray px-2 py-0.5 rounded-md font-medium">Talla: ${this.escapeHtml(item.size)}</span>
        </div>
        <div class="text-[11px] text-amber-700 font-semibold">
          <i class="fa-solid fa-wand-magic-sparkles mr-1"></i>${this.escapeHtml(item.customType)}
          ${item.placement && item.placement !== 'Sin Logo' ? `(${this.escapeHtml(item.placement)})` : ''}
        </div>
        ${item.price > 0 ? `
          <div class="flex items-center justify-between text-xs">
            <span class="font-bold text-gray-500">Precio:</span>
            <span class="font-display font-black text-brand-black">RD$ ${this.formatPrice(item.price * item.qty)}</span>
          </div>
        ` : ''}
        <div class="flex items-center justify-between pt-2 border-t border-gray-100">
          <span class="text-[11px] font-bold text-gray-500">Cantidad:</span>
          <div class="flex items-center gap-2">
            <button onclick="window.app.updateCartItemQty('${item.id}', -1)" class="w-6 h-6 rounded bg-brand-gray hover:bg-gray-200 font-bold text-xs" aria-label="Reducir cantidad">-</button>
            <span class="font-display font-extrabold text-xs w-8 text-center">${item.qty}</span>
            <button onclick="window.app.updateCartItemQty('${item.id}', 1)" class="w-6 h-6 rounded bg-brand-gray hover:bg-gray-200 font-bold text-xs" aria-label="Aumentar cantidad">+</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  toggleCartDrawer(open) {
    const drawer = document.getElementById('cartDrawer');
    const backdrop = document.getElementById('cartDrawerBackdrop');
    if (open) {
      backdrop.classList.remove('hidden');
      drawer.classList.remove('translate-x-full');
      drawer.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    } else {
      backdrop.classList.add('hidden');
      drawer.classList.add('translate-x-full');
      drawer.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }
  }

  sendWhatsAppQuote(phone) {
    try {
      const clientName = document.getElementById('clientNameInput').value;
      this.manageQuoteUseCase.submitQuote(clientName, phone);
    } catch (error) {
      this.showToast(error.message);
    }
  }

  showToast(msg) {
    const toast = document.getElementById('toastNotification');
    document.getElementById('toastMessage').textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(() => toast.classList.add('hidden'), 3200);
  }
}