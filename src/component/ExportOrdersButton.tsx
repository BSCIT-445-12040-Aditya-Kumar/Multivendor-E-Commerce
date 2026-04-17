'use client'

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FaFilePdf, FaDownload, FaSpinner } from 'react-icons/fa';

interface OrderData {
  orderId: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  buyerAddress: string;
  vendorName: string;
  vendorEmail: string;
  products: Array<{
    title: string;
    quantity: number;
    price: number;
    total: number;
  }>;
  totalAmount: number;
  paymentMethod: string;
  isPaid: string;
  orderStatus: string;
  createdAt: string;
}

export default function ExportOrdersButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generatePDF = async () => {
    try {
      setLoading(true);
      setError(null);

      // Import jsPDF
      const { default: jsPDF } = await import('jspdf');

      // Fetch order data from API
      const response = await fetch('/api/order/export-pdf');
      if (!response.ok) {
        throw new Error('Failed to fetch order data');
      }
      const jsonData = await response.json();
      
      if (!jsonData.success) {
        throw new Error(jsonData.error || 'Failed to generate report');
      }

      const orders: OrderData[] = jsonData.data;

      // Create PDF
      const doc = new jsPDF('l', 'mm', 'a4'); // landscape format
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 10;
      let yPosition = margin + 15;

      // Title
      doc.setFontSize(20);
      doc.setFont('Helvetica', 'bold');
      doc.text('Order Report', pageWidth / 2, margin + 8, { align: 'center' });

      // Report generation date
      doc.setFontSize(10);
      doc.setFont('Helvetica', 'normal');
      doc.text(
        `Generated on: ${new Date().toLocaleDateString('en-IN')} at ${new Date().toLocaleTimeString('en-IN')}`,
        pageWidth / 2,
        margin + 15,
        { align: 'center' }
      );

      // Summary
      yPosition = margin + 28;
      doc.setFontSize(11);
      doc.setFont('Helvetica', 'bold');
      doc.text(`Total Orders: ${orders.length}`, margin, yPosition);

      const totalRevenue = orders.reduce((sum, order) => sum + order.totalAmount, 0);
      doc.text(`Total Revenue: Rs. ${totalRevenue.toFixed(2)}`, margin, yPosition + 7);

      // Table headers
      yPosition = margin + 45;
      const headers = ['Order ID', 'Buyer', 'Vendor', 'Products', 'Amount', 'Payment', 'Paid', 'Status', 'Date'];
      const colWidths = [18, 25, 25, 40, 25, 20, 15, 20, 25];
      
      // Draw header background
      doc.setFillColor(25, 118, 210);
      doc.rect(margin, yPosition - 5, pageWidth - 2 * margin, 7, 'F');
      
      // Draw headers
      doc.setFontSize(9);
      doc.setFont('Helvetica', 'bold');
      doc.setTextColor(255, 255, 255);
      
      let xPos = margin;
      headers.forEach((header, idx) => {
        const cellWidth = colWidths[idx];
        const cellCenterX = xPos + cellWidth / 2;
        doc.text(header, cellCenterX, yPosition + 1, { align: 'center' });
        xPos += cellWidth;
      });

      // Draw rows
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(0, 0, 0);
      
      yPosition += 8;
      let rowCount = 0;

      orders.forEach((order) => {
        const productsList = order.products.map((p) => `${p.title} (${p.quantity})`).join(', ');
        const rowData = [
          order.orderId,
          order.buyerName,
          order.vendorName,
          productsList || 'N/A',
          `Rs. ${order.totalAmount}`,
          order.paymentMethod,
          order.isPaid,
          order.orderStatus,
          order.createdAt,
        ];

        // Check if we need a new page
        if (yPosition > pageHeight - 15) {
          doc.addPage();
          yPosition = margin + 10;
          
          // Redraw headers on new page
          doc.setFillColor(25, 118, 210);
          doc.rect(margin, yPosition - 5, pageWidth - 2 * margin, 7, 'F');
          doc.setFontSize(9);
          doc.setFont('Helvetica', 'bold');
          doc.setTextColor(255, 255, 255);
          
          let headerXPos = margin;
          headers.forEach((header, idx) => {
            doc.text(header, headerXPos + colWidths[idx] / 2, yPosition + 1, { align: 'center', maxWidth: colWidths[idx] - 2 });
            headerXPos += colWidths[idx];
          });
          
          yPosition += 8;
          doc.setFont('Helvetica', 'normal');
          doc.setFontSize(8);
          doc.setTextColor(0, 0, 0);
        }

        // Alternate row background
        if (rowCount % 2 === 0) {
          doc.setFillColor(240, 240, 240);
          doc.rect(margin, yPosition - 4, pageWidth - 2 * margin, 6, 'F');
        }

        // Draw row data
        xPos = margin;
        rowData.forEach((data, idx) => {
          const cellWidth = colWidths[idx];
          const cellCenterX = xPos + cellWidth / 2;
          
          // Different alignment for different columns
          if (idx === 4) {
            // Amount column - right aligned
            doc.text(String(data), xPos + cellWidth - 2, yPosition, { align: 'right' });
          } else if (idx === 0 || idx === 5 || idx === 6 || idx === 7) {
            // ID, Payment, Paid, Status - center aligned
            doc.text(String(data), cellCenterX, yPosition, { align: 'center' });
          } else {
            // Other columns - left aligned
            doc.text(String(data), xPos + 1, yPosition, { align: 'left' });
          }
          xPos += cellWidth;
        });

        yPosition += 6;
        rowCount++;
      });

      // Save PDF
      doc.save(`Order_Report_${new Date().toISOString().split('T')[0]}.pdf`);

      setLoading(false);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      console.error('PDF Generation Error:', err);
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <button
        onClick={generatePDF}
        disabled={loading}
        className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${
          loading
            ? 'bg-gray-600 cursor-not-allowed opacity-75'
            : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 active:scale-95'
        } text-white shadow-lg`}
      >
        {loading ? (
          <>
            <FaSpinner className="animate-spin" size={18} />
            Generating...
          </>
        ) : (
          <>
            <FaFilePdf size={18} />
            <FaDownload size={16} />
            Export as PDF
          </>
        )}
      </button>

      {error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-3 p-3 bg-red-500/20 border border-red-500 rounded-lg text-red-300 text-sm"
        >
          Error: {error}
        </motion.div>
      )}
    </motion.div>
  );
}
