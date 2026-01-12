import { generateInvoicePdf } from '../../../src/utils/invoiceGenerator';
import { Response } from 'express';
import fs from 'fs';
import path from 'path';

describe('Invoice Generator', () => {
  it('should generate a PDF invoice', (done) => {
    const mockRes = {
      setHeader: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
      on: jest.fn((event, callback) => {
          if (event === 'finish') callback();
      }),
      once: jest.fn(),
      emit: jest.fn(),
    } as unknown as Response;

    // We can't easily test the pipe operation to a mock response stream without a more complex mock.
    // However, we can test if it runs without errors.
    
    // Better approach: Test if we can pipe to a file stream for manual verification or checking file existence.
    // Since generateInvoicePdf takes `res`, we might need to mock `res` to evaluate headers.
    
    // Changing strategy: passing a Writable stream instead of just `res` would be more clean, but the utility is typed for Response.
    // pdfkit doc.pipe() accepts any NodeJS.WritableStream. Express Response is one.
    
    const invoiceData = {
      invoiceNumber: 'INV-TEST-001',
      date: new Date(),
      status: 'PAID',
      organization: {
        name: 'Test Org',
        email: 'test@org.com',
        address: '123 Test St'
      },
      items: [
        {
          description: 'Pro Plan (Monthly)',
          quantity: 1,
          amount: 5000 // cents
        }
      ],
      subtotal: 5000,
      total: 5000,
      currency: 'USD'
    };

    // Mock pipe to catch the stream? 
    // The utility calls `doc.pipe(res)`.
    
    // Let's rely on checking if setHeader is called correctly, which confirms the function executes the logic before generation starts.
    
    try {
        generateInvoicePdf(invoiceData, mockRes);
        expect(mockRes.setHeader).toHaveBeenCalledWith('Content-disposition', 'attachment; filename="invoice-INV-TEST-001.pdf"');
        expect(mockRes.setHeader).toHaveBeenCalledWith('Content-type', 'application/pdf');
        done();
    } catch (e) {
        done(e);
    }
  });
});
