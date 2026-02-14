if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js");
  }
  
  const $ = (id) => document.getElementById(id);
  
  function monthFromDate(yyyy_mm_dd) {
    return yyyy_mm_dd.slice(0,7);
  }
  
  function classifyAttachment(file) {
    const n = (file.name || "").toLowerCase();
    if (n.includes("pos")) return "POS";
    if (file.type === "application/pdf") return "PDF";
    return "RICEVUTA";
  }
  
  function setDefaults() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth()+1).padStart(2,"0");
    const dd = String(today.getDate()).padStart(2,"0");
    $("date").value = `${yyyy}-${mm}-${dd}`;
    $("month").value = `${yyyy}-${mm}`;
  }
  setDefaults();
  
  $("saveBtn").addEventListener("click", async () => {
    const date = $("date").value;
    const vendor = $("vendor").value.trim();
    const description = $("description").value.trim(); // ✅ descrizione salvata per riga
    const category = $("category").value;
    const vatRate = $("vatRate").value;
    const taxable = Number($("taxable").value);
  
    if (!date || !vendor || !taxable) {
      alert("Compila almeno Data, Ragione Sociale e Imponibile.");
      return;
    }
  
    const files = Array.from($("files").files || []);
    const attachments = [];
    for (const f of files) {
      attachments.push({
        name: f.name,
        type: f.type,
        kind: classifyAttachment(f),
        blob: f
      });
    }
  
    const expense = {
      id: uuid(),
      date,
      month: monthFromDate(date),
      vendor,
      description,
      category,
      vatRate,
      taxable,
      attachments,
      createdAt: new Date().toISOString()
    };
  
    await saveExpense(expense);
    alert("Salvata ✅");
  
    $("vendor").value = "";
    $("description").value = "";
    $("taxable").value = "";
    $("files").value = "";
  });
  
  $("loadBtn").addEventListener("click", async () => {
    const month = $("month").value;
    if (!month) return alert("Seleziona un mese.");
  
    const expenses = await getExpensesByMonth(month);
    renderList(expenses);
  });
  
  $("exportBtn").addEventListener("click", async () => {
    const month = $("month").value;
    if (!month) return alert("Seleziona un mese.");
  
    const expenses = await getExpensesByMonth(month);
    if (!expenses.length) return alert("Nessuna spesa in questo mese.");
  
    const excelBlob = await buildExcel(expenses, month);
    const zipBlob = await buildZip(expenses, month, excelBlob);
  
    await shareFile(zipBlob, `Rimborso_${month}.zip`);
  });
  
  function renderList(expenses) {
    const ul = $("list");
    ul.innerHTML = "";
  
    const total = expenses.reduce((s,e)=> s + Number(e.taxable||0), 0);
    const totalV = expenses.filter(e=>e.category==="VITTO").reduce((s,e)=> s + Number(e.taxable||0), 0);
    const totalC = expenses.filter(e=>e.category==="CARBURANTE").reduce((s,e)=> s + Number(e.taxable||0), 0);
  
    $("summary").innerHTML = `
      <div><b>Totale imponibile:</b> € ${total.toFixed(2)}</div>
      <div><b>Vitto/Alloggio:</b> € ${totalV.toFixed(2)} | <b>Carburante:</b> € ${totalC.toFixed(2)}</div>
      <div><b>Righe:</b> ${expenses.length}</div>
    `;
  
    for (const e of expenses.sort((a,b)=>a.date.localeCompare(b.date))) {
      const li = document.createElement("li");
      li.style.marginBottom = "10px";
      li.innerHTML = `
        <b>${e.date}</b> — ${e.vendor} — ${e.category} — € ${Number(e.taxable||0).toFixed(2)}
        <br><small>${(e.description || "")}</small>
        <br><small>Allegati: ${(e.attachments||[]).length}</small>
        <br><button data-del="${e.id}">Elimina</button>
      `;
      ul.appendChild(li);
    }
  
    ul.querySelectorAll("button[data-del]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-del");
        await deleteExpense(id);
        const month = $("month").value;
        const expenses2 = await getExpensesByMonth(month);
        renderList(expenses2);
      });
    });
  }
  