import "@fontsource-variable/inter";
import "./style.css";
import {
  createIcons,
  LayoutDashboard,
  ChartSpline,
  Users,
  UserMinus,
  ShoppingBasket,
  Database,
  Download,
  CalendarDays,
  ShoppingBag,
  Wallet,
  CreditCard,
  ArrowUpRight,
  Menu,
  X,
} from "lucide";
import { init, use, graphic } from "echarts/core";
import { LineChart, PieChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
use([LineChart, PieChart, GridComponent, TooltipComponent, SVGRenderer]);
const $ = (q) => document.querySelector(q),
  icon = (name) => '<i data-lucide="' + name + '"></i>';
const pages = [
  "Ringkasan",
  "Prediksi penjualan",
  "Segmen pelanggan",
  "Risiko churn",
  "Keranjang belanja",
  "Tentang data",
];
const ids = ["overview", "forecast", "segments", "churn", "basket", "data"];
const colors = ["#405ef5", "#12b69c", "#9667ee", "#f4a33b", "#a7b7cc"];
const num = (v, d = 0) =>
    v.toLocaleString("id-ID", { maximumFractionDigits: d }),
  cash = (v) => "R$ " + num(v),
  pct = (v) => num(100 * v, 2) + "%",
  sum = (a) => a.reduce((x, y) => x + y, 0);
const date = (i, y = false) =>
  new Date(Date.parse(D.end) + i * 86400000).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: y ? "numeric" : undefined,
    timeZone: "UTC",
  });
let D,
  n = 90,
  m = 0,
  charts = [],
  csv = [],
  page = 0;
const metrics = ["Penjualan", "Pesanan", "Pembeli unik", "Rata-rata pesanan"];
const dot = (i) => `<i class="dot" style="background:${colors[i]}"></i>`;
const title = (a, b = "") => `<div class="row"><h2>${a}</h2>${b}</div>`;
const note = (s) => `<p>${s}</p>`;
const table = (head, rows) =>
  `<div class="scroll"><table><thead><tr>${head.map((x) => "<th>" + x + "</th>").join("")}</tr></thead><tbody>${rows.map((r) => "<tr>" + r.map((x) => "<td>" + x + "</td>").join("") + "</tr>").join("")}</tbody></table></div>`;
const stats = (rows) =>
  '<div class="stats">' +
  rows
    .map(([a, b]) => `<article>${a}<strong>${b}</strong></article>`)
    .join("") +
  "</div>";
