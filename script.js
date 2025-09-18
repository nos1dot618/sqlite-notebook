let db = null;
let SQL = null;
let cellCounter = 1; // Track cell numbering

initSqlJs({ locateFile: file => `./${file}` })
  .then(sql => { SQL = sql; });

document.getElementById('dbFile').addEventListener('change', async e => {
  const file = e.target.files[0];
  const buffer = await file.arrayBuffer();
  db = new SQL.Database(new Uint8Array(buffer));
  alert("Database loaded!");
});

// Preset SQL queries
const presetQueries = {
  "List all tables": "SELECT name FROM sqlite_master WHERE type='table';",
  "Show schema of a table": "SELECT sql FROM sqlite_master WHERE type='table' AND name='your_table_name';",
  "Count rows in a table": "SELECT COUNT(*) FROM your_table_name;",
  "Show first 10 rows": "SELECT * FROM your_table_name LIMIT 10;",
  "List indexes": "SELECT name FROM sqlite_master WHERE type='index';"
};

function addCell() {
  const div = document.createElement("div");
  div.className = "cell";

  // Preset dropdown options
  let presetOptions = `<option value="">-- Presets --</option>`;
  for (const [name, query] of Object.entries(presetQueries)) {
    presetOptions += `<option value="${query}">${name}</option>`;
  }

  div.innerHTML = `
    <div class="cell-toolbar">
      <span class="cell-number">In [${cellCounter}]:</span>
      <select onchange="applyPreset(this)">
        ${presetOptions}
      </select>
      <button onclick="runCell(this)">Run ▶</button>
      <button onclick="deleteCell(this)">Delete ✖</button>
      <button onclick="downloadCSV(this)">Download CSV ⬇</button>
    </div>
    <textarea placeholder="Write your SQL here..."></textarea>
    <div class="result"></div>
  `;

  document.getElementById("cells").appendChild(div);
  cellCounter++;
}

// Apply preset query into textarea
function applyPreset(select) {
  const cell = select.closest('.cell');
  const textarea = cell.querySelector('textarea');
  textarea.value = select.value;
  select.selectedIndex = 0; // reset dropdown
}

function runCell(btn) {
  const cell = btn.closest('.cell');
  const sql = cell.querySelector("textarea").value;
  const resultDiv = cell.querySelector(".result");
  if (!db) {
    resultDiv.innerHTML = "<span style='color:red'>No DB loaded!</span>";
    return;
  }
  try {
    const res = db.exec(sql);
    if (res.length === 0) {
      resultDiv.innerHTML = "No result";
      return;
    }
    const cols = res[0].columns;
    const rows = res[0].values.slice(0, 50);
    let html = "<table><tr>" + cols.map(c => `<th>${c}</th>`).join("") + "</tr>";
    rows.forEach(r => {
      html += "<tr>" + r.map(v => `<td>${v}</td>`).join("") + "</tr>";
    });
    html += "</table>";
    resultDiv.innerHTML = html;
  } catch (err) {
    resultDiv.innerHTML = `<span style="color:red">Error: ${err.message}</span>`;
  }
}

function deleteCell(btn) {
  const cell = btn.closest('.cell');
  cell.remove();
}

function downloadCSV(btn) {
  const cell = btn.closest('.cell');
  const resultDiv = cell.querySelector(".result");
  const table = resultDiv.querySelector("table");
  if (!table) {
    alert("No result to download!");
    return;
  }

  let csv = [];
  const rows = table.querySelectorAll("tr");
  rows.forEach(row => {
    const cols = row.querySelectorAll("th, td");
    const rowData = [];
    cols.forEach(col => {
      let data = col.textContent.replace(/"/g, '""');
      rowData.push(`"${data}"`);
    });
    csv.push(rowData.join(","));
  });

  const blob = new Blob([csv.join("\n")], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "query_result.csv";
  a.click();
  URL.revokeObjectURL(url);
}
