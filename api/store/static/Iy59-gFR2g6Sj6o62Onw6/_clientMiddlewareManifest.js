self.__MIDDLEWARE_MATCHERS = [
  {
    "regexp": "^\\/api(?:\\/(_next\\/data\\/[^/]{1,}))?\\/admin(\\.json|\\.rsc|\\.segments\\/.+\\.segment\\.rsc)?[\\/#\\?]?$",
    "originalSource": "/admin"
  },
  {
    "regexp": "^\\/api(?:\\/(_next\\/data\\/[^/]{1,}))?\\/admin(?:\\/((?!sw\\.js|manifest\\.webmanifest).*))(\\.json|\\.rsc|\\.segments\\/.+\\.segment\\.rsc)?[\\/#\\?]?$",
    "originalSource": "/admin/((?!sw\\.js|manifest\\.webmanifest).*)"
  }
];self.__MIDDLEWARE_MATCHERS_CB && self.__MIDDLEWARE_MATCHERS_CB()