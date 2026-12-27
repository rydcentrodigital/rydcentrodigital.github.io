export class QuoteCalculatorService {
  static calculateTotalUnits(items) {
    return items.reduce((sum, item) => sum + item.qty, 0);
  }

  static calculateTotalPrice(items) {
    return items.reduce((sum, item) => sum + (item.price * item.qty), 0);
  }

  static formatCurrency(amount) {
    return new Intl.NumberFormat('es-DO', {
      style: 'currency',
      currency: 'DOP',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  }

  static formatQuoteSummary(items, clientName) {
    const validClient = String(clientName || '').trim() || 'Cliente Web';
    let message = `¡Hola *R&D Rodrigo Centro Digital*! 👋\nSolicito cotización del siguiente pedido de catálogo:\n\n`;
    message += `*Cliente / Empresa:* ${validClient}\n`;
    message += `----------------------------------\n`;

    items.forEach((item, index) => {
      message += `*${index + 1}. ${item.name}* (${item.code})\n`;
      message += `   • Color: ${item.colorName}\n`;
      message += `   • Talla: ${item.size}\n`;
      message += `   • Personalización: ${item.customType}${item.placement !== 'Sin Logo' ? ` - ${item.placement}` : ''}\n`;
      message += `   • Cantidad: *${item.qty} uds.*\n\n`;
      if (item.price > 0) {
        message += `   • Precio unitario: ${this.formatCurrency(item.price)}\n`;
        message += `   • Subtotal: ${this.formatCurrency(item.price * item.qty)}\n\n`;
      }
    });

    const totalUnits = this.calculateTotalUnits(items);
    const totalPrice = this.calculateTotalPrice(items);
    message += `----------------------------------\n`;
    message += `*Total de prendas:* ${totalUnits} unidades.\n`;
    if (totalPrice > 0) message += `*Total estimado:* ${this.formatCurrency(totalPrice)}.\n`;
    message += `Quedo atento a su disponibilidad y presupuesto. ¡Gracias!`;
    return message;
  }
}