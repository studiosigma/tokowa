import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Product } from '../store/useProductStore';
import { normalizeWhatsAppNumber } from './env';

export type CatalogLayoutMode = 'cards' | 'table';

export interface CatalogPromoBanner {
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_order_amount: number;
}

export interface CatalogPdfOptions {
  storeName: string;
  storeSlug: string;
  storeDescription?: string;
  whatsappNumber?: string;
  logoUrl?: string;
  storeUrl: string;
  products: Product[];
  layoutMode: CatalogLayoutMode;
  includeImages: boolean;
  includeQr: boolean;
  qrDataUrl?: string;
  promoBanner?: CatalogPromoBanner | null;
  onProgress?: (label: string) => void;
}

const formatRupiah = (amount: number): string =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount || 0);

/**
 * jsPDF's built-in Helvetica only renders standard Latin-1 characters cleanly.
 * Strip surrogate-pair emojis and unsupported symbols so printed text stays legible.
 */
export function sanitizePdfText(raw: string): string {
  return (raw || '')
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, '')
    .replace(/[^\x20-\x7E\xA0-\xFF\n\r]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getEffectivePriceInfo(product: Product, nowMs: number) {
  const hasPromo =
    Boolean(product.discount_price) &&
    Boolean(product.discount_until) &&
    new Date(product.discount_until as string).getTime() > nowMs &&
    Number(product.discount_price) < Number(product.price);

  const effectivePrice = hasPromo ? Number(product.discount_price) : Number(product.price);
  const discountPercent =
    hasPromo && product.price > 0
      ? Math.round(((product.price - effectivePrice) / product.price) * 100)
      : 0;

  return { hasPromo, effectivePrice, discountPercent };
}

/**
 * Fetch and compress a remote image into a bounded JPEG data URL for lightweight, WhatsApp-friendly PDFs.
 */
export async function loadCompressedImageDataUrl(
  url: string,
  maxSize = 420,
  format: 'image/jpeg' | 'image/png' = 'image/jpeg',
  squareCover = false
): Promise<string | null> {
  if (!url) return null;
  try {
    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) return null;
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image decode failed'));
        el.src = objectUrl;
      });

      const srcW = Math.max(1, img.width);
      const srcH = Math.max(1, img.height);
      const canvas = document.createElement('canvas');

      if (squareCover) {
        canvas.width = maxSize;
        canvas.height = maxSize;
      } else {
        const scale = Math.min(1, maxSize / Math.max(srcW, srcH));
        canvas.width = Math.max(1, Math.round(srcW * scale));
        canvas.height = Math.max(1, Math.round(srcH * scale));
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      if (squareCover) {
        const side = Math.min(srcW, srcH);
        const sx = (srcW - side) / 2;
        const sy = (srcH - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize);
      } else {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      }

      return canvas.toDataURL(format, 0.84);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return null;
  }
}

async function preloadImagesInBatches(
  urls: string[],
  onProgress?: (loaded: number, total: number) => void
): Promise<Record<string, string | null>> {
  const uniqueUrls = Array.from(new Set(urls.filter(Boolean)));
  const result: Record<string, string | null> = {};
  if (uniqueUrls.length === 0) return result;

  const batchSize = 5;
  let completed = 0;

  for (let i = 0; i < uniqueUrls.length; i += batchSize) {
    const batch = uniqueUrls.slice(i, i + batchSize);
    const entries = await Promise.all(
      batch.map(async (url) => [url, await loadCompressedImageDataUrl(url, 420, 'image/jpeg', true)] as const)
    );
    for (const [url, dataUrl] of entries) {
      result[url] = dataUrl;
      completed += 1;
    }
    onProgress?.(completed, uniqueUrls.length);
  }

  return result;
}

