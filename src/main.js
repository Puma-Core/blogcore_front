import "./styles.css";

const API_ORIGIN = "https://admin-blog.pumacore.com";
const ABOUT_URL = "https://raw.githubusercontent.com/Puma-Core/BlogCore/refs/heads/main/ABOUT.md";
const LOGO_URL = "https://public-bucket.pumacore.com/blogcore/public/logo.png";
const PUMACORE_LOGO_URL = "https://avatars.githubusercontent.com/u/204806552?s=400&u=3514eee1d3d82f6704cddf7ab623cab65fcefa27&v=4";
const WELCOME_GIF_URL = "https://public-bucket.pumacore.com/blogcore/public/9427edffd50c4f89b96adf70843ba113.gif";
const WELCOME_LOGO_APPEAR_AT_MS = 3750;
const WELCOME_GIF_FADE_START_AT_MS = 3800;
const WELCOME_GIF_FADE_DURATION_MS = 200;
const API_REQUEST_ATTEMPTS = 3;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
const appUrl = (path) => `${basePath}${path}`;
// Request paths already include /api, so the default is only the deployment base path.
const apiBase = (import.meta.env.VITE_API_BASE_URL || basePath).replace(/\/$/, "");
const app = document.querySelector("#app");
const storageKey = "blogcore:recent-authors";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[character]);
}

function escapeAttribute(value) {
  return escapeHtml(value).replace(/'/g, "&#39;");
}

function initials(name) {
  return String(name || "?").split(" ").filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
}

function formatDate(value, options = { year: "numeric", month: "long" }) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-US", options);
}

async function getJson(path) {
  let status = 0;

  for (let attempt = 0; attempt < API_REQUEST_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(`${apiBase}${path}`, { headers: { Accept: "application/json" } });
      status = response.status;
      if (response.ok) return response.json();
    } catch {
      status = 0;
    }

    if (attempt < API_REQUEST_ATTEMPTS - 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 300 * (attempt + 1)));
    }
  }

  throw new Error(status === 404 ? "not_found" : "unavailable");
}

