/**
 * Resolves the in-app link for the share landing page (src/features/events/share.ts builds the
 * https link). Plain browser JS, also loadable by Jest via module.exports.
 *
 *   ?k=<event key>             → timelefttesttask://event/<key>   (production app)
 *   ?k=<key>&app=exp://…/--/…  → that Expo Go dev link, only when it points at a local-network
 *                                Metro and at the same event (see isSafeDevLink)
 */
(function (root) {
  var KEY = /^[A-Za-z0-9_~.-]{1,120}$/;
  var DEV_LINK = /^exps?:\/\/([^/:?#]+)(?::\d{1,5})?\/--\/event\/([^/?#]+)$/;
  var PRIVATE_HOST =
    /^(localhost|127(\.\d{1,3}){3}|10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2}|[a-z0-9-]+\.local)$/i;

  /**
   * An exp:// link makes Expo Go download and run a JS bundle from that host, so a public page
   * must never follow one to an arbitrary server. Only a dev server on the local network (where
   * the sender's Metro runs) and only the event named by `k` are accepted.
   */
  function isSafeDevLink(app, key) {
    var match = DEV_LINK.exec(app);
    if (!match) return false;
    return PRIVATE_HOST.test(match[1]) && match[2] === encodeURIComponent(key);
  }

  function resolveAppLink(search) {
    var params = new URLSearchParams(search);
    var key = params.get('k');
    if (!key || !KEY.test(key)) return null;
    var app = params.get('app');
    if (app && isSafeDevLink(app, key)) {
      return { key: key, url: app, dev: true, host: DEV_LINK.exec(app)[1] };
    }
    return { key: key, url: 'timelefttesttask://event/' + encodeURIComponent(key), dev: false };
  }

  if (typeof module === 'object' && module.exports)
    module.exports = { resolveAppLink: resolveAppLink };
  else root.resolveAppLink = resolveAppLink;
})(this);