/** Generate a TokoWA catalog jsPDF instance supporting visual card grid or clean table layout. */
export async function buildCatalogPdfDocument(options: CatalogPdfOptions): Promise<jsPDF> {
  const {
    storeName,
    storeDescription,
    whatsappNumber,
    logoUrl,
    storeUrl,
    products,
    layoutMode,
    includeImages,
    includeQr,
    qrDataUrl,
    promoBanner,
    onProgress,
  } = options;

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const primaryGreen: [number, number, number] = [22, 163, 74];
  const darkText: [number, number, number] = [17, 24, 39];
  const mutedText: [number, number, number] = [107, 114, 128];

  onProgress?.('Memuat logo toko...');
  const logoDataUrl = logoUrl ? await loadCompressedImageDataUrl(logoUrl, 240, 'image/png', true) : null;

  let productImageMap: Record<string, string | null> = {};
  if (layoutMode === 'cards' && includeImages) {
    const imageUrls = products.map((p) => p.image_url).filter(Boolean);
    if (imageUrls.length > 0) {
      onProgress?.(`Menyiapkan foto produk (0/${imageUrls.length})...`);
      productImageMap = await preloadImagesInBatches(imageUrls, (loaded, total) => {
        onProgress?.(`Menyiapkan foto produk (${loaded}/${total})...`);
      });
    }
  }

  onProgress?.('Menyusun halaman katalog PDF...');

  // Top brand accent bar
  doc.setFillColor(...primaryGreen);
  doc.rect(0, 0, 210, 4, 'F');

  const safeStoreName = sanitizePdfText(storeName) || 'TokoWA Store';
  const safeDesc = sanitizePdfText(
    storeDescription || 'Katalog produk resmi. Pilih produk lalu pesan cepat lewat WhatsApp.'
  );

  // Header left: logo or clean monogram tile
  const hasQrBlock = Boolean(includeQr && qrDataUrl);
  const textStartX = 40;
  const maxHeaderTextWidth = hasQrBlock ? 120 : 154;

  if (logoDataUrl) {
    doc.setFillColor(249, 250, 251);
    doc.roundedRect(14, 12, 22, 22, 3, 3, 'F');
    doc.addImage(logoDataUrl, 'PNG', 14.5, 12.5, 21, 21);
  } else {
    doc.setFillColor(240, 253, 244);
    doc.setDrawColor(187, 247, 208);
    doc.roundedRect(14, 12, 22, 22, 3, 3, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(...primaryGreen);
    doc.text(safeStoreName.charAt(0).toUpperCase(), 25, 25.5, { align: 'center' });
  }

  // Store title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...darkText);
  const titleLines = doc.splitTextToSize(safeStoreName, maxHeaderTextWidth).slice(0, 2);
  doc.text(titleLines, textStartX, 17.5);

  let cursorY = 17.5 + (titleLines.length - 1) * 6.5 + 5.5;

  // Store description (max 2 lines)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...mutedText);
  const descLines = doc.splitTextToSize(safeDesc, maxHeaderTextWidth).slice(0, 2);
  doc.text(descLines, textStartX, cursorY);
  cursorY += descLines.length * 4 + 2;

  // Clickable Store Link + WhatsApp Link
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...primaryGreen);
  const cleanDisplayUrl = storeUrl.replace(/^https?:\/\//, '');
  doc.textWithLink(`Etalase Online: ${cleanDisplayUrl}`, textStartX, cursorY, { url: storeUrl });
  cursorY += 4.5;

  const cleanWa = normalizeWhatsAppNumber(whatsappNumber || '');
  if (cleanWa) {
    doc.setTextColor(55, 65, 81);
    doc.textWithLink(`Order via WhatsApp: ${whatsappNumber}`, textStartX, cursorY, {
      url: `https://wa.me/${cleanWa}`,
    });
    cursorY += 4.5;
  }

  // Optional QR code top-right block
  let headerBottomY = Math.max(cursorY + 2, 37);
  if (hasQrBlock && qrDataUrl) {
    doc.setFillColor(249, 250, 251);
    doc.setDrawColor(229, 231, 235);
    doc.roundedRect(166, 10, 30, 34, 2.5, 2.5, 'FD');
    doc.addImage(qrDataUrl, 'PNG', 169, 12.5, 24, 24);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...mutedText);
    doc.text('SCAN ORDER', 181, 41, { align: 'center' });
    headerBottomY = Math.max(headerBottomY, 47);
  }

  // Optional Promo Code Coupon Highlight Banner
  if (promoBanner) {
    doc.setFillColor(240, 253, 244);
    doc.setDrawColor(134, 239, 172);
    doc.roundedRect(14, headerBottomY, 182, 10.5, 2, 2, 'FD');

    const discountLabel =
      promoBanner.discount_type === 'percentage'
        ? `diskon ${promoBanner.discount_value}%`
        : `potongan ${formatRupiah(promoBanner.discount_value)}`;
    const minLabel =
      promoBanner.min_order_amount > 0
        ? ` (min. belanja ${formatRupiah(promoBanner.min_order_amount)})`
        : '';

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(21, 128, 61);
    doc.text(
      `KUPON PROMO: Masukkan kode ${sanitizePdfText(promoBanner.code)} saat checkout untuk ${discountLabel}${minLabel}`,
      18,
      headerBottomY + 6.6
    );
    headerBottomY += 14.5;
  } else {
    doc.setDrawColor(229, 231, 235);
    doc.line(14, headerBottomY, 196, headerBottomY);
    headerBottomY += 5;
  }

  const nowMs = Date.now();

  if (layoutMode === 'table') {
    const tableBody = products.map((p, index) => {
      const { hasPromo, effectivePrice } = getEffectivePriceInfo(p, nowMs);
      const priceLabel = hasPromo
        ? `${formatRupiah(effectivePrice)}\n(Normal ${formatRupiah(p.price)})`
        : formatRupiah(p.price);

      const descNote = p.description ? `\n${sanitizePdfText(p.description).slice(0, 70)}` : '';
      const stockLabel =
        p.stock > 0 ? `Tersedia (${p.stock} ${sanitizePdfText(p.unit || 'pcs')})` : 'Habis';

      return [
        index + 1,
        `${sanitizePdfText(p.name)}${descNote}`,
        sanitizePdfText(p.category || 'Umum'),
        priceLabel,
        stockLabel,
      ];
    });

    autoTable(doc, {
      startY: headerBottomY,
      head: [['No', 'Produk', 'Kategori', 'Harga', 'Ketersediaan']],
      body: tableBody,
      headStyles: { fillColor: primaryGreen, textColor: 255, fontStyle: 'bold', fontSize: 9 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      styles: { fontSize: 8.5, cellPadding: 3.5, valign: 'middle' },
      columnStyles: {
        0: { halign: 'center', cellWidth: 11 },
        1: { cellWidth: 74 },
        2: { cellWidth: 28 },
        3: { cellWidth: 38, fontStyle: 'bold' },
        4: { cellWidth: 31 },
      },
      margin: { top: 16, right: 14, left: 14, bottom: 18 },
    });
  } else {
    // 2-Column Visual Card Grid (40x40mm square thumbnail per 88.5x52mm card)
    const cardWidth = 88.5;
    const cardHeight = 52;
    const colGap = 5;
    const rowGap = 5;
    const leftMargin = 14;
    const pageBottomLimit = 274;

    let y = headerBottomY;

    for (let i = 0; i < products.length; i += 2) {
      if (y + cardHeight > pageBottomLimit) {
        doc.addPage();
        doc.setFillColor(...primaryGreen);
        doc.rect(0, 0, 210, 3, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...mutedText);
        doc.text(`Katalog ${safeStoreName} (Lanjutan)`, leftMargin, 11);
        doc.setDrawColor(229, 231, 235);
        doc.line(leftMargin, 13.5, 196, 13.5);
        y = 18;
      }

      const rowItems = [products[i], products[i + 1]].filter(Boolean) as Product[];
      rowItems.forEach((product, colIdx) => {
        const cardX = leftMargin + colIdx * (cardWidth + colGap);
        const cardY = y;

        // Card container
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(229, 231, 235);
        doc.roundedRect(cardX, cardY, cardWidth, cardHeight, 2.5, 2.5, 'FD');

        // Square Image box (40x40mm centered vertically inside card)
        const imgBoxX = cardX + 3.5;
        const imgBoxY = cardY + 6;
        const imgBoxSize = 40;

        doc.setFillColor(243, 244, 246);
        doc.roundedRect(imgBoxX, imgBoxY, imgBoxSize, imgBoxSize, 2, 2, 'F');

        const dataUrl = includeImages ? productImageMap[product.image_url] : null;
        if (dataUrl) {
          doc.addImage(dataUrl, 'JPEG', imgBoxX, imgBoxY, imgBoxSize, imgBoxSize);
        } else {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(14);
          doc.setTextColor(156, 163, 175);
          doc.text(
            (sanitizePdfText(product.name).charAt(0) || 'P').toUpperCase(),
            imgBoxX + imgBoxSize / 2,
            imgBoxY + imgBoxSize / 2 + 2,
            { align: 'center' }
          );
        }

        const { hasPromo, effectivePrice, discountPercent } = getEffectivePriceInfo(product, nowMs);

        // Promo badge on top-left of photo
        if (hasPromo && discountPercent > 0) {
          doc.setFillColor(249, 115, 22);
          doc.roundedRect(imgBoxX + 1.5, imgBoxY + 1.5, 16, 5, 1, 1, 'F');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(6.5);
          doc.setTextColor(255, 255, 255);
          doc.text(`-${discountPercent}%`, imgBoxX + 9.5, imgBoxY + 5, { align: 'center' });
        }

        // Right-side product details
        const detailX = imgBoxX + imgBoxSize + 3.5;
        const detailMaxW = cardX + cardWidth - detailX - 3.5;
        let detailY = cardY + 8.5;

        // Category & weight pill
        const catText = sanitizePdfText(product.category || 'Umum').toUpperCase();
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.5);
        doc.setTextColor(...primaryGreen);
        doc.text(catText.slice(0, 20), detailX, detailY);
        detailY += 4.2;

        // Product Name (max 2 lines)
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...darkText);
        const nameLines = doc
          .splitTextToSize(sanitizePdfText(product.name) || 'Produk', detailMaxW)
          .slice(0, 2);
        doc.text(nameLines, detailX, detailY);
        detailY += nameLines.length * 4 + 1;

        // Short Description (max 2 lines)
        if (product.description) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.2);
          doc.setTextColor(...mutedText);
          const pDescLines = doc
            .splitTextToSize(sanitizePdfText(product.description), detailMaxW)
            .slice(0, 2);
          doc.text(pDescLines, detailX, detailY);
        }

        // Bottom Price + Stock area pinned neatly at card bottom
        const priceY = cardY + cardHeight - 9.5;
        if (hasPromo) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7);
          doc.setTextColor(156, 163, 175);
          const oldPriceStr = formatRupiah(product.price);
          doc.text(oldPriceStr, detailX, priceY - 3.8);
          const strWidth = doc.getTextWidth(oldPriceStr);
          doc.setDrawColor(156, 163, 175);
          doc.line(detailX, priceY - 4.7, detailX + strWidth, priceY - 4.7);
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(...primaryGreen);
        doc.text(formatRupiah(effectivePrice), detailX, priceY);

        // Stock footer line
        const stockY = cardY + cardHeight - 4.2;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        if (product.stock > 0) {
          doc.setTextColor(55, 65, 81);
          const unitLabel = sanitizePdfText(product.unit || 'pcs');
          const weightSuffix = product.weight > 0 ? ` • ${product.weight}g` : '';
          doc.text(`Stok ${product.stock} ${unitLabel}${weightSuffix}`, detailX, stockY);
        } else {
          doc.setTextColor(220, 38, 38);
          doc.text('Stok Habis', detailX, stockY);
        }
      });

      y += cardHeight + rowGap;
    }
  }

  // Page footer on every page
  const pageCount = doc.getNumberOfPages();
  const dateLabel = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);
    doc.setDrawColor(243, 244, 246);
    doc.line(14, 282, 196, 282);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(156, 163, 175);
    doc.text(
      `Katalog ${safeStoreName} • Diperbarui ${dateLabel} • Pesan via ${cleanDisplayUrl}`,
      14,
      287
    );
    doc.text(`Hal ${page} dari ${pageCount}`, 196, 287, { align: 'right' });
  }

  return doc;
}