function getRecentSearches() {
  try {
    const items = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(items) ? items.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function addRecentSearch(username) {
  const value = username.trim();
  if (!value) return;
  localStorage.setItem(storageKey, JSON.stringify([value, ...getRecentSearches().filter((item) => item !== value)].slice(0, 8)));
}

function navigate(path) {
  history.pushState({}, "", appUrl(path));
  renderRoute();
}

function header() {
  const pathname = window.location.pathname;
  const route = pathname.startsWith(basePath) ? pathname.slice(basePath.length) || "/" : pathname;
  return `<header class="site-header"><div class="header-content"><a class="brand" href="${appUrl("/")}"><img src="${LOGO_URL}" alt="BlogCore" /><span>BlogCore</span></a><nav class="navigation" aria-label="Main navigation"><a href="${appUrl("/")}"${route === "/" ? ' aria-current="page"' : ""}>Authors</a><a href="${appUrl("/about")}"${route === "/about" ? ' aria-current="page"' : ""}>About</a></nav></div><hr /></header>`;
}

function footer() {
  return `<footer class="site-footer"><span>BlogCore</span><a href="https://github.com/Puma-Core" target="_blank" rel="noopener noreferrer">Powered by PumaCore <img src="${PUMACORE_LOGO_URL}" alt="PumaCore" /></a></footer>`;
}

function setPage(title, content) {
  document.title = title;
  app.innerHTML = `${header()}${content}${footer()}`;
}

function notice(title, message, link = "/", linkText = "Go home") {
  return `<main><section class="notice"><h1>${escapeHtml(title)}</h1><p class="muted">${escapeHtml(message)}</p><a class="button" href="${appUrl(link)}">${escapeHtml(linkText)}</a></section></main>`;
}

function authorAvatar(author, className = "avatar") {
  const name = author.fullname || `${author.first_name || ""} ${author.last_name || ""}`.trim();
  return author.photo_url
    ? `<img class="${className}" src="${escapeAttribute(author.photo_url)}" alt="${escapeAttribute(name)}" loading="lazy" />`
    : `<span class="${className}" aria-label="${escapeAttribute(name)}">${escapeHtml(initials(name))}</span>`;
}

function socialLinks(networks) {
  let value = networks;
  if (typeof value === "string") {
    try { value = JSON.parse(value); } catch { value = { Website: value }; }
  }
  const entries = Array.isArray(value)
    ? value.map((item) => {
        if (typeof item === "string") return ["Website", item];
        return [item?.name || item?.platform || "Website", item?.url || item?.link || item?.value];
      })
    : Object.entries(value || {});
  const links = entries.filter(([, url]) => typeof url === "string" && /^https?:\/\//i.test(url));
  if (!links.length) return "";
  return `<ul class="social-links" aria-label="Social networks">${links.map(([name, url]) => `<li><a href="${escapeAttribute(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(name)}</a></li>`).join("")}</ul>`;
}

function renderHome() {
  setPage("BlogCore - Find an author and read their posts", `<main class="home"><div id="welcome-animation" class="welcome-animation"><img class="welcome-logo" src="${LOGO_URL}" alt="BlogCore" /><img class="welcome-gif" src="${WELCOME_GIF_URL}" alt="BlogCore animation" /></div><h1>Read what authors publish.</h1><p class="lede">Type an author's public username to open their profile and browse every post they have written.</p><div class="home-directory"><form class="search-form" id="author-search"><div class="search-box"><input id="username" type="text" placeholder="Author username, e.g. jane-doe" aria-label="Author username" autocomplete="off" /><ul id="suggestions" class="suggestions" hidden></ul></div><button type="submit">Search</button></form><section class="recommendations" aria-labelledby="recommendations-title"><div class="recommendations-heading"><span id="recommendations-title" class="section-label">Recommendations</span><span class="username">[ 01 author ]</span></div><ul class="recommendation-list"><li><a href="${appUrl("/authors/fveronelli")}"><span class="recommendation-index">01</span><span><strong>Facundo Veronelli</strong><span class="username">/fveronelli</span></span><span class="recommendation-arrow" aria-hidden="true">&#8594;</span></a></li></ul></section></div></main>`);
  const animation = document.querySelector("#welcome-animation");
  const logo = animation.querySelector(".welcome-logo");
  const gif = animation.querySelector(".welcome-gif");
  const completeWelcomeAnimation = () => {
    window.setTimeout(() => {
      if (animation.isConnected) logo.classList.add("is-visible");
    }, WELCOME_LOGO_APPEAR_AT_MS);
    window.setTimeout(() => {
      if (animation.isConnected) gif.classList.add("is-fading");
      window.setTimeout(() => gif.remove(), WELCOME_GIF_FADE_DURATION_MS);
    }, WELCOME_GIF_FADE_START_AT_MS);
  };
  if (gif.complete) completeWelcomeAnimation();
  else gif.addEventListener("load", completeWelcomeAnimation, { once: true });
  const form = document.querySelector("#author-search");
  const input = document.querySelector("#username");
  const suggestions = document.querySelector("#suggestions");
  const updateSuggestions = () => {
    const query = input.value.trim().toLowerCase();
    const matches = getRecentSearches().filter((item) => item.toLowerCase().includes(query));
    suggestions.hidden = matches.length === 0;
    suggestions.innerHTML = matches.map((item) => `<li><button type="button" data-username="${escapeAttribute(item)}">/${escapeHtml(item)}</button></li>`).join("");
  };
  input.addEventListener("input", () => {
    input.value = input.value.toLowerCase();
    updateSuggestions();
  });
  input.addEventListener("focus", updateSuggestions);
  suggestions.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-username]");
    if (button) window.location.assign(appUrl(`/authors/${encodeURIComponent(button.dataset.username)}`));
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const username = input.value.trim().toLowerCase();
    if (username) window.location.assign(appUrl(`/authors/${encodeURIComponent(username)}`));
  });
}

const profileViews = { posts: "Posts", certificates: "Certificates" };
let activeProfile;

