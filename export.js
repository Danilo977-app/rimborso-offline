function euro(n) {
    return (Math.round(n * 100) / 100).toFixed(2);
  }
  
  async function buildExcel(expenses, month) {
    const rows = expenses
      .sort((a,b) => a.date.localeCompare(b.date))
      .map(e => ({
        "Data": e.date,
        "Ragione Sociale": e.vendor,
        "Descrizione": e.description || "",      // ✅ la scrivi quando inserisci la spesa
        "Categoria": e.category,
        "Aliquota IVA": e.vatRate,
        "Imponibile (€)": Number(e.taxable || 0)
      }));
  
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Riepilogo");
  
    const total = expenses.reduce((s,e)=> s + Number(e.taxable||0), 0);
    const totalVitto = expenses.filter(e=>e.category==="VITTO").reduce((s,e)=> s + Number(e.taxable||0), 0);
    const totalCarb = expenses.filter(e=>e.category==="CARBURANTE").reduce((s,e)=> s + Number(e.taxable||0), 0);
  
    const ws2 = XLSX.utils.aoa_to_sheet([
      ["Mese", month],
      ["Totale imponibile", total],
      ["Totale vitto/alloggio", totalVitto],
      ["Totale carburante", totalCarb],
    ]);
    XLSX.utils.book_append_sheet(wb, ws2, "Totali");
  
    const buf = XLSX.write(wb, { bookType:"xlsx", type:"array" });
    return new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  
  async function buildZip(expenses, month, excelBlob) {
    const zip = new JSZip();
    const folder = zip.folder(`${month}`);
  
    folder.file(`Riepilogo_${month}.xlsx`, excelBlob);
  
    const vitto = folder.folder("vitto_alloggio");
    const carb = folder.folder("carburante");
    const pos = folder.folder("pos");
    const pdf = folder.folder("pdf");
  
    for (const e of expenses) {
      for (const a of (e.attachments || [])) {
        const safeVendor = (e.vendor || "SENZA_NOME").replace(/[^\w\-]+/g, "_").slice(0,40);
        const baseName = `${e.date}_${safeVendor}_${e.category}_${euro(Number(e.taxable||0))}`;
  
        const ext = a.name?.split(".").pop()?.toLowerCase() || (a.type === "application/pdf" ? "pdf" : "jpg");
        const fileName = `${baseName}_${a.kind}.${ext}`;
  
        if (a.kind === "POS") pos.file(fileName, a.blob);
        else if (a.type === "application/pdf") pdf.file(fileName, a.blob);
        else if (e.category === "CARBURANTE") carb.file(fileName, a.blob);
        else vitto.file(fileName, a.blob);
      }
    }
  
    return zip.generateAsync({ type: "blob" });
  }
  
  async function shareFile(blob, filename) {
    const file = new File([blob], filename, { type: blob.type || "application/zip" });
  
    // iPhone: condivisione diretta se supportata
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: filename,
        text: "Pacchetto rimborso spese"
      });
      return;
    }
  
    // fallback: download
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
  