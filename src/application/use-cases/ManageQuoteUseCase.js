import { QuoteItem } from '../../domain/models/QuoteItem.js';
import { QuoteCalculatorService } from '../../domain/services/QuoteCalculatorService.js';

export class ManageQuoteUseCase {
  constructor(quoteSenderPort) {
    this.quoteSender = quoteSenderPort;
    this.items = this.loadItems();
  }

  loadItems() {
    try {
      if (typeof localStorage === 'undefined') return [];
      const savedItems = JSON.parse(localStorage.getItem('rd-cotizacion') || '[]');
      return Array.isArray(savedItems)
        ? savedItems.map(item => new QuoteItem(item))
        : [];
    } catch {
      return [];
    }
  }

  saveItems() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem('rd-cotizacion', JSON.stringify(this.items));
    } catch {
      // The quote still works in memory if storage is unavailable.
    }
  }

  addItem(itemData) {
    const newItem = new QuoteItem(itemData);
    const existingIndex = this.items.findIndex(item => item.isSameConfiguration(newItem));

    if (existingIndex > -1) {
      this.items[existingIndex].qty += newItem.qty;
    } else {
      this.items.push(newItem);
    }
    this.saveItems();
    return this.getSummary();
  }

  updateQuantity(itemId, delta) {
    const item = this.items.find(i => i.id === itemId);
    if (!item) return this.getSummary();

    item.qty += delta;
    if (item.qty <= 0) {
      this.removeItem(itemId);
    } else {
      this.saveItems();
    }
    return this.getSummary();
  }

  removeItem(itemId) {
    this.items = this.items.filter(i => i.id !== itemId);
    this.saveItems();
    return this.getSummary();
  }

  getSummary() {
    return {
      items: [...this.items],
      totalUniqueItems: this.items.length,
      totalUnits: QuoteCalculatorService.calculateTotalUnits(this.items),
      totalPrice: QuoteCalculatorService.calculateTotalPrice(this.items)
    };
  }

  submitQuote(clientName, phoneDestination) {
    if (this.items.length === 0) {
      throw new Error('Agrega al menos una prenda a tu lista antes de cotizar.');
    }
    const formattedMessage = QuoteCalculatorService.formatQuoteSummary(this.items, clientName);
    this.quoteSender.send(formattedMessage, phoneDestination);
  }
}