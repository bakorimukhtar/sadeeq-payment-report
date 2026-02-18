// pages/api/export.js
const XLSX = require("xlsx");

async function fetchJsonPage({ csrftoken, sessionid, startDate, endDate, offset, limit }) {
  const url = new URL("https://revenue.katsinastate.gov.ng/reports/payments_data_table/");

  // DataTables params
  url.searchParams.set("sEcho", "1");
  url.searchParams.set("iColumns", "9");
  url.searchParams.set("iDisplayStart", String(offset));
  url.searchParams.set("iDisplayLength", String(limit));
  url.searchParams.set("iSortingCols", "1");
  url.searchParams.set("iSortCol_0", "0");
  url.searchParams.set("sSortDir_0", "desc");
  url.searchParams.set("sSearch", "");
  url.searchParams.set("bRegex", "false");

  // Filters
  url.searchParams.set("start-date", startDate);
  url.searchParams.set("end-date", endDate);
  url.searchParams.set("revenue-head", "");
  url.searchParams.set("invoice-number", "");
  url.searchParams.set("taxpayer-name", "");
  url.searchParams.set("phone-number", "");

  const res = await fetch(url.toString(), {
    headers: {
      "Accept": "application/json, text/javascript, */*; q=0.01",
      "Referer": "https://revenue.katsinastate.gov.ng/reports/",
      "X-CSRFToken": csrftoken,
      "Cookie": `csrftoken=${csrftoken}; sessionid=${sessionid}`,
      "User-Agent": "Mozilla/5.0",
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Upstream HTTP ${res.status}: ${text.slice(0, 250)}`);
  }

  return await res.json();
}

function safeNumber(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      res.status(405).send("Method not allowed");
      return;
    }

    const { csrftoken, sessionid, startDate, endDate } = req.body || {};
    if (!csrftoken || !sessionid || !startDate || !endDate) {
      res.status(400).send("Missing csrftoken/sessionid/startDate/endDate");
      return;
    }

    const COLUMNS = [
      "payment_date",
      "payment_reference",
      "invoice_number",
      "agency_name",
      "revenue_head",
      "taxpayer_name",
      "phone",
      "payment_amount",
      "tin",
    ];

    // Auto-try safe batch sizes (no UI needed)
    const batches = [1000, 500, 200, 100];

    let first = null;
    let batchUsed = null;
    let lastErr = null;

    for (const b of batches) {
      try {
        first = await fetchJsonPage({
          csrftoken,
          sessionid,
          startDate,
          endDate,
          offset: 0,
          limit: b,
        });
        batchUsed = b;
        break;
      } catch (e) {
        lastErr = e;
      }
    }

    if (!first) throw lastErr || new Error("Failed to fetch first page");

    const total = Number(first.iTotalDisplayRecords ?? first.iTotalRecords ?? 0);
    const rows = [...(first.aaData ?? [])];

    for (let offset = batchUsed; offset < total; offset += batchUsed) {
      const data = await fetchJsonPage({
        csrftoken,
        sessionid,
        startDate,
        endDate,
        offset,
        limit: batchUsed,
      });
      rows.push(...(data.aaData ?? []));
      await new Promise((r) => setTimeout(r, 150)); // be polite
    }

    // Convert array rows -> object rows for Excel
    const dataObjects = rows.map((r) => ({
      payment_date: r[0],                 // keep as text; Excel will display fine
      payment_reference: r[1],
      invoice_number: r[2],
      agency_name: r[3],
      revenue_head: r[4],
      taxpayer_name: r[5],
      phone: r[6],
      payment_amount: safeNumber(r[7]),   // numeric if possible
      tin: r[8],
    }));

    // Build workbook
    const ws = XLSX.utils.json_to_sheet(dataObjects, { header: COLUMNS });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Payments");

    // Optional: set column widths (nice-to-have)
    ws["!cols"] = [
      { wch: 22 }, // payment_date
      { wch: 30 }, // payment_reference
      { wch: 18 }, // invoice_number
      { wch: 28 }, // agency_name
      { wch: 35 }, // revenue_head
      { wch: 35 }, // taxpayer_name
      { wch: 16 }, // phone
      { wch: 14 }, // payment_amount
      { wch: 16 }, // tin
    ];

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    // Return XLSX
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="payments_${startDate}_to_${endDate}.xlsx"`
    );
    res.status(200).send(buffer);
  } catch (e) {
    res.status(500).send(String(e.message || e));
  }
}
