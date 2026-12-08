
import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { jsPDF } from "jspdf";

async function saveAndShare(data, filename, mimeType) {
  const result = await Filesystem.writeFile({
    path: filename,
    data,
    directory: Directory.Cache,
    encoding: mimeType === "text/csv" ? Encoding.UTF8 : undefined
  });

  await Share.share({
    title: filename,
    text: "MyPocket Report",
    url: result.uri,
    dialogTitle: "Save or Share"
  });
}

window.MyPocketExport = {
  async exportCSV(transactions) {
    const rows = [
      ["Date", "Name", "Type", "Category", "Amount"]
    ];

    transactions.forEach(x => {
      rows.push([
        x.date, x.note, x.type, x.category, x.amount
      ]);
    });

    const csv = "\uFEFF" + rows.map(row =>
      row.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")
    ).join("\r\n");

    await saveAndShare(
      csv,
      "MyPocket-Transactions.csv",
      "text/csv"
    );
  },

  async exportPDF(transactions, month, summary, categories) {
    const doc = new jsPDF();

    let y = 18;

    doc.setFontSize(20);
    doc.text("MyPocket", 14, y);

    y += 9;
    doc.setFontSize(11);
    doc.text("MOHD MUZAMMIL", 14, y);

    y += 10;
    doc.setFontSize(14);
    doc.text("Monthly Report: " + month, 14, y);

    y += 12;
    doc.setFontSize(11);

    [
      "Income: INR " + summary.income,
      "Expenses: INR " + summary.expense,
      "Savings: INR " + summary.saving,
      "Balance: INR " +
        (summary.income - summary.expense - summary.saving)
    ].forEach(line => {
      doc.text(line, 14, y);
      y += 8;
    });

    y += 5;
    doc.setFontSize(13);
    doc.text("Category-wise Expenses", 14, y);

    y += 8;
    doc.setFontSize(10);

    categories.forEach(([name, amount]) => {
      if (y > 275) {
        doc.addPage();
        y = 18;
      }
      doc.text(String(name) + ": INR " + amount, 14, y);
      y += 7;
    });

    y += 8;
    doc.setFontSize(13);
    doc.text("Transaction History", 14, y);

    y += 9;
    doc.setFontSize(9);

    transactions.forEach(x => {
      if (y > 275) {
        doc.addPage();
        y = 18;
      }

      const line = [
        x.date,
        x.note,
        x.category,
        x.type,
        "INR " + x.amount
      ].join(" | ");

      const lines = doc.splitTextToSize(line, 180);
      doc.text(lines, 14, y);
      y += lines.length * 5 + 3;
    });

    const pdfData = doc.output("datauristring").split(",")[1];

    await saveAndShare(
      pdfData,
      "MyPocket-" + month + ".pdf",
      "application/pdf"
    );
  }
};

