import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { format } from "date-fns";

interface InvoiceItem {
    description: string;
    quantity: number;
    unit_price: number;
    total: number;
}

export interface InvoiceData {
    invoice_number: string;
    client_name: string;
    client_email?: string;
    client_address?: string;
    client_gstin?: string;
    issue_date: string;
    due_date: string;
    items: InvoiceItem[];
    subtotal: number;
    tax_rate: number;
    tax_amount: number;
    total_amount: number;
    notes?: string;
}

export const generateInvoicePDF = (invoice: InvoiceData) => {
    const doc = new jsPDF();

    // Color Palette
    const colors = {
        primary: [30, 41, 59], // Slate 800
        secondary: [100, 116, 139], // Slate 500
        accent: [79, 70, 229], // Indigo 600
        light: [248, 250, 252], // Slate 50
    };

    // Header Background
    doc.setFillColor(colors.light[0], colors.light[1], colors.light[2]);
    doc.rect(0, 0, 210, 40, "F");

    // Company Name / Logo
    doc.setFontSize(24);
    doc.setTextColor(colors.accent[0], colors.accent[1], colors.accent[2]);
    doc.setFont("helvetica", "bold");
    doc.text("ChemStock Pro", 15, 25);

    doc.setFontSize(10);
    doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
    doc.setFont("helvetica", "normal");
    doc.text("HR & Inventory Management System", 15, 32);

    // Invoice Title & Number
    doc.setFontSize(30);
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    doc.text("INVOICE", 195, 25, { align: "right" });

    doc.setFontSize(10);
    doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
    doc.text(`#${invoice.invoice_number}`, 195, 32, { align: "right" });

    // Bill To & Dates Section
    let y = 60;

    // Bill To
    doc.setFontSize(10);
    doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
    doc.text("BILL TO", 15, y);

    doc.setFontSize(11);
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    doc.setFont("helvetica", "bold");
    doc.text(invoice.client_name, 15, y + 6);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    if (invoice.client_address) {
        const addressLines = doc.splitTextToSize(invoice.client_address, 80);
        doc.text(addressLines, 15, y + 12);
    }
    if (invoice.client_email) {
        doc.text(invoice.client_email, 15, y + 12 + (invoice.client_address ? 10 : 0));
    }
    if (invoice.client_gstin) {
        doc.text(`GSTIN: ${invoice.client_gstin}`, 15, y + 12 + (invoice.client_address ? 10 : 0) + (invoice.client_email ? 6 : 0));
    }

    // Dates
    doc.setFontSize(10);
    doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
    doc.text("ISSUE DATE", 140, y);
    doc.text("DUE DATE", 140, y + 15);

    doc.setFontSize(11);
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    doc.setFont("helvetica", "bold");
    doc.text(format(new Date(invoice.issue_date), "MMM dd, yyyy"), 195, y, { align: "right" });
    doc.text(format(new Date(invoice.due_date), "MMM dd, yyyy"), 195, y + 15, { align: "right" });

    // Items Table
    autoTable(doc, {
        startY: y + 40,
        head: [["Description", "Quantity", "Price", "Total"]],
        body: invoice.items.map((item) => [
            item.description,
            item.quantity,
            `Rs. ${item.unit_price.toLocaleString()}`,
            `Rs. ${item.total.toLocaleString()}`,
        ]),
        theme: "grid",
        headStyles: {
            fillColor: [79, 70, 229],
            textColor: 255,
            halign: "left",
            fontStyle: "bold",
        },
        styles: {
            fontSize: 10,
            cellPadding: 6,
            textColor: [51, 65, 85],
        },
        columnStyles: {
            0: { cellWidth: 90 }, // Description
            1: { cellWidth: 30, halign: "center" }, // Qty
            2: { cellWidth: 35, halign: "right" }, // Price
            3: { cellWidth: 35, halign: "right", fontStyle: "bold" }, // Total
        },
    });

    // Totals Section
    const finalY = (doc as any).lastAutoTable.finalY + 10;
    const rightColX = 140;
    const valX = 195;

    doc.setFontSize(10);
    doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
    doc.text("Subtotal", rightColX, finalY);
    doc.text(`Rs. ${invoice.subtotal.toLocaleString()}`, valX, finalY, { align: "right" });

    // CGST + SGST Split
    const halfTaxRate = invoice.tax_rate / 2;
    const halfTaxAmount = invoice.tax_amount / 2;

    doc.text(`CGST (${halfTaxRate}%)`, rightColX, finalY + 7);
    doc.text(`Rs. ${halfTaxAmount.toLocaleString()}`, valX, finalY + 7, { align: "right" });

    doc.text(`SGST (${halfTaxRate}%)`, rightColX, finalY + 14);
    doc.text(`Rs. ${halfTaxAmount.toLocaleString()}`, valX, finalY + 14, { align: "right" });

    // Divider
    doc.setDrawColor(226, 232, 240);
    doc.line(rightColX, finalY + 19, 195, finalY + 19);

    // Total
    doc.setFontSize(14);
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2]);
    doc.setFont("helvetica", "bold");
    doc.text("Total", rightColX, finalY + 27);
    doc.text(`Rs. ${invoice.total_amount.toLocaleString()}`, valX, finalY + 27, { align: "right" });

    // Footer / Notes
    if (invoice.notes) {
        const pageHeight = doc.internal.pageSize.height;
        doc.setFontSize(9);
        doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
        doc.setFont("helvetica", "italic");
        doc.text("Notes:", 15, pageHeight - 30);
        const splitNotes = doc.splitTextToSize(invoice.notes, 180);
        doc.text(splitNotes, 15, pageHeight - 25);
    }

    // Footer Branding
    const pageHeight = doc.internal.pageSize.height;
    doc.setFillColor(colors.light[0], colors.light[1], colors.light[2]);
    doc.rect(0, pageHeight - 15, 210, 15, "F");

    doc.setFontSize(8);
    doc.setTextColor(colors.secondary[0], colors.secondary[1], colors.secondary[2]);
    doc.setFont("helvetica", "normal");
    doc.text("Generated by ChemStock Pro", 105, pageHeight - 8, { align: "center" });

    // Save the PDF
    doc.save(`Invoice_${invoice.invoice_number}.pdf`);
};
