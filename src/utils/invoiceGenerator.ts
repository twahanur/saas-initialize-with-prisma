import PDFDocument from 'pdfkit';
import { Response } from 'express';

interface InvoiceData {
  invoiceNumber: string;
  date: Date;
  dueDate?: Date;
  status: string;
  organization: {
    name: string;
    email: string;
    address?: string; // Add address if available
  };
  items: {
    description: string;
    quantity: number;
    amount: number;
  }[];
  subtotal: number;
  tax?: number;
  total: number;
  currency: string;
}

export const generateInvoicePdf = (invoiceData: InvoiceData, res: Response) => {
  const doc = new PDFDocument({ margin: 50 });

  // Set response headers for PDF download
  const filename = `invoice-${invoiceData.invoiceNumber}.pdf`;
  res.setHeader('Content-disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-type', 'application/pdf');

  doc.pipe(res);

  // Header
  generateHeader(doc);
  
  // Customer Information
  generateCustomerInformation(doc, invoiceData);

  // Invoice Table
  generateInvoiceTable(doc, invoiceData);

  // Footer
  generateFooter(doc);

  doc.end();
};

import fs from 'fs';

function generateHeader(doc: PDFKit.PDFDocument) {
  const logoPath = 'src/assets/logo.png';
  if (fs.existsSync(logoPath)) {
    doc.image(logoPath, 50, 45, { width: 50 });
  }

  doc
    .fillColor('#444444')
    .fontSize(20)
    .text('INVOICE', 110, 57)
    .fontSize(10)
    .text('Acme Corp.', 200, 50, { align: 'right' })
    .text('123 Main Street', 200, 65, { align: 'right' })
    .text('New York, NY, 10025', 200, 80, { align: 'right' })
    .moveDown();
}

function generateCustomerInformation(doc: PDFKit.PDFDocument, invoiceData: InvoiceData) {
  doc
    .fillColor('#444444')
    .fontSize(20)
    .text('Invoice', 50, 160);

  generateHr(doc, 185);

  const customerInformationTop = 200;

  doc
    .fontSize(10)
    .text('Invoice Number:', 50, customerInformationTop)
    .font('Helvetica-Bold')
    .text(invoiceData.invoiceNumber, 150, customerInformationTop)
    .font('Helvetica')
    .text('Invoice Date:', 50, customerInformationTop + 15)
    .text(invoiceData.date.toLocaleDateString(), 150, customerInformationTop + 15)
    .text('Balance Due:', 50, customerInformationTop + 30)
    .text(
      formatCurrency(invoiceData.total, invoiceData.currency),
      150,
      customerInformationTop + 30
    )

    .font('Helvetica-Bold')
    .text(invoiceData.organization.name, 300, customerInformationTop)
    .font('Helvetica')
    .text(invoiceData.organization.email, 300, customerInformationTop + 15)
    .text(
      invoiceData.organization.address || '', 
      300,
      customerInformationTop + 30
    )
    .moveDown();

  generateHr(doc, 252);
}

function generateInvoiceTable(doc: PDFKit.PDFDocument, invoiceData: InvoiceData) {
  let i;
  const invoiceTableTop = 330;

  doc.font('Helvetica-Bold');
  generateTableRow(
    doc,
    invoiceTableTop,
    'Item',
    'Description',
    'Unit Cost',
    'Quantity',
    'Line Total'
  );
  generateHr(doc, invoiceTableTop + 20);
  doc.font('Helvetica');

  for (i = 0; i < invoiceData.items.length; i++) {
    const item = invoiceData.items[i];
    const position = invoiceTableTop + (i + 1) * 30;
    generateTableRow(
      doc,
      position,
      item.description, // Using description as item name for simplicity or split if needed
      item.description, 
      formatCurrency(item.amount / item.quantity, invoiceData.currency), // Assuming amount is total for line
      item.quantity,
      formatCurrency(item.amount, invoiceData.currency)
    );

    generateHr(doc, position + 20);
  }

  const subtotalPosition = invoiceTableTop + (i + 1) * 30;
  generateTableRow(
    doc,
    subtotalPosition,
    '',
    '',
    'Subtotal',
    '',
    formatCurrency(invoiceData.subtotal, invoiceData.currency)
  );

  const taxPosition = subtotalPosition + 20;
  if (invoiceData.tax) {
      generateTableRow(
        doc,
        taxPosition,
        '',
        '',
        'Tax',
        '',
        formatCurrency(invoiceData.tax, invoiceData.currency)
      );
  }
  
  const totalPosition = taxPosition + 25;
  doc.font('Helvetica-Bold');
  generateTableRow(
    doc,
    totalPosition,
    '',
    '',
    'Total',
    '',
    formatCurrency(invoiceData.total, invoiceData.currency)
  );
  doc.font('Helvetica');
}

function generateFooter(doc: PDFKit.PDFDocument) {
  doc
    .fontSize(10)
    .text(
      'Payment is due within 15 days. Thank you for your business.',
      50,
      780,
      { align: 'center', width: 500 }
    );
}

function generateTableRow(
  doc: PDFKit.PDFDocument,
  y: number,
  item: string,
  description: string,
  unitCost: string,
  quantity: string | number,
  lineTotal: string
) {
  doc
    .fontSize(10)
    .text(item, 50, y)
    .text(description, 150, y)
    .text(unitCost, 280, y, { width: 90, align: 'right' })
    .text(quantity.toString(), 370, y, { width: 90, align: 'right' })
    .text(lineTotal, 0, y, { align: 'right' });
}

function generateHr(doc: PDFKit.PDFDocument, y: number) {
  doc
    .strokeColor('#aaaaaa')
    .lineWidth(1)
    .moveTo(50, y)
    .lineTo(550, y)
    .stroke();
}

function formatCurrency(cents: number, currency: string) {
  return  (cents / 100).toFixed(2) + " " + currency.toUpperCase(); // Basic formatting
}
