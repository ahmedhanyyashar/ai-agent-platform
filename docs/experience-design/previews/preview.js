// Preview chrome: theme from ?theme=dark or the system, the icon sprite, and the app shell around each state.
;(() => {
  const q = new URLSearchParams(location.search)
  const dark = q.get("theme")
    ? q.get("theme") === "dark"
    : matchMedia("(prefers-color-scheme: dark)").matches
  document.documentElement.dataset.theme = dark
    ? "dark"
    : "light"

  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    agent:
      '<rect x="4" y="7" width="16" height="13" rx="3"/><path d="M12 3v4"/><circle cx="9" cy="13" r="1"/><circle cx="15" cy="13" r="1"/><path d="M9.5 17h5"/>',
    runs: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    apps: '<path d="M9 2v6M15 2v6"/><path d="M6 8h12v4a6 6 0 0 1-12 0z"/><path d="M12 18v4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    ok: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    bad: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/>',
    warn: '<path d="M10.3 3.9 2.6 17.3A2 2 0 0 0 4.3 20.3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17v.01"/>',
    clock:
      '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    play: '<path d="m7 4 13 8-13 8z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    right: '<path d="m9 6 6 6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    left: '<path d="m15 6-6 6 6 6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.7A8 8 0 1 1 21 12z"/>',
    search:
      '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    refresh:
      '<path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 12A9 9 0 0 1 18.5 5.7L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    ext: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    spark:
      '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17v.01"/>',
    out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    shield:
      '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    inbox:
      '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>',
    git: '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="8" r="2.5"/><path d="M6 8.5v7M18 10.5c0 4-6 3-10.5 6"/>',
    hash: '<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
    book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a3 3 0 0 0-3 3"/><path d="M20 4v14h-7"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    gauge:
      '<path d="M12 14l4-4"/><path d="M3.3 19a10 10 0 1 1 17.4 0"/>',
  }
  const sprite = Object.entries(P)
    .map(
      ([k, v]) =>
        `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`
    )
    .join("")
  document.body.insertAdjacentHTML(
    "afterbegin",
    `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${sprite}</svg>`
  )
  window.ic = (n, c = "") =>
    `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`
  document.querySelectorAll("i[data-i]").forEach((el) => {
    el.outerHTML = ic(el.dataset.i, el.className)
  })

  const cur = document.body.dataset.nav || ""
  const navs = [
    ["home", "Home", "home", "dashboard.html"],
    ["agents", "Agents", "agent", "agents-list.html"],
    ["runs", "Runs", "runs", "runs-list.html"],
    ["apps", "Apps", "apps", "apps.html"],
  ]
  const bell = (n) =>
    `<a class="btn quiet sm icon bell" href="notifications.html" title="Notifications" aria-label="Notifications, ${n} new">${ic("bell")}${n ? `<span class="count">${n}</span>` : ""}</a>`
  const usage = (u) =>
    `<div class="usage-line xs"><div class="row between"><span class="muted">${u[0]} of ${u[1]} runs this month</span></div><div class="meter${u[0] / u[1] >= 1 ? " bad" : u[0] / u[1] >= 0.8 ? " warn" : ""}"><i style="width:${Math.min(100, (100 * u[0]) / u[1])}%"></i></div></div>`
  const shell = (inner, s) => {
    const n = Number(s.dataset.bell ?? 2)
    const u = (s.dataset.usage || "34/100")
      .split("/")
      .map(Number)
    return `<div class="app">
<aside class="side" aria-label="Main">
  <div class="brand"><span class="mark"><span class="logo">${ic("spark", "sm")}</span><span class="wm">Agent Platform</span></span>${bell(n)}</div>
  <a class="btn create" href="create-agent.html" title="Create agent">${ic("plus")}<span class="lbl">Create agent</span></a>
  <nav class="nav">${navs.map(([k, l, i, h]) => `<a href="${h}" title="${l}"${k === cur ? ' aria-current="page"' : ""}>${ic(i)}<span class="lbl">${l}</span></a>`).join("")}</nav>
  <div class="side-foot">${usage(u)}<a class="account-btn" href="plan-and-account.html"><span class="avatar">MI</span><span class="who"><span style="display:block;font-weight:500">Mira Ilić</span><span class="xs muted">Free plan</span></span></a></div>
</aside>
<header class="topbar"><span class="mark"><span class="logo">${ic("spark", "sm")}</span>Agent Platform</span><span class="row">${bell(n)}<a href="plan-and-account.html" class="avatar" aria-label="Account">MI</a></span></header>
<main class="main"><div class="inner">${inner}</div></main>
<nav class="bottombar" aria-label="Main">${navs
      .slice(0, 2)
      .map(
        ([k, l, i, h]) =>
          `<a href="${h}"${k === cur ? ' aria-current="page"' : ""}>${ic(i)}${l}</a>`
      )
      .join(
        ""
      )}<a class="mid" href="create-agent.html" aria-label="Create agent"><span class="c">${ic("plus")}</span>Create</a>${navs
      .slice(2)
      .map(
        ([k, l, i, h]) =>
          `<a href="${h}"${k === cur ? ' aria-current="page"' : ""}>${ic(i)}${l}</a>`
      )
      .join("")}</nav>
</div>`
  }
  document.querySelectorAll("section.st").forEach((s) => {
    const band = `<div class="pv-state">State: ${s.dataset.state}</div>`
    if (s.dataset.shell !== "none")
      s.innerHTML = shell(s.innerHTML, s)
    s.insertAdjacentHTML("beforebegin", band)
  })
  const t = dark ? "light" : "dark"
  const u = new URL(location.href)
  u.searchParams.set("theme", t)
  document.body.insertAdjacentHTML(
    "afterbegin",
    `<div class="pv-bar" role="note"><a href="index.html">All previews</a><span>${document.title}</span><a href="${u.search}">Switch to ${t}</a><span style="margin-left:auto">Preview, not production code</span></div>`
  )
})()
