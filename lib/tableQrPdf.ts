import jsPDF from 'jspdf';
import { loadCompressedImageDataUrl, sanitizePdfText } from './catalogPdf';

export interface TableQrCardItem {
  code: string;
  label: string;
  url: string;
  qrDataUrl: string;
}

export interface TableQrPdfOptions {
  storeName: string;
  logoUrl?: string;
  cards: TableQrCardItem[];
  cardsPerPage: 4 | 6;
}

/** Generate an A4 printable PDF containing cut-ready QR table cards (4 or 6 per page). */
export async function buildTableQrPdfDocument(options: TableQrPdfOptions): Promise<jsPDF> {
  const { storeName, logoUrl, cards, cardsPerPage } = options;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  const primaryGreen: [number, number, number] = [22, 163, 74];
  const darkText: [number, number, number] = [17, 24, 39];
  const mutedText: [number, number, number] = [107, 114, 128];

  const safeStoreName = sanitizePdfText(storeName) || 'TokoWA Store';
  const logoDataUrl = logoUrl
    ? await loadCompressedImageDataUrl(logoUrl, 200, 'image/png', true)
    : null;

  const isFourUp = cardsPerPage === 4;
  const cols = 2;
  const rows = isFourUp ? 2 : 3;
  const marginX = 12;
  const marginY = 12;
  const gapX = 8;
  const gapY = isFourUp ? 10 : 7;
  const cardW = (210 - marginX * 2 - gapX) / cols; // ~89mm
  const cardH = (297 - marginY * 2 - gapY * (rows - 1)) / rows; // 131.5mm (4-up) or 86.3mm (6-up)

  for (let i = 0; i < cards.length; i += cardsPerPage) {
    if (i > 0) doc.addPage();
    const pageCards = cards.slice(i, i + cardsPerPage);

    pageCards.forEach((card, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = marginX + col * (cardW + gapX);
      const y = marginY + row * (cardH + gapY);

      // Dashed outer cut guide
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(209, 213, 219);
      doc.setLineDashPattern([2, 2], 0);
      doc.roundedRect(x, y, cardW, cardH, 4, 4, 'FD');
      doc.setLineDashPattern([], 0);

      // Green Store Header Band
      const headerH = isFourUp ? 20 : 14;
      doc.setFillColor(...primaryGreen);
      doc.roundedRect(x, y, cardW, headerH, 4, 4, 'F');
      doc.rect(x, y + headerH - 4, cardW, 4, 'F');

      if (logoDataUrl) {
        const logoSize = isFourUp ? 12 : 9;
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(x + 4, y + (headerH - logoSize) / 2, logoSize, logoSize, 2, 2, 'F');
        doc.addImage(
          logoDataUrl,
          'PNG',
          x + 4.4,
          y + (headerH - logoSize) / 2 + 0.4,
          logoSize - 0.8,
          logoSize - 0.8
        );
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(isFourUp ? 11.5 : 9.5);
      doc.setTextColor(255, 255, 255);
      const nameX = logoDataUrl ? x + (isFourUp ? 19 : 16) : x + cardW / 2;
      const nameMaxW = logoDataUrl ? cardW - (isFourUp ? 23 : 20) : cardW - 8;
      const safeTitle = doc.splitTextToSize(safeStoreName, nameMaxW)[0] || safeStoreName;
      doc.text(safeTitle, nameX, y + headerH / 2 + 1.5, {
        align: logoDataUrl ? 'left' : 'center',
      });

      // Giant Table Label Pill
      const badgeY = y + headerH + (isFourUp ? 6 : 3.5);
      const badgeH = isFourUp ? 13 : 9.5;
      doc.setFillColor(240, 253, 244);
      doc.setDrawColor(187, 247, 208);
      doc.roundedRect(x + 12, badgeY, cardW - 24, badgeH, 2.5, 2.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(isFourUp ? 17 : 13);
      doc.setTextColor(21, 128, 61);
      doc.text(sanitizePdfText(card.label).toUpperCase(), x + cardW / 2, badgeY + badgeH / 2 + (isFourUp ? 2.2 : 1.7), {
        align: 'center',
      });

      // Crisp QR Box
      const qrSize = isFourUp ? 58 : 38;
      const qrX = x + (cardW - qrSize) / 2;
      const qrY = badgeY + badgeH + (isFourUp ? 6 : 3.5);

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(229, 231, 235);
      doc.roundedRect(qrX - 3, qrY - 3, qrSize + 6, qrSize + 6, 3, 3, 'FD');
      doc.addImage(card.qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);

      // Call to action text
      const ctaY = qrY + qrSize + (isFourUp ? 10 : 7);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(isFourUp ? 11 : 8.5);
      doc.setTextColor(...darkText);
      doc.text('Scan untuk Lihat Menu & Pesan', x + cardW / 2, ctaY, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(isFourUp ? 8.5 : 7);
      doc.setTextColor(...mutedText);
      doc.text(
        isFourUp
          ? 'Pilih menu dari HP Anda, order langsung masuk ke kasir'
          : 'Pesan cepat dari HP ke WhatsApp kasir',
        x + cardW / 2,
        ctaY + (isFourUp ? 5 : 3.8),
        { align: 'center' }
      );

      // Short URL footer inside card
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(isFourUp ? 7.5 : 6.2);
      doc.setTextColor(22, 163, 74);
      const shortLink = card.url.replace(/^https?:\/\//, '');
      const fittedUrl = doc.splitTextToSize(shortLink, cardW - 10)[0] || shortLink;
      doc.text(fittedUrl, x + cardW / 2, y + cardH - (isFourUp ? 5 : 3.5), { align: 'center' });
    });
  }

  return doc;
}
