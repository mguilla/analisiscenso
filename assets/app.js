/* ============================================================
   Catamarca en números · Censo 2022
   Navegación, gráficos (Chart.js) y pequeños detalles de UI
   ============================================================ */

(() => {
  "use strict";

  const DATA = window.CENSO;
  if (!DATA) return;

  /* ----------------------------- Formato ----------------------------- */

  const nf = new Intl.NumberFormat("es-AR");
  const nf1 = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const nfCompact = new Intl.NumberFormat("es-AR", {
    notation: "compact",
    maximumFractionDigits: 1,
  });

  const fmt = (n) => nf.format(n);
  const pct = (n) => `${nf2.format(n)}%`;
  const compact = (n) => nfCompact.format(n);

  const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (char) => {
      const map = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };
      return map[char];
    });

  /* ----------------------------- Chart.js base ----------------------------- */

  const hasCharts = typeof window.Chart !== "undefined";
  const fontFamily = getComputedStyle(document.body).fontFamily;

  if (hasCharts) {
    Chart.defaults.font.family = fontFamily;
    Chart.defaults.font.size = 12;
    Chart.defaults.color = "#5b7690";
    Chart.defaults.borderColor = "rgba(220, 235, 247, 0.9)";
    Chart.defaults.plugins.tooltip.backgroundColor = "rgba(10, 37, 59, 0.92)";
    Chart.defaults.plugins.tooltip.titleFont = { weight: "700", size: 12 };
    Chart.defaults.plugins.tooltip.bodyFont = { size: 12 };
    Chart.defaults.plugins.tooltip.padding = 10;
    Chart.defaults.plugins.tooltip.cornerRadius = 9;
    Chart.defaults.plugins.tooltip.boxPadding = 4;
  }

  const palette = [
    "#0ea5e9", "#0284c7", "#38bdf8", "#7dd3fc", "#0369a1", "#0891b2",
    "#06b6d4", "#22d3ee", "#14b8a6", "#2dd4bf", "#3b82f6", "#6366f1",
    "#8b5cf6", "#a855f7", "#d946ef", "#ec4899", "#f43f5e", "#f97316",
    "#f59e0b", "#eab308", "#84cc16", "#22c55e", "#10b981", "#64748b",
  ];

  const provinceColors = DATA.provincias.map(
    (_, index) => palette[index % palette.length]
  );

  /* Plugin: texto centrado en las donas */
  const centerTextPlugin = {
    id: "centerText",
    afterDraw(chart) {
      const opts = chart.options.plugins.centerText;
      if (!opts) return;

      const { ctx, chartArea } = chart;
      const x = (chartArea.left + chartArea.right) / 2;
      const y = (chartArea.top + chartArea.bottom) / 2;
      const size = Math.min(30, Math.max(18, chart.height * 0.072));

      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.fillStyle = "#0f2438";
      ctx.font = `800 ${size}px ${fontFamily}`;
      ctx.fillText(opts.title, x, y - size * 0.42);

      ctx.fillStyle = "#5b7690";
      ctx.font = `600 ${Math.max(10, size * 0.42)}px ${fontFamily}`;
      ctx.fillText(opts.subtitle, x, y + size * 0.62);
      ctx.restore();
    },
  };

  /* Plugin: etiquetas de valor al final de las barras horizontales */
  const valueLabelPlugin = {
    id: "valueLabels",
    afterDatasetsDraw(chart) {
      const opts = chart.options.plugins.valueLabels;
      if (!opts || !opts.display) return;

      const { ctx } = chart;
      const meta = chart.getDatasetMeta(0);
      if (!meta || !meta.data) return;

      ctx.save();
      ctx.font = `700 11px ${fontFamily}`;
      ctx.fillStyle = "#33506b";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";

      meta.data.forEach((bar, index) => {
        const value = chart.data.datasets[0].data[index];
        if (typeof value !== "number") return;
        ctx.fillText(fmt(value), bar.x + 8, bar.y);
      });
      ctx.restore();
    },
  };

  const charts = {};

  /* ----------------------------- Navegación ----------------------------- */

  const sections = Array.from(document.querySelectorAll("[data-section]"));
  const navItems = Array.from(document.querySelectorAll(".nav-item"));
  const sectionIds = sections.map((section) => section.id);

  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("backdrop");
  const menuBtn = document.getElementById("menuBtn");

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  function openMenu() {
    if (!sidebar) return;
    sidebar.classList.add("open");
    if (backdrop) backdrop.hidden = false;
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-open");
  }

  function closeMenu() {
    if (!sidebar) return;
    sidebar.classList.remove("open");
    if (backdrop) backdrop.hidden = true;
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
  }

  function showSection(id, updateHash = true) {
    const target = sectionIds.includes(id) ? id : "portada";

    sections.forEach((section) => {
      section.hidden = section.id !== target;
    });

    navItems.forEach((item) => {
      const active = item.dataset.target === target;
      item.classList.toggle("is-active", active);
      if (active) {
        item.setAttribute("aria-current", "page");
      } else {
        item.removeAttribute("aria-current");
      }
    });

    if (updateHash) {
      history.replaceState(null, "", `#${target}`);
    }

    closeMenu();

    if (target !== "portada") {
      ensureCharts(target);
    }

    const visible = document.getElementById(target);
    if (visible) {
      visible.classList.remove("is-entering");
      void visible.offsetWidth;
      visible.classList.add("is-entering");
    }

    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-target]");
    if (trigger) {
      event.preventDefault();
      showSection(trigger.dataset.target);
      return;
    }

    const closer = event.target.closest("[data-close-menu]");
    if (closer) {
      closeMenu();
    }
  });

  if (menuBtn) {
    menuBtn.addEventListener("click", () => {
      if (sidebar && sidebar.classList.contains("open")) {
        closeMenu();
      } else {
        openMenu();
      }
    });
  }

  if (backdrop) backdrop.addEventListener("click", closeMenu);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 1080) closeMenu();
    Object.values(charts).forEach((chart) => chart && chart.resize());
  });

  window.addEventListener("hashchange", () => {
    showSection(location.hash.replace("#", ""), false);
  });

  /* ----------------------------- Gráficos ----------------------------- */

  function ensureCharts(id) {
    if (!hasCharts) return;

    if (id === "pais") {
      requestAnimationFrame(() => {
        if (!charts.pais) charts.pais = createProvinceChart();
        if (charts.pais) charts.pais.resize();
      });
      return;
    }

    if (id === "edad") {
      requestAnimationFrame(() => {
        if (!charts.genero) createGenderChart();
        if (!charts.edades) createAgeBarChart();
        if (charts.genero) charts.genero.resize();
        if (charts.edades) charts.edades.resize();
      });
      return;
    }

    if (id === "deptos") {
      requestAnimationFrame(() => {
        if (!charts.deptos) charts.deptos = createDepartmentChart();
        if (charts.deptos) charts.deptos.resize();
      });
    }
  }

  function createProvinceChart() {
    const canvas = document.getElementById("chartPais");
    if (!canvas) return null;

    const total = DATA.argentina.poblacion;

    return new Chart(canvas.getContext("2d"), {
      type: "doughnut",
      data: {
        labels: DATA.provincias.map((province) => province.nombre),
        datasets: [
          {
            data: DATA.provincias.map((province) => province.poblacion),
            offset: DATA.provincias.map((province) =>
              province.nombre === "Catamarca" ? 9 : 0
            ),
            backgroundColor: provinceColors,
            borderColor: "#ffffff",
            borderWidth: 2,
            hoverBorderColor: "#ffffff",
            hoverOffset: 7,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "62%",
        layout: { padding: 8 },
        plugins: {
          legend: { display: false },
          centerText: {
            title: fmt(total),
            subtitle: "habitantes del país",
          },
          tooltip: {
            callbacks: {
              title: (items) => items[0].label,
              label: (context) => ` ${fmt(context.parsed)} habitantes`,
              footer: (items) =>
                `${pct(DATA.provincias[items[0].dataIndex].porcentaje)} del país`,
            },
          },
        },
        plugins: [centerTextPlugin],
      },
    });
  }

  function buildProvinceLegend() {
    const container = document.getElementById("legendPais");
    if (!container) return;

    const fragment = document.createDocumentFragment();

    DATA.provincias.forEach((province, index) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "legend-item";
      item.dataset.index = String(index);
      if (province.nombre === "Catamarca") {
        item.classList.add("is-catamarca");
      }
      item.setAttribute("aria-pressed", "true");
      item.innerHTML = `
        <span class="legend-dot" style="background:${provinceColors[index]}"></span>
        <span class="legend-name">${escapeHtml(province.nombre)}</span>
        <span class="legend-pop">${fmt(province.poblacion)}</span>
        <span class="legend-pct">${pct(province.porcentaje)}</span>
      `;

      item.addEventListener("click", () => {
        const chart = charts.pais;
        if (!chart) return;
        const visible = chart.getDataVisibility(index);
        chart.toggleDataVisibility(index);
        chart.update();
        item.classList.toggle("is-off", visible);
        item.setAttribute("aria-pressed", visible ? "false" : "true");
      });

      fragment.appendChild(item);
    });

    container.appendChild(fragment);
  }

  function createGenderChart() {
    const canvas = document.getElementById("chartGenero");
    if (!canvas) return;

    const women = DATA.catamarca.mujeres;
    const men = DATA.catamarca.varones;
    const total = DATA.catamarca.poblacion;
    const womenPct = (women / total) * 100;
    const menPct = (men / total) * 100;

    const chart = new Chart(canvas.getContext("2d"), {
      type: "doughnut",
      data: {
        labels: ["Mujeres", "Varones"],
        datasets: [
          {
            data: [women, men],
            backgroundColor: ["#ec4899", "#0ea5e9"],
            borderColor: "#ffffff",
            borderWidth: 3,
            hoverOffset: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "66%",
        layout: { padding: 8 },
        plugins: {
          legend: { display: false },
          centerText: {
            title: fmt(total),
            subtitle: "habitantes de Catamarca",
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const value = context.parsed;
                const share = context.dataIndex === 0 ? womenPct : menPct;
                return ` ${fmt(value)} habitantes · ${nf2.format(share)}%`;
              },
            },
          },
        },
        plugins: [centerTextPlugin],
      },
    });

    charts.genero = chart;

    const legend = document.getElementById("legendGenero");
    if (!legend) return;

    const items = [
      { label: "Mujeres", value: women, share: womenPct, color: "#ec4899" },
      { label: "Varones", value: men, share: menPct, color: "#0ea5e9" },
    ];

    items.forEach((entry, index) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "legend-item";
      item.setAttribute("aria-pressed", "true");
      item.innerHTML = `
        <span class="legend-dot" style="background:${entry.color}"></span>
        <span class="legend-name">${entry.label}</span>
        <span class="legend-pct">${pct(entry.share)}</span>
        <span class="legend-pop">${fmt(entry.value)}</span>
      `;
      item.addEventListener("click", () => {
        const visible = chart.getDataVisibility(index);
        chart.toggleDataVisibility(index);
        chart.update();
        item.classList.toggle("is-off", visible);
        item.setAttribute("aria-pressed", visible ? "false" : "true");
      });
      legend.appendChild(item);
    });
  }

  function createAgeBarChart() {
    const canvas = document.getElementById("chartEdades");
    if (!canvas) return;

    const labels = DATA.edades.map((row) => row.grupo);
    const women = DATA.edades.map((row) => row.mujeres);
    const men = DATA.edades.map((row) => row.varones);

    const chart = new Chart(canvas.getContext("2d"), {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Mujeres",
            data: women,
            backgroundColor: "#ec4899",
            hoverBackgroundColor: "#db2777",
            borderRadius: 5,
            borderSkipped: false,
            barPercentage: 0.82,
            categoryPercentage: 0.7,
          },
          {
            label: "Varones",
            data: men,
            backgroundColor: "#0ea5e9",
            hoverBackgroundColor: "#0284c7",
            borderRadius: 5,
            borderSkipped: false,
            barPercentage: 0.82,
            categoryPercentage: 0.7,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: "rgba(220, 235, 247, 0.75)" },
            border: { display: false },
            ticks: {
              callback: (value) => compact(value),
              font: { size: 10 },
            },
          },
          y: {
            grid: { display: false },
            border: { color: "#dcebf7" },
            ticks: {
              autoSkip: false,
              font: { size: 10, weight: "600" },
              color: "#33506b",
            },
          },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) =>
                ` ${context.dataset.label}: ${fmt(context.parsed.x)}`,
              footer: (items) => {
                const total = items.reduce((acc, item) => acc + item.parsed.x, 0);
                return `Total del grupo: ${fmt(total)}`;
              },
            },
          },
        },
      },
    });

    charts.edades = chart;
  }

  function createDepartmentChart() {
    const canvas = document.getElementById("chartDeptos");
    if (!canvas) return null;

    const departments = DATA.departamentos;
    const max = departments[0] ? departments[0].poblacion : 1;

    const colors = departments.map((department) => {
      if (department.nombre === "Capital") return "#0369a1";
      const ratio = department.poblacion / max;
      const alpha = 0.42 + ratio * 0.5;
      return `rgba(14, 165, 233, ${alpha.toFixed(3)})`;
    });

    const chart = new Chart(canvas.getContext("2d"), {
      type: "bar",
      data: {
        labels: departments.map((department) => department.nombre),
        datasets: [
          {
            data: departments.map((department) => department.poblacion),
            backgroundColor: colors,
            hoverBackgroundColor: "#0ea5e9",
            borderRadius: 6,
            borderSkipped: false,
            barPercentage: 0.78,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { right: 66, top: 4, bottom: 4 } },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: "rgba(220, 235, 247, 0.75)" },
            border: { display: false },
            ticks: {
              callback: (value) => compact(value),
              font: { size: 10 },
            },
          },
          y: {
            grid: { display: false },
            border: { color: "#dcebf7" },
            ticks: {
              font: { size: 11, weight: "600" },
              color: "#33506b",
            },
          },
        },
        plugins: {
          legend: { display: false },
          valueLabels: { display: true },
          tooltip: {
            callbacks: {
              label: (context) => ` ${fmt(context.parsed.x)} habitantes`,
              footer: (items) =>
                `${pct(departments[items[0].dataIndex].porcentaje)} de la provincia`,
            },
          },
        },
        plugins: [valueLabelPlugin],
      },
    });

    charts.deptos = chart;
    return chart;
  }

  /* ----------------------------- Tabla y contadores ----------------------------- */

  function buildDepartmentTable() {
    const tbody = document.getElementById("tablaDeptos");
    if (!tbody) return;

    const fragment = document.createDocumentFragment();

    DATA.departamentos.forEach((department) => {
      const row = document.createElement("tr");
      if (department.nombre === "Capital") {
        row.className = "is-highlight";
      }
      row.innerHTML = `
        <td>${escapeHtml(department.nombre)}</td>
        <td class="num">${fmt(department.poblacion)}</td>
        <td class="num">${pct(department.porcentaje)}</td>
      `;
      fragment.appendChild(row);
    });

    tbody.appendChild(fragment);
  }

  function animateCounter(element) {
    const target = Number.parseFloat(element.dataset.count);
    if (!Number.isFinite(target)) return;

    const decimals = Number.parseInt(element.dataset.decimals || "0", 10);
    const suffix = element.dataset.suffix || "";
    const formatter = new Intl.NumberFormat("es-AR", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });

    if (prefersReducedMotion) {
      element.textContent = formatter.format(target) + suffix;
      return;
    }

    const duration = 1100;
    const start = performance.now();

    function frame(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent =
        formatter.format(target * eased) + suffix;
      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        element.textContent = formatter.format(target) + suffix;
      }
    }

    requestAnimationFrame(frame);
  }

  /* ----------------------------- Arranque ----------------------------- */

  function init() {
    buildProvinceLegend();
    buildDepartmentTable();

    document.querySelectorAll(".kpi-value[data-count]").forEach(animateCounter);

    const initial = location.hash.replace("#", "") || "portada";
    showSection(initial, false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
