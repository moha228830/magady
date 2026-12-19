// The sandbox serves the store under /api. An address without it opens the same page there, not the home page.
const page = location.pathname.replace(/^\/api(?=\/|$)/, "") || "/";
location.replace(`/api${page}${location.search}${location.hash}`);
