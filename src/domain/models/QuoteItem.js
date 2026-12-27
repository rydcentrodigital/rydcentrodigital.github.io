let quoteItemSequence = 0;

export class QuoteItem {
  constructor({ id, productId, code, name, colorName, colorHex, size, customType, placement, qty, price = 0 }) {
    quoteItemSequence += 1;
    this.id = id || `quote-item-${Date.now()}-${quoteItemSequence}`;
    this.productId = productId;
    this.code = code;
    this.name = name;
    this.colorName = colorName;
    this.colorHex = colorHex;
    this.size = size;
    this.customType = customType;
    this.placement = placement;
    this.price = Number(price) || 0;
    this.qty = Math.max(1, parseInt(qty, 10) || 1);
  }

  isSameConfiguration(other) {
    return (
      this.productId === other.productId &&
      this.colorName === other.colorName &&
      this.size === other.size &&
      this.customType === other.customType &&
      this.placement === other.placement
    );
  }
}