function institutionImageUrl(value) {
  if (typeof value !== "string" || !/^https?:\/\//i.test(value.trim())) return "";
  try { return new URL(value).href; } catch { return ""; }
}

function renderCertificate(certificate) {
  const { title, institution, institution_image, study_level, description, link } = certificate;
  const credentialUrl = typeof link === "string" && /^https?:\/\//i.test(link) ? link : "";
  const imageUrl = institutionImageUrl(institution_image);
  return `<li class="certificate">
    <span class="certificate-institution-mark" aria-hidden="true"><span>${escapeHtml(initials(institution))}</span>${imageUrl ? `<img class="certificate-institution-image" src="${escapeAttribute(imageUrl)}" alt="" width="48" height="48" hidden />` : ""}</span>
    <div><h3>${escapeHtml(title)}</h3>
      <p class="muted">${[institution, study_level].filter(Boolean).map(escapeHtml).join(" · ")}</p>
      ${description ? `<p class="certificate-description">${escapeHtml(description)}</p>` : ""}
      ${credentialUrl ? `<a href="${escapeAttribute(credentialUrl)}" target="_blank" rel="noopener noreferrer">View certificate <span class="sr-only">for ${escapeHtml(title)}</span></a>` : ""}
    </div>
  </li>`;
}

function createProfileView(section, authorPath, apiPath) {
  const nav = section.querySelector("nav");
  let currentView;

  function show(view) {
    if (currentView === view) return;
    currentView = view;
    for (const link of nav.querySelectorAll("a")) {
      if (link.dataset.view === view) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }

    const label = profileViews[view];
    const panel = document.createElement("section");
    panel.setAttribute("aria-label", label);
    section.querySelector(".profile-panel").replaceChildren(panel);
    const endpoint = `${apiPath}${view}/`;
    let items = [];
    let next;

    function renderResults() {
      if (!items.length) {
        panel.innerHTML = `<p class="muted" role="status">${view === "certificates" ? "No certificates yet." : "Content not found."}</p>`;
        return;
      }
      const list = view === "certificates" ? items.map(renderCertificate) : items.map((post) => `<li><a href="${appUrl(`${authorPath}/${encodeURIComponent(post.unique_name)}`)}"><span class="post-date">${escapeHtml(formatDate(post.created_at))}</span><h3>${escapeHtml(post.title)}</h3><p>${escapeHtml(post.content_preview)}</p></a></li>`);
      const count = view === "posts" ? `<p class="username profile-count">[ ${String(items.length).padStart(2, "0")} ${items.length === 1 ? "article" : "articles"} ]</p>` : "";
      panel.innerHTML = `${count}<ul class="${view === "posts" ? "post-list" : "certificate-list"}">${list.join("")}</ul>${next ? '<button class="load-more" data-load-view type="button">Load more +</button>' : ""}`;
    }

    async function load(button) {
      const more = Boolean(next);
      if (button) {
        button.disabled = true;
        button.textContent = "Loading...";
      } else {
        panel.innerHTML = `<p class="muted" role="status">Loading ${label.toLowerCase()}...</p>`;
      }
      try {
        const page = more ? new URL(next, API_ORIGIN).searchParams.get("page") : null;
        if (more && !page) throw new Error("invalid_page");
        const result = await getJson(`${endpoint}${page ? `?page=${encodeURIComponent(page)}` : ""}`);
        if (!panel.isConnected) return;
        items = [...items, ...(result.results || [])];
        next = result.next;
        renderResults();
      } catch {
        if (!panel.isConnected) return;
        if (more) {
          button.textContent = "Try again";
          button.disabled = false;
        } else {
          panel.innerHTML = `<p class="muted" role="status">Could not load ${label.toLowerCase()}.</p><button class="load-more" data-load-view type="button">Try again</button>`;
        }
      }
    }

    if (view === "certificates") {
      // Keep the initials in place until the logo is available. Image load does not bubble.
      panel.addEventListener("load", ({ target }) => {
        if (!target.matches(".certificate-institution-image")) return;
        target.previousElementSibling.hidden = true;
        target.hidden = false;
      }, true);
    }

    panel.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-load-view]");
      if (button && !button.disabled) load(button);
    });
    load();
  }

  nav.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-view]");
    if (!link) return;
    event.stopPropagation();
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link.href !== window.location.href) navigate(`${authorPath}${link.search}`);
  });
  return show;
}

async function renderAuthor(username, view) {
  const cached = activeProfile;
  if (cached?.username === username && cached.section.isConnected) {
    cached.show(view);
    return;
  }

  setPage("Author - BlogCore", `<main id="loading-author"><p class="muted">Loading author...</p></main>`);
  const loading = document.querySelector("#loading-author");
  const authorPath = `/authors/${encodeURIComponent(username)}`;
  const apiPath = `/api${authorPath}/`;
  try {
    const author = await getJson(apiPath);
    if (!loading.isConnected) return;
    addRecentSearch(author.public_username || username);
    const authorTitle = author.title || author.fullname;
    const tabs = Object.entries(profileViews).map(([value, label]) => `<a data-view="${value}" href="${appUrl(`${authorPath}?view=${value}`)}">${label}</a>`).join("");
    setPage(`${author.fullname || username} - BlogCore`, `<main><section><div class="profile">${authorAvatar(author)}<div><span class="section-label">Profile</span><div class="username">/${escapeHtml(author.public_username || username)}</div><div class="profile-name">${escapeHtml(author.fullname)}</div></div></div><h1>${escapeHtml(authorTitle)}</h1><p class="lede">${escapeHtml(author.short_description || author.subtitle || "")}</p>${socialLinks(author.social_networks)}${author.subtitle ? `<p class="username">${escapeHtml(author.subtitle)}</p>` : ""}</section><section id="profile-content"><nav class="profile-tabs" aria-label="Profile sections">${tabs}</nav><div class="profile-panel"></div></section></main>`);
    const section = document.querySelector("#profile-content");
    const show = createProfileView(section, authorPath, apiPath);
    activeProfile = { username, section, show };
    show(view);
  } catch (error) {
    if (!loading.isConnected) return;
    const missing = error.message === "not_found";
    setPage("Author - BlogCore", notice(missing ? "Author not found" : "Service unavailable", missing ? `No author matches the username "${username}".` : "We could not reach the blog service. Please try again later.", "/", "Search another author"));
  }
}