function plot(id, opts) {
  let c = init($("#" + id), null, { renderer: "svg" });
  c.setOption({
    animationDuration: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0
      : 450,
    textStyle: { fontFamily: "Inter Variable" },
    tooltip: { confine: true, trigger: "axis" },
    ...opts,
  });
  charts.push(c);
}
window.onresize = () => charts.forEach((c) => c.resize());
function line(labels, sets, money) {
  plot("line", {
    grid: { left: 52, right: 20, top: 24, bottom: 36 },
    tooltip: {
      trigger: "axis",
      confine: true,
      valueFormatter: (x) =>
        typeof x === "number" ? (money ? cash(x) : num(x)) : "–",
    },
    xAxis: {
      type: "category",
      data: labels,
      boundaryGap: false,
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: { color: "#65728b", hideOverlap: true, margin: 15 },
    },
    yAxis: {
      type: "value",
      splitNumber: 4,
      axisLabel: {
        color: "#65728b",
        formatter: (x) => (x >= 1000 ? num(x / 1000, 1) + "k" : x),
      },
      splitLine: { lineStyle: { type: "dashed", color: "#e2e8f1" } },
    },
    series: sets.map(([name, data, color, dash], i) => ({
      name,
      data,
      type: "line",
      smooth: 0.28,
      showSymbol: false,
      itemStyle: { color },
      lineStyle: { width: dash ? 2 : 3, type: dash ? "dashed" : "solid" },
      areaStyle: i
        ? undefined
        : {
            color: new graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "#456aff55" },
              { offset: 1, color: "#456aff00" },
            ]),
          },
    })),
  });
}
function spark(a, i) {
  let min = Math.min(...a),
    range = Math.max(...a) - min || 1;
  return `<svg viewBox="0 0 90 35" aria-hidden="true"><polyline points="${a.map((x, j) => (j * 89) / (a.length - 1) + "," + (32 - (29 * (x - min)) / range)).join(" ")}" fill="none" stroke="${colors[i]}" stroke-width="2.3" stroke-linejoin="round"/></svg>`;
}
function overview() {
  let { now, prev, cats, states } = D.periods[n];
  let rows = D.daily.slice(-n),
    prior = D.daily.slice(-2 * n, -n);
  csv = [
    ["Tanggal", ...metrics],
    ...rows.map((r, i) => [date(i - n + 1, true), ...r]),
  ];
  let top = Object.entries(cats).slice(0, 4);
  top.push(["Lainnya", now[0] - sum(top.map((x) => x[1]))]);
  const trend = (arr, i) =>
    arr.map((_, j) => {
      let a = arr.slice(Math.max(0, j - 6), j + 1);
      return sum(a.map((r) => r[i])) / a.length;
    });
  const rank = (label, data) =>
    `<article>${title(label)}${Object.entries(data)
      .slice(0, 5)
      .map(
        ([k, v], i) =>
          `<div class="rank"><span>${k}</span><div><b style="width:${(v / Object.values(data)[0]) * 100}%"></b></div>${cash(v)}</div>`,
      )
      .join("")}</article>`;
  $("#content").innerHTML = `<div class="kpis">${now
    .map((v, i) => {
      let d = v / prev[i] - 1;
      return `<button class="kpi" data-m="${i}" aria-pressed="${m === i}" style="--c:${colors[i]}"><span><b>${icon(["wallet", "shopping-bag", "users", "credit-card"][i])}</b>${metrics[i]}</span><strong>${i === 0 || i === 3 ? cash(v) : num(v)}</strong><div class="row"><em class="${d < 0 ? "down" : ""}">${d < 0 ? "↘" : "↗"} ${pct(Math.abs(d))}</em>${spark(
        trend(rows, i).filter((_, j) => j % Math.ceil(n / 18) === 0),
        i,
      )}</div></button>`;
    })
    .join("")}</div>
<div class="split"><article>${title("Tren " + metrics[m].toLowerCase(), '<select aria-label="Tampilan tren" id="smooth"><option>Rerata 7 hari</option><option>Harian</option></select>')}<div class="legend">${dot(0)}Periode ini <i class="dash"></i>Sebelumnya</div><div id="line"></div></article>
<article>${title("Porsi penjualan")}<div class="ring"><div id="pie"></div><div><strong>${Object.keys(cats).length}</strong>Kategori</div></div>${top.map(([k, v], i) => `<div class="part">${dot(i)}${k}<b>${pct(v / now[0])}</b></div>`).join("")}</article></div>
<div class="split equal">${rank("Kategori terlaris · BRL", cats)}${rank("Negara bagian · BRL", states)}</div>`;
  function draw() {
    const vals = (a) =>
      $("#smooth").selectedIndex ? a.map((r) => r[m]) : trend(a, m);
    line(
      rows.map((_, i) => date(i - n + 1)),
      [
        [metrics[m], vals(rows), colors[0]],
        ["Sebelumnya", vals(prior), "#97a7c0", true],
      ],
      m === 0 || m === 3,
    );
  }
  draw();
  $("#smooth").onchange = () => {
    charts.shift().dispose();
    draw();
    charts.unshift(charts.pop());
  };
  plot("pie", {
    tooltip: { trigger: "item", confine: true, valueFormatter: cash },
    color: colors,
    series: [
      {
        type: "pie",
        radius: ["70%", "92%"],
        label: { show: false },
        itemStyle: { borderColor: "white", borderWidth: 3, borderRadius: 5 },
        data: top.map(([name, value]) => ({ name, value })),
      },
    ],
  });
  document.querySelectorAll(".kpi").forEach(
    (el) =>
      (el.onclick = () => {
        m = +el.dataset.m;
        render();
        document.querySelectorAll(".kpi")[m].focus({ preventScroll: true });
      }),
  );
}
function forecast() {
  let f = D.forecast;
  csv = [
    ["Tanggal", "Prediksi", "Batas bawah", "Batas atas"],
    ...f.map((r, i) => [date(i + 1, true), ...r.map((v) => num(v, 2))]),
  ];
  $("#content").innerHTML =
    stats([
      ["Proyeksi 30 hari", cash(sum(f.map((r) => r[0])))],
      ["WAPE Prophet", num(D.wape, 1) + "%"],
      ["WAPE pola mingguan", num(D.baseline, 1) + "%"],
    ]) +
    `<article>${title("Proyeksi harian · BRL")}<div class="legend">${dot(0)}Aktual ${dot(2)}Prophet</div><div id="line"></div> ${note("Uji pada 30 hari terakhir membandingkan Prophet dengan pengulangan tujuh hari sebelumnya. WAPE yang lebih kecil berarti galat total lebih rendah. Hasil satu periode belum menjamin kinerja berikutnya.")}</article><article>${title("Rentang prediksi 80% · BRL")}${table(csv[0], csv.slice(1))}</article>`;
  let actual = D.daily.slice(-30).map((r) => r[0]);
  line(
    Array.from({ length: 60 }, (_, i) => date(i - 29)),
    [
      ["Aktual", actual, colors[0]],
      [
        "Prediksi",
        [...Array(29).fill(null), actual.at(-1), ...f.map((r) => r[0])],
        colors[2],
        true,
      ],
    ],
    true,
  );
}
function groups(churn) {
  let s = D.segments,
    v = D.validation;
  let rows = s.map((g, i) => [
    g.label,
    ...(churn
      ? [
          num(g.active),
          g.active ? pct(g.risk) : "—",
          g.active ? pct(1 - g.risk) : "—",
        ]
      : [num(g.n), num(g.r, 1), num(g.f, 2), cash(g.m)]),
  ]);
  csv = [
    churn
      ? ["Segmen", "Aktif", "Risiko churn", "Beli ulang"]
      : [
          "Segmen",
          "Pembeli",
          "Hari sejak transaksi",
          "Pesanan",
          "Belanja rata-rata",
        ],
    ...rows,
  ];
  $("#content").innerHTML =
    stats(
      churn
        ? [
            ["Aktif 90 hari", num(sum(s.map((g) => g.active)))],
            ["Risiko rata-rata", pct(D.risk)],
            ["ROC AUC", num(v.auc, 3)],
          ]
        : [
            ["Pelanggan unik", num(sum(s.map((g) => g.n)))],
            ["Kelompok K-Means", "4"],
            ["Pesanan", num(D.orders)],
          ],
    ) +
    `<article>${title(churn ? "Peluang tidak kembali dalam 90 hari" : "Komposisi pelanggan")} ${note(churn ? "XGBoost memperkirakan peluang tidak memesan lagi untuk pembeli yang bertransaksi dalam 90 hari terakhir. Segmen tanpa pembeli aktif tidak diberi skor." : "Setiap pelanggan dikelompokkan berdasarkan waktu sejak pembelian terakhir, frekuensi pesanan, dan total belanja. Tabel menampilkan rata-rata tiap kelompok.")}
${s.map((g, i) => `<div class="rank"><span>${g.label}</span><div><b style="background:${colors[i]};width:${100 * (churn ? g.risk : g.n / sum(s.map((x) => x.n)))}%"></b></div>${churn ? (g.active ? pct(g.risk) : "—") : num(g.n)}</div>`).join("")}</article>
<article>${title(churn ? "Validasi dan estimasi per segmen" : "Profil RFM")}${table(csv[0], rows)}
${churn ? note(`Pada ${num(v.n)} pelanggan validasi, ${pct(v.rate)} membeli lagi. Average precision model untuk pembelian ulang mencapai ${pct(v.ap)}. Karena pembelian berulang jarang, gunakan skor ini sebagai eksplorasi kelompok, bukan keputusan individual.`) : ""}</article>`;
}
function basket() {
  $("#content").innerHTML =
    `<article>${title("Sering dibeli bersama", '<select id="order" aria-label="Urutkan"><option>Terbanyak</option><option>Lift tertinggi</option></select>')} ${note(`Apriori menghitung pasangan dalam satu pesanan. Produk ditandai kode anonim dengan minimum lima pesanan bersama. Dukungan dihitung dari ${num(D.orders)} pesanan. Lift di atas 1 berarti pasangan muncul lebih sering daripada jika keduanya independen.`)}<select id="level" aria-label="Tingkat analisis"><option>Produk</option><option>Kategori</option></select> <input id="find" type="search" placeholder="Cari kategori…" aria-label="Cari kategori"><div id="results"></div></article>`;
  function show() {
    const group = $("#level").value;
    let a = (group === "Produk" ? D.products : D.pairs).filter((x) =>
      x
        .slice(0, 2)
        .join(" ")
        .toLowerCase()
        .includes($("#find").value.trim().toLowerCase()),
    );
    if ($("#order").selectedIndex) a.sort((x, y) => y[6] - x[6]);
    csv = [
      [
        group + " A",
        group + " B",
        "Pesanan",
        "Dukungan",
        "B jika A",
        "A jika B",
        "Lift",
      ],
      ...a.map(([x, y, c, s, u, v, l]) => [
        x,
        y,
        c,
        pct(s),
        pct(u),
        pct(v),
        num(l, 2),
      ]),
    ];
    $("#results").innerHTML = a.length
      ? table(csv[0], csv.slice(1))
      : note("Tidak ada kategori yang cocok.");
  }
  $("#level").onchange = show;
  $("#order").onchange = show;
  $("#find").oninput = show;
  show();
}
function about() {
  $("#content").innerHTML =
    `<article>${title("Olist · Brasil")}${note(`${num(D.orders)} pesanan berstatus delivered dari ${D.start} sampai ${D.end}. Penjualan menggunakan harga barang dalam real Brasil (BRL) berdasarkan tanggal pemesanan, tanpa ongkir. Batas tanggal menghindari ekor data yang jarang. Status akhir pengiriman dapat menimbulkan bias di akhir periode.`)}
${title("Cara membaca angka")}${note("Ringkasan membandingkan periode terpilih dengan periode sebelumnya yang sama panjang. Pembeli unik dihitung per periode. Grafik memakai nilai harian, dengan jendela rata-rata hingga tujuh hari. Kode dua huruf menunjukkan negara bagian Brasil.")}
${title("Model dan batasan")}${note("Prophet memodelkan tren dan pola mingguan. K-Means memakai RFM yang ditransformasi log dan distandardisasi. XGBoost dilatih pada 1 Februari 2018 dan diuji pada 15 Mei 2018 dengan horizon 90 hari. Apriori kategori menggunakan dukungan minimum 0,015%. Pasangan dengan sedikit transaksi perlu diuji lagi sebelum dijadikan bundel.")}
<a href="https://github.com/rrasa/cartwise">Buka kode analisis ↗</a></article>`;
}
function render() {
  charts.forEach((c) => c.dispose());
  charts = [];
  page = Math.max(0, ids.indexOf(location.hash.slice(1)));
  document.title = pages[page] + " • Cartwise";
  $("nav").innerHTML = pages
    .map(
      (name, i) =>
        `${i === 0 ? "<small>WORKSPACE</small>" : i === 1 ? "<small>ANALISIS</small>" : i === 5 ? "<small>REFERENSI</small>" : ""}<a href="#${ids[i]}" class="${page === i ? "active" : ""}">${icon(["layout-dashboard", "chart-spline", "users", "user-minus", "shopping-basket", "database"][i])}${name}</a>`,
    )
    .join("");
  $("header").innerHTML =
    `<button id="menu" aria-label="Menu">${icon("menu")}</button><b>Cartwise</b><span> / </span> Analytics <div class="status">Olist Brasil · BRL</div>`;
  $("#page").innerHTML =
    `<div class="heading"><div><h1>${pages[page]}</h1>${page === 0 ? date(1 - n) + " – " + date(0, true) + " · vs " + n + " hari sebelumnya" : page === 1 ? date(1) + " – " + date(30, true) : "Data hingga " + date(0, true)}</div><div class="actions">${!page ? `<label>${icon("calendar-days")}<select aria-label="Periode" id="period">${[30, 90, 180].map((i) => `<option value="${i}" ${n === i ? "selected" : ""}>${i} hari</option>`).join("")}</select></label>` : ""}${page !== 5 ? '<button id="export">' + icon("download") + "Ekspor CSV</button>" : ""}</div></div><div id="content"></div>`;
  [overview, forecast, () => groups(false), () => groups(true), basket, about][
    page
  ]();
  createIcons({
    icons: {
      LayoutDashboard,
      ChartSpline,
      Users,
      UserMinus,
      ShoppingBasket,
      Database,
      Download,
      CalendarDays,
      ShoppingBag,
      Wallet,
      CreditCard,
      ArrowUpRight,
      Menu,
      X,
    },
  });
  $("#menu").onclick = () => document.body.classList.toggle("open");
  if (!page)
    $("#period").onchange = (e) => {
      n = +e.target.value;
      render();
    };
  if ($("#export"))
    $("#export").onclick = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob(
          [
            "\ufeff" +
              csv
                .map((r) => r.map((v) => '"' + v + '"').join(";"))
                .join("\r\n"),
          ],
          { type: "text/csv" },
        ),
      );
      a.download = "cartwise-" + ids[page] + ".csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
}
document.onclick = (e) => {
  if (!e.target.closest("#menu")) document.body.classList.remove("open");
};
document.onkeydown = (e) => {
  if (e.key === "Escape") document.body.classList.remove("open");
};
fetch("/report.json")
  .then((r) => r.json())
  .then((data) => {
    D = data;
    D.segments.sort((a, b) => b.n - a.n);
    D.segments.forEach(
      (g, i) =>
        (g.label = [
          "Belanja tinggi",
          "Belanja hemat",
          "Pembeli baru",
          "Pembeli berulang",
        ][i]),
    );
    window.onhashchange = () => {
      render();
      window.scrollTo(0, 0);
    };
    render();
  })
  .catch((e) => {
    console.error(e);
    $("#page").textContent = "Analisis gagal dimuat. Silakan muat ulang.";
  });
