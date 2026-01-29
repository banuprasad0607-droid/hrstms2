import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { format } from "date-fns";

export const generateOfferLetterPDF = (offer: any) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;

    // -- Header --
    doc.setFontSize(22);
    doc.setTextColor(40);
    doc.text("OFFER LETTER", pageWidth / 2, 20, { align: "center" });

    doc.setFontSize(10);
    doc.setTextColor(100);
    const companyName = "RStock Tracker Pvt Ltd"; // Mock company name
    doc.text(companyName, pageWidth / 2, 28, { align: "center" });

    // -- Date & Ref --
    doc.setTextColor(0);
    doc.setFontSize(11);
    const today = format(new Date(), "MMMM dd, yyyy");
    doc.text(`Date: ${today}`, 14, 40);
    doc.text(`Ref: ${offer.offer_letter_number || "HR/OFF/2026/001"}`, 14, 46);

    // -- Candidate Details --
    doc.text(`To,`, 14, 56);
    doc.setFont("helvetica", "bold");
    doc.text(`${offer.candidate_name}`, 14, 62);
    doc.setFont("helvetica", "normal");
    doc.text(`${offer.address || "Address Not Provided"}`, 14, 68);
    doc.text(`Email: ${offer.email}`, 14, 74);
    doc.text(`Phone: ${offer.phone}`, 14, 80);

    // -- Subject --
    doc.setFont("helvetica", "bold");
    doc.text(`Subject: Offer of Employment`, 14, 95);
    doc.line(14, 96, 70, 96); // Underline

    // -- Main Body --
    doc.setFont("helvetica", "normal");
    const bodyY = 105;
    const joiningDate = offer.joining_date ? format(new Date(offer.joining_date), "MMMM dd, yyyy") : "TBD";

    const text = `Dear ${offer.candidate_name},

We are pleased to offer you the position of "${offer.designation}" in the "${offer.department}" department at ${companyName}. We were impressed with your skills and experience and believe you will be a valuable asset to our team.

Your date of joining will be on or before ${joiningDate}. You will be reporting to ${offer.reporting_manager || "the Head of Department"}.

Your annual Cost to Company (CTC) will be INR ${offer.salary_details?.ctc_annual?.toLocaleString() || "0"}. The detailed salary breakup is annexed to this letter.`;

    doc.text(text, 14, bodyY, { maxWidth: 180, align: "justify" });

    // -- Terms Table --
    let finalY = 160;

    autoTable(doc, {
        startY: 160,
        head: [["Key Terms", "Details"]],
        body: [
            ["Designation", offer.designation],
            ["Department", offer.department],
            ["Employment Type", offer.employment_type],
            ["Work Location", offer.work_location || "Head Office"],
            ["Probation Period", offer.terms_conditions?.probation_period || "N/A"],
            ["Notice Period", offer.terms_conditions?.notice_period || "N/A"],
            ["Working Hours", offer.terms_conditions?.working_hours || "Standard"],
        ],
        theme: 'grid',
        headStyles: { fillColor: [63, 81, 181] },
    });

    // Calculate Y position after the first table
    finalY = (doc as any).lastAutoTable.finalY + 15;

    // -- Salary Table --
    doc.text("Salary Breakup (Monthly)", 14, finalY);

    const salary = offer.salary_details || {};
    autoTable(doc, {
        startY: finalY + 5,
        head: [["Component", "Amount (INR)"]],
        body: [
            ["Basic Salary", salary.basic?.toLocaleString() || "0"],
            ["HRA", salary.hra?.toLocaleString() || "0"],
            ["Allowances", salary.allowances?.toLocaleString() || "0"],
            ["PF (Employer Contrib)", salary.pf?.toLocaleString() || "0"],
            ["ESI", salary.esi?.toLocaleString() || "0"],
            ["Bonus/Variable", salary.bonus?.toLocaleString() || "0"],
            ["Total Monthly Gross", ((salary.basic || 0) + (salary.hra || 0) + (salary.allowances || 0)).toLocaleString()],
        ],
        theme: 'striped',
        headStyles: { fillColor: [40, 40, 40] },
    });

    finalY = (doc as any).lastAutoTable.finalY + 20;

    // -- Closing --
    if (finalY > 250) {
        doc.addPage();
        finalY = 20;
    }

    doc.text("We look forward to welcoming you to the family.", 14, finalY);
    doc.text("Sincerely,", 14, finalY + 15);
    doc.setFont("helvetica", "bold");
    doc.text("HR Department", 14, finalY + 25);
    doc.text(companyName, 14, finalY + 30);

    // -- Save --
    doc.save(`Offer_Letter_${offer.candidate_name.replace(/\s+/g, "_")}.pdf`);
};