function renderMarkdown(markdown) {
  const inline = (text) => escapeHtml(text)
    .replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g, '<img src="$2" alt="$1" loading="lazy" referrerpolicy="no-referrer" />')
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  const lines = String(markdown || "").split("\n");
  const output = [];
  let inCode = false;
  for (const line of lines) {
    if (line.startsWith("```")) { output.push(inCode ? "</code></pre>" : "<pre><code>"); inCode = !inCode; continue; }
    if (inCode) { output.push(`${escapeHtml(line)}\n`); continue; }
    if (/^#{1,6} /.test(line)) { const level = line.match(/^#+/)[0].length; output.push(`<h${level}>${inline(line.slice(level + 1))}</h${level}>`); }
    else if (/^> /.test(line)) output.push(`<blockquote>${inline(line.slice(2))}</blockquote>`);
    else if (/^---+$/.test(line)) output.push("<hr />");
    else if (line.trim()) output.push(`<p>${inline(line)}</p>`);
  }
  return output.join("");
}

async function renderPost(username, uniqueName) {
  setPage("Post - BlogCore", `<main><p class="muted">Loading post...</p></main>`);
  try {
    const [post, author] = await Promise.all([getJson(`/api/authors/${encodeURIComponent(username)}/posts/${encodeURIComponent(uniqueName)}/`), getJson(`/api/authors/${encodeURIComponent(username)}/`).catch(() => null)]);
    const displayAuthor = author || { fullname: post.author_full_name };
    setPage(`${post.title} - BlogCore`, `<main><article class="article"><a class="back-link" href="${appUrl(`/authors/${encodeURIComponent(username)}`)}">&larr; ${escapeHtml(post.author_full_name)}</a><h1>${escapeHtml(post.title)}</h1><p class="muted">By ${escapeHtml(post.author_full_name)} · ${escapeHtml(formatDate(post.created_at, { year: "numeric", month: "long", day: "numeric" }))}</p><div class="article-content">${renderMarkdown(post.content)}</div><a class="author-footer" href="${appUrl(`/authors/${encodeURIComponent(username)}`)}">${authorAvatar(displayAuthor)}<span><span class="section-label">Posted by</span><strong>${escapeHtml(post.author_full_name)}</strong><span class="username">/${escapeHtml(post.public_username)} · ${escapeHtml(formatDate(post.created_at, { year: "numeric", month: "long", day: "numeric" }))}</span></span></a></article></main>`);
  } catch (error) {
    const missing = error.message === "not_found";
    setPage("Post - BlogCore", notice(missing ? "Content not found" : "Service unavailable", missing ? "This post does not exist or is no longer published." : "We could not reach the blog service. Please try again later.", `/authors/${encodeURIComponent(username)}`, "Back to the author"));
  }
}

async function renderAbout() {
  setPage("About - BlogCore", `<main><p class="muted">Loading...</p></main>`);
  try {
    const response = await fetch(ABOUT_URL);
    if (!response.ok) throw new Error("unavailable");
    setPage("About - BlogCore", `<main><article class="article"><h1>About</h1><div class="article-content">${renderMarkdown(await response.text())}</div></article></main>`);
  } catch {
    setPage("About - BlogCore", notice("Service unavailable", "Could not load the About content. Please try again later."));
  }
}

function renderRoute() {
  const pathname = window.location.pathname.startsWith(basePath)
    ? window.location.pathname.slice(basePath.length)
    : window.location.pathname;
  const path = pathname.replace(/\/$/, "") || "/";
  const authorMatch = path.match(/^\/authors\/([^/]+)$/);
  const postMatch = path.match(/^\/authors\/([^/]+)\/([^/]+)$/);
  if (path === "/") renderHome();
  else if (path === "/about") renderAbout();
  else if (postMatch) renderPost(decodeURIComponent(postMatch[1]), decodeURIComponent(postMatch[2]));
  else if (authorMatch) {
    const view = new URLSearchParams(window.location.search).get("view") === "certificates" ? "certificates" : "posts";
    renderAuthor(decodeURIComponent(authorMatch[1]), view);
  }
  else setPage("Page not found - BlogCore", notice("Page not found", "The page you're looking for doesn't exist or has been moved."));
}

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (!link || link.target || event.metaKey || event.ctrlKey || event.shiftKey || link.origin !== window.location.origin) return;
  event.preventDefault();
  const path = link.pathname.startsWith(basePath) ? link.pathname.slice(basePath.length) || "/" : link.pathname;
  navigate(path);
});
window.addEventListener("popstate", renderRoute);
try {
  renderRoute();
} catch (error) {
  console.error(error);
  setPage("BlogCore", notice("This page didn't load", "Please refresh the page and try again."));
}
