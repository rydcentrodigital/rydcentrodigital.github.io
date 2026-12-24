import { QuoteSenderPort } from '../../application/ports/QuoteSenderPort.js';

export class WhatsAppQuoteAdapter extends QuoteSenderPort {
  send(message, phone) {
    const phoneDestination = String(phone || '').replace(/\D/g, '');
    if (!phoneDestination) throw new Error('Número de WhatsApp inválido.');
    const url = `https://wa.me/${phoneDestination}?text=${encodeURIComponent(message)}`;
    const openedWindow = window.open(url, '_blank');
    if (openedWindow) openedWindow.opener = null;
  }
}