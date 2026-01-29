import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

type SalaryComponents = {
    basic: number;
    hra: number;
    allowances: Record<string, number>;
    deductions: Record<string, number>;
};

type PayslipData = {
    id: string;
    month: string;
    year: number;
    net_amount: number;
    salary_snapshot: SalaryComponents;
    profiles: {
        full_name: string;
        department?: string;
        email?: string;
    };
};

export const generatePayslipPDF = (payslip: PayslipData) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;

    // Header
    doc.setFontSize(22);
    doc.setTextColor(40, 40, 40);
    doc.text("RStock Tracker", pageWidth / 2, 20, { align: "center" });

    doc.setFontSize(14);
    doc.setTextColor(100, 100, 100);
    doc.text("Payslip / Salary Statement", pageWidth / 2, 28, { align: "center" });

    doc.setFontSize(12);
    doc.text(`Period: ${payslip.month} ${payslip.year}`, pageWidth / 2, 35, { align: "center" });

    // Employee Details Box
    doc.setDrawColor(200, 200, 200);
    doc.setFillColor(250, 250, 250);
    doc.rect(14, 45, pageWidth - 28, 35, "FD");

    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);

    // Left Column
    doc.setFont("helvetica", "bold");
    doc.text("Employee Name:", 20, 55);
    doc.setFont("helvetica", "normal");
    doc.text(payslip.profiles.full_name, 60, 55);

    doc.setFont("helvetica", "bold");
    doc.text("Department:", 20, 62);
    doc.setFont("helvetica", "normal");
    doc.text(payslip.profiles.department || "N/A", 60, 62);

    // Right Column
    doc.setFont("helvetica", "bold");
    doc.text("Payslip ID:", 110, 55);
    doc.setFont("helvetica", "normal");
    doc.text(payslip.id.slice(0, 8).toUpperCase(), 140, 55);

    doc.setFont("helvetica", "bold");
    doc.text("Generated On:", 110, 62);
    doc.setFont("helvetica", "normal");
    doc.text(new Date().toLocaleDateString(), 140, 62);

    // Earnings Table
    const earnings = [
        ["Basic Salary", `Rs. ${payslip.salary_snapshot.basic.toLocaleString()}`],
        ["House Rent Allowance", `Rs. ${payslip.salary_snapshot.hra.toLocaleString()}`],
        ...Object.entries(payslip.salary_snapshot.allowances || {}).map(([key, val]) => [
            key,
            `Rs. ${Number(val).toLocaleString()}`
        ])
    ];

    // Calculate Gross
    const totalEarnings =
        payslip.salary_snapshot.basic +
        payslip.salary_snapshot.hra +
        Object.values(payslip.salary_snapshot.allowances || {}).reduce((a, b) => Number(a) + Number(b), 0);

    earnings.push(["", ""]); // Spacer
    earnings.push(["Total Earnings", `Rs. ${totalEarnings.toLocaleString()}`]);

    // Deductions
    const deductions = Object.entries(payslip.salary_snapshot.deductions || {}).map(([key, val]) => [
        key,
        `Rs. ${Number(val).toLocaleString()}`
    ]);

    const totalDeductions = Object.values(payslip.salary_snapshot.deductions || {}).reduce((a, b) => Number(a) + Number(b), 0);

    if (deductions.length === 0) {
        deductions.push(["None", "Rs. 0"]);
    }
    deductions.push(["", ""]); // Spacer
    deductions.push(["Total Deductions", `Rs. ${totalDeductions.toLocaleString()}`]);

    // Combined Table
    autoTable(doc, {
        startY: 90,
        head: [["Earnings", "Amount", "Deductions", "Amount"]],
        theme: 'grid',
        headStyles: { fillColor: [63, 81, 181], textColor: 255 },
        styles: { fontSize: 10, cellPadding: 5 },
        columnStyles: {
            0: { cellWidth: 50 },
            1: { cellWidth: 40, halign: 'right' },
            2: { cellWidth: 50 },
            3: { cellWidth: 40, halign: 'right' },
        },
        body: formatRowsForTwoColumns(earnings, deductions),
    });

    // Net Pay
    const finalY = (doc as any).lastAutoTable.finalY + 10;

    doc.setFillColor(240, 240, 240);
    doc.rect(140, finalY, 55, 15, "F");

    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "bold");
    doc.text("Net Payable", 145, finalY + 6);

    doc.setFontSize(14);
    doc.setTextColor(0, 100, 0);
    doc.text(`Rs. ${payslip.net_amount.toLocaleString()}`, 145, finalY + 12);

    // Footer
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text("This is a computer-generated document.", pageWidth / 2, 280, { align: "center" });

    doc.save(`Payslip_${payslip.profiles.full_name.replace(/\s+/g, '_')}_${payslip.month}_${payslip.year}.pdf`);
};

// Helper: Align two lists side-by-side for the table
function formatRowsForTwoColumns(leftList: string[][], rightList: string[][]) {
    const rows = [];
    const maxLen = Math.max(leftList.length, rightList.length);

    for (let i = 0; i < maxLen; i++) {
        const left = leftList[i] || ["", ""];
        const right = rightList[i] || ["", ""];

        // Highlight totals rows
        const isTotalRow = left[0].includes("Total") || right[0].includes("Total");

        // We can pass simple array string[], or styles if needed, but for simplicity here we just pass raw strings.
        // AutoTable handles styles via didParseCell if we needed complex logic, but simple layout is fine.
        rows.push([...left, ...right]);
    }
    return rows;
}
