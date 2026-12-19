self.__MIDDLEWARE_MATCHERS = [
  {
    "regexp": "^\\/api(?:\\/(_next\\/data\\/[^/]{1,}))?(?:\\/(\\/?index|\\/?index\\.json|\\/?index(?:\\.rsc|\\.segments\\/.+\\.segment\\.rsc)))?[\\/#\\?]?$",
    "originalSource": "/"
  },
  {
    "regexp": "^\\/api(?:\\/(_next\\/data\\/[^/]{1,}))?(?:\\/((?!_next\\/|api\\/|media\\/|store\\/|seo\\/|sites\\/|images\\/|videos\\/|admin\\/sw\\.js|admin\\/manifest\\.webmanifest|admin\\/icon|favicon\\.ico|icon\\.svg|apple-icon|opengraph-image).*))(\\.json|\\.rsc|\\.segments\\/.+\\.segment\\.rsc)?[\\/#\\?]?$",
    "originalSource": "/((?!_next/|api/|media/|store/|seo/|sites/|images/|videos/|admin/sw\\.js|admin/manifest\\.webmanifest|admin/icon|favicon\\.ico|icon\\.svg|apple-icon|opengraph-image).*)"
  }
];self.__MIDDLEWARE_MATCHERS_CB && self.__MIDDLEWARE_MATCHERS_CB()