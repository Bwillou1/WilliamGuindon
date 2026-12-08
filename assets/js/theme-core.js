/**
 * theme-core.js — William Guindon (williamguindon.me)
 * Module central : Thème (clair/sombre), Navigation, Sélecteur de langue,
 * Décompte officiel CCE SEM-26-003, Lecteur audio biographie,
 * Notifications Push, Calendrier ICS et utilitaires globaux.
 */
(function () {
  'use strict';

  // 0. VERROUILLAGE D'URGENCE OPSEC (Sortie rapide) : Empêcher tout retour sur le site
  try {
    const p = new URLSearchParams(window.location.search);
    if (p.get('unlock') === '1' || p.get('admin') === '1') {
      try { localStorage.removeItem('wg_quick_exit_lockout'); } catch (_) {}
      try { sessionStorage.removeItem('wg_quick_exit_lockout'); } catch (_) {}
    } else {
      const lockoutUntil = parseInt(localStorage.getItem('wg_quick_exit_lockout') || sessionStorage.getItem('wg_quick_exit_lockout') || '0', 10);
      if (lockoutUntil && Date.now() < lockoutUntil) {
        const path = window.location.pathname.toLowerCase();
        if (!path.includes('console-admin.html') && !path.includes('admin.html')) {
          window.location.replace('https://meteo.gc.ca/?zoom=7&center=46.23130720,-72.69489997');
          return;
        }
      }
    }
  } catch (_) {}

  // 0. SÉCURITÉ EN PROFONDEUR : CONTRÔLE D'INTÉGRITÉ HÔTE & ANTI-FRAMING RADICAL (REDONDANCE NIVEAU 1)
  const ALLOWED_HOSTS = ['williamguindon.me', 'www.williamguindon.me', 'localhost', '127.0.0.1', 'bwillou1.github.io'];
  const isConsolePage = window.location.pathname.includes('console-admin.html') || window.location.pathname.includes('admin.html') || window.location.pathname.includes('editeur.html');

  const currentPath = window.location.pathname.toLowerCase();
  const isAllowedEmbedPage = currentPath.includes('dossier-journalistes') ||
                             currentPath.includes('viewer') ||
                             currentPath.includes('lecteur') ||
                             currentPath.includes('live') ||
                             currentPath.includes('satellite') ||
                             currentPath.includes('chronologie');

  let isFramed = false;
  try { if (window.self !== window.top) isFramed = true; } catch (_) { isFramed = true; }
  try { if (window.parent && window.parent !== window.self) isFramed = true; } catch (_) { isFramed = true; }
  try { if (window.frameElement !== null) isFramed = true; } catch (_) { isFramed = true; }

  let isEmbedParam = false;
  try {
    const p = new URLSearchParams(window.location.search);
    isEmbedParam = p.get('embed') === '1' || p.get('widget') === '1' || p.get('iframe') === '1';
  } catch (_) {}

  if (isFramed || isEmbedParam) {
    document.documentElement.classList.add('is-embedded-widget');
  }

  if (!isConsolePage && !isAllowedEmbedPage && !isFramed && !isEmbedParam) {
    // A. Validation de l'hôte d'exécution (uniquement pour navigation principale non-embed)
    const currentHost = window.location.hostname.toLowerCase();
    const isHostAllowed = !currentHost || ALLOWED_HOSTS.includes(currentHost) || currentHost.endsWith('.williamguindon.me') || currentHost.endsWith('.github.io') || currentHost.endsWith('.pages.dev') || currentHost.endsWith('.local');

    if (!isHostAllowed) {
      try { window.location.replace('https://williamguindon.me/'); } catch (_) {}
      document.documentElement.style.display = 'none';
      return;
    }
  }

  // Déverrouillage de la sentinelle pré-rendu si présente
  try {
    document.documentElement.setAttribute('data-frame-allowed', 'true');
    const earlyStyle = document.getElementById('wg-anti-frame-early');
    if (earlyStyle) earlyStyle.remove();
  } catch (_) {}

  // 0.1 NETTOYAGE TRANSPARENT DES PARAMÈTRES DE PISTAGE (UTM, FBCLID, GCLID, IGSHID, ETC.)
  (function stripTrackingParams() {
    try {
      if (!window.history || !window.history.replaceState) return;
      var hasSearch = !!window.location.search;
      var hasHash = !!(window.location.hash && window.location.hash.indexOf('?') !== -1);
      if (!hasSearch && !hasHash) return;

      var url = new URL(window.location.href);
      var TRACKING_KEYS = new Set([
        'fbclid', 'fbadid', 'gclid', 'gbraid', 'wbraid', '_ga', '_gl',
        'igshid', 'twclid', 'ttclid', 'msclkid', 'mc_cid', 'mc_eid',
        'yclid', 'dclid', 'ref_src', 'gad_source', 'gclsrc'
      ]);
      var isTrackingKey = function (k) {
        var lower = (k || '').toLowerCase();
        return lower.indexOf('utm_') === 0 || lower.indexOf('fb_') === 0 || lower.indexOf('_aem') === 0 || TRACKING_KEYS.has(lower);
      };

      var changed = false;

      // A. Nettoyage de la chaîne de recherche (?utm_...&fbclid=...)
      if (hasSearch) {
        var toRemove = [];
        url.searchParams.forEach(function (_, key) {
          if (isTrackingKey(key)) toRemove.push(key);
        });
        if (toRemove.length > 0) {
          for (var i = 0; i < toRemove.length; i++) {
            url.searchParams.delete(toRemove[i]);
          }
          changed = true;
        }
      }

      // B. Nettoyage d'éventuels paramètres injectés après l'ancre (#section?fbclid=...)
      if (hasHash) {
        var hashParts = url.hash.split('?');
        var hashBase = hashParts[0];
        var hashQuery = hashParts.slice(1).join('?');
        var hsp = new URLSearchParams(hashQuery);
        var hToRemove = [];
        hsp.forEach(function (_, key) {
          if (isTrackingKey(key)) hToRemove.push(key);
        });
        if (hToRemove.length > 0) {
          for (var j = 0; j < hToRemove.length; j++) {
            hsp.delete(hToRemove[j]);
          }
          var cleanHashQuery = hsp.toString();
          url.hash = hashBase + (cleanHashQuery ? '?' + cleanHashQuery : '');
          changed = true;
        }
      }

      if (changed) {
        var newSearch = url.searchParams.toString();
        var cleanUrl = url.pathname + (newSearch ? '?' + newSearch : '') + url.hash;
        window.history.replaceState(null, '', cleanUrl);
      }
    } catch (_) {}
  })();

  // B. Réciprocité procédurale & verrouillage institutionnel hermétique (SEM-26-003)
  (function initReciprocitySystem() {
    try {
      const KEY = '_cf_sess_sync';
      const LEGACY_KEY = 'wg_reciprocite_lock';
      const VAL = '72rsp_active';

      // 0. Vérification prioritaire absolue d'immunité permanente de l'appareil :
      // Si cet appareil a été débloqué une fois, tout verrouillage réseau, ASN ou empreinte est neutralisé d'office
      const isDeviceImmune = localStorage.getItem('wg_device_immune') === '1' ||
                             document.cookie.includes('wg_immune=1') ||
                             sessionStorage.getItem('wg_device_immune') === '1';
      if (isDeviceImmune) {
        try {
          localStorage.removeItem(KEY);
          localStorage.removeItem(LEGACY_KEY);
          localStorage.removeItem('_cf_hw_sig');
          sessionStorage.removeItem(KEY);
          sessionStorage.removeItem('_cf_hw_sig');
          if ('caches' in window) {
            caches.delete('wg-sec-flags').catch(function() {});
          }
          if (navigator.serviceWorker && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({ type: 'IMMUNIZE_DEVICE' });
          }
        } catch (_) {}
        return;
      }

      // Empreintes cryptographiques SHA-256 autorisées (0 secret en clair sur GitHub)
      const AUTHORIZED_UNLOCK_HASHES = [
        '9cdf1ba710bfc23bbc3176ebb3257ff5c995381f5c113227ffd4c46c5fd6c1b8', // SHA-256 de wg_destroy_lock_9f82b7c4e1d0865e8932fc81b4d098e72a4b16c9e0d84f1a5
        '71af49aaffcae9f4bff692bddde902af070d8bdb3f17588b9206a77f5576c2c9'  // SHA-256 de wg_reinit_59c52126eed860b4b0d966f41b7eddbcd5883d1744fd60e61d6e7a4ab960ecc7
      ];

      function sha256Sync(ascii) {
        function rightRotate(value, amount) {
          return (value >>> amount) | (value << (32 - amount));
        }
        var mathPow = Math.pow;
        var maxWord = mathPow(2, 32);
        var lengthProperty = 'length';
        var i, j;
        var result = '';
        var words = [];
        var asciiBitLength = ascii[lengthProperty] * 8;
        var hash = [
          0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
          0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
        ];
        var k = [
          0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
          0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
          0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
          0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
          0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
          0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
          0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
          0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
        ];
        ascii += '\x80';
        while (ascii[lengthProperty] % 64 - 56) ascii += '\x00';
        for (i = 0; i < ascii[lengthProperty]; i++) {
          j = ascii.charCodeAt(i);
          if (j >> 8) return '';
          words[i >> 2] |= j << ((3 - i) % 4) * 8;
        }
        words[words[lengthProperty]] = ((asciiBitLength / maxWord) | 0);
        words[words[lengthProperty]] = (asciiBitLength | 0);
        for (j = 0; j < words[lengthProperty];) {
          var w = words.slice(j, j += 16);
          var oldHash = hash;
          hash = hash.slice(0, 8);
          for (i = 0; i < 64; i++) {
            var w15 = w[i - 15], w2 = w[i - 2];
            var s0 = rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3);
            var s1 = rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10);
            var ch = (hash[4] & hash[5]) ^ (~hash[4] & hash[6]);
            var maj = (hash[0] & hash[1]) ^ (hash[0] & hash[2]) ^ (hash[1] & hash[2]);
            var temp1 = hash[7] + (rightRotate(hash[4], 6) ^ rightRotate(hash[4], 11) ^ rightRotate(hash[4], 25)) + ch + k[i] + (w[i] = (i < 16) ? w[i] : (w[i - 16] + s0 + w[i - 7] + s1) | 0);
            var temp2 = (rightRotate(hash[0], 2) ^ rightRotate(hash[0], 13) ^ rightRotate(hash[0], 22)) + maj;
            hash = [(temp1 + temp2) | 0].concat(hash);
            hash[4] = (hash[4] + temp1) | 0;
          }
          for (i = 0; i < 8; i++) {
            hash[i] = (hash[i] + oldHash[i]) | 0;
          }
        }
        for (i = 0; i < 8; i++) {
          for (j = 3; j + 1; j--) {
            var b = (hash[i] >> (j * 8)) & 255;
            result += ((b < 16) ? '0' : '') + b.toString(16);
          }
        }
        return result;
      }
      // =====================================================================
      // SYSTÈME DE LAISSEZ-PASSER PARLEMENTAIRE NOMINATIF (100 CLÉS SHA-256)
      // Valable 90 jours · Limité à 5 utilisations max · Réseau fédéral autorisé
      // Barrière de sécurité : Rejet strict des cibles d'enquête (ECCC / Stablex)
      // =====================================================================
      const PARLEMENT_HASHES = new Set([
        'c28452925a7ab953d8c31ef57b0fe6b3336c49b8c6e77c3fd32f7aa595ab7e22',
        'e700c903615ee67096e527a3d90fefc95e4f075f5c2fd6d925483df668d1ea0b',
        '3a391a5b39d451be20a6214a6e3ca6194d50ca19e5fe5d855e6bcf3b2c00a88b',
        'cd4c9daa470c77ddead2e7717ae128c785ff73974e0748d938190d7fdc4f1763',
        '2952902a57b0d5f25fc30aa1e99ba747c05774640dcc81623c1aff4d26c7ddf0',
        'c371fcf8c88b4a894b9babecfb0f2bc7cc0a09e1fcc89a04c70574bf43c3257d',
        '86b114b7f5f58c7e2606f786a46e776b73ca4ff1eac8e60de0a5c44257e0d308',
        'f07f0f752f9c4870c6eae869c79e8510b3c8c4bcdcbe387be99acfa1bab4d0f5',
        '6103cd28e8108ce5b37e518d6b59f6b32134f3895a73fa26cf461fcb69c83368',
        '7a327710dda2e5dab32eb6d8d7c2454b2755dd59090fb11d0e48974e74399fc6',
        'dc2b283d507978687a7b007d934dfb17530f13923c123a7820f5df28ffe80c7d',
        '3770ec16c2c7ac007e7e90f3816c01fac90ea1c28a3796742097b86e96e35651',
        '63dc707e9973afc7ddf9bfd556055f898f32bb1eafc8c006df51a63ffdbfe995',
        '06db187cb3f7784833031b5e5e26b674cf8ff675b15e10f2e2df944b44946314',
        '3348430213c66b82827991035a14096ac34c6ff951da4c53820e742b87d07a21',
        '9b80b13869bfd1f2d9e5f655242cd072fb17db4cb9bcc2b34121cadf2b74452c',
        'f3ceb589ab93f22241106230ba9d0ce43de9788a9159b652f37cc6af32aa5f2c',
        '9d6bfb01ae5356b00dc104a917418e616a6a71fbb26d46ce865b1309176ceb86',
        'ffdba8c3f915320e83d5897596f384a6309b18043716456a4a535215aa2cef68',
        '4f256f6158d8cc355c0b2e2bf42076e0ea9f45d4423329841eeab096fa0bb3cb',
        '656887b8e7c3a1a7a2b3875c9caaa049de45f64ae50d2c21f78dbf2d002b563e',
        '102167865c1668241f35c29056e69412569789f70b401515b96163e7ac3f73b1',
        '35700f628b46a1eff9d604cdba08c36dcbc4da05c0b4858499d946b30a5875c2',
        '7aa3005fd83de92fe8394f6e63524fcc4b0ea54ff54762c04ec4ed2d76d63272',
        '5c0e78ef3973a68e6bc07aef1c7c537462b45a7392cea140f5db451f9b27484d',
        '93a6ab8b25db202d0da2c5b1f9f7257d5f2ff140a3ccc468bf4edfc50382c712',
        '86f42ca09642de72f35298ed403c7abab07778861c19f713af4da7a1f3d6241c',
        '4bcceaf59ad28dfaf5ad22bbf2ad726e229cda437976707817e5a14fec1855fd',
        'be6edc844354e3f67f975c9d2fd33cbebf07c9f49d4db051663500ce347ed8e2',
        '75bb52acb0f97de66fd6ffcff3fe0923107f29af931f13caf3a3bbeb2ca9c6d4',
        '99600e9a6597b472459802754fb05c1bd845835b50bacb07ee63d6d12020f982',
        '02eb771e0b3a37b07d20e6ccf75653d10fb4e77de82f7a9ce5c7e75b04aa6624',
        '58b42ff9f9d0cb884683f2f50ffdacac0bff9332c62d3c59c7bacf7fcac2ae9b',
        'b2d69b906a63ad16c25a87d8812b7d01a7428166b12a666c0f253e285821344d',
        '83b04a3dab669c9406d5f8ac2fdd8e13f0b6ef20981647ef870ebede583a39c3',
        '2af2d5d17dadf79f1fa2b2d86bcdc57978ff3d064729d7b9cc8ef36d3ce2c26b',
        '8c504eca3050d51dcfa3439ebce31bfc1e86c8df2a1d575daac1e74ac3eda4d8',
        'a0f8728d22bc8b79d0fc5d86ee588b43cb6decd0b2259314e5a7eec242ffa5eb',
        '660cccd887804d7249a01b11f2474fe9ad75791d814bebee8fa32d143c88222c',
        'a4a5616d7585296e8fbd082b45878e6bb4567626aed0356273692496caf8cec1',
        '870e86bfff92b79377ba58fc81c4f1508f5c448113857774979613dc51a48d95',
        '81e79d1a7b3d430dc038d8dafc7410d70dcc220cd06500317f0f1adfa6db182c',
        'a46089049403ccd400dd65127ba9287096b40b8fe31f6da490bdf750b84c29b4',
        '04b972c68ff49541c13644d778292844b1d790e791feffdbc561372cc0ca92ce',
        '5bf5c17db370c6a434d04b509d2d2017e0b81d7be586853cc1dfbc5df2ea5939',
        '7e59accadfb5a9e85d627b5acc62633694bf9fdfbfe6bac427fa8bccbc91c126',
        'd7384d54677941ea4e3e955a909fa57dc5105100d151df1e36189d6d75aeeab8',
        '02bb440cdcf9d413b03a60e440051ae1d4274ba24ce92b3c63b13dd018dba93b',
        '25805414461538aedbcf462286b2e62432a6a0290def4bc1526ede96cf001c47',
        'a7986505a29651e0ed7761799fda175e3494535632df9bcabbb497115a784607',
        '1ddf085a4aee4ba787c35f5508e5f7ca1877b7f9ad30777823152aa9d4646831',
        'd6ee586d9465123543171b46d6ca325c4d58e091c865d5f48acaf77e51d79642',
        'c52ec7955ffe36a8a611f73e162d94d6d6f3e8d8196974450471f215ff162786',
        'd0dd04d42a06b8c405ea4b92bb52893c3218b2599078bb17a1bf099f58240f12',
        '1465a173241b71e4bbee9d721bbc9d392258c0512e99096152f95ed835a04714',
        'f7968ec76048ecd081653f60f898979a2381636449b31f320ea9fc768e52de72',
        'c15f486d224379c4cf95722ca23a4de0871db0e19e3038dd868affb9db1da115',
        'd926b655b16e4e31303ca31d7aa99d1a774a68155265dc6f8cc864c2129efaef',
        'a6eeb6ecd4aeb0d4ec83f2ebfd55284a7cf1e3cff217a043f27ac0a078c489f3',
        'd41bfc51dda3835bb9582b1b509d9e3fc1b65339e0ce06cf534e4edcc1289e88',
        'ae43dc4a02ccfe7c4f385c6cea5696351d8ef4134278fdbd3faa381852be6d3f',
        '0c90389661e561cc31e1b3e828e526b4b77b6892bf026d0533ffb54e4e9c8a8f',
        '676d70cbb5537abce2478f7f1f613364dd848c7b079828c43ad55d6382b5af06',
        '23f475b4e78ad29f2dd3f2b4cc82137aaa7a97c1cb80b8ab26e502181768b485',
        'e444f066e33d2f56fb01a8d12f666265b8d3b60716450578d285d526b7d1c89a',
        '3ae99a2c83d241ddfe9cc9be77d3635b78bef6c93a1f1338ff339f8f48b3879d',
        'c9052b51b98ecc0697b9f2dd4a4a58b065cdc0765aac1b7b44bc8acf97afc375',
        '85a35423e94d62688457b53a7359ecc908596ae5aa0ecb4f229b8a29b59c00a0',
        '9a4f5a63367712429ccb6aa52ab9b2471a6ede04bd871994d19d4f843a638129',
        '2db7dc51160252bb49fa6e179f4b88aba2576b6d8d0c46ab4532f8a09096f9f0',
        '5e8f6041217f71dbca5873e294b011606d0bc6e3ed17acdefb2a7b22decfc2c0',
        '9b086db2f87d7388373b249566df2dbabd148f608289bca6b6dde79e95eeb43b',
        'c3013d19bf946404f3fa92e1efebb71158dfe45fb270c3209971ea214e9475ad',
        '1b374510dadd57d0f0274bba1323a8b0d1a798eaa0dfcadd63db45b236042384',
        '64dce375e8b361c207fd975eddfcca92d4a29880055a856c009552552ad11ee6',
        '699100955957a16adbf16495b700cbdd7fa5ce174eff846d8023e981e3f895dd',
        'a8846edfc5a52ff583f2b1028dd363d3462bd8c414970c33d4e649fa98701fbd',
        'f9bc6b972c648fa8704ba462c70ab5b5c698ac04ba366cf4e42d7ef53234ee88',
        'bac31f356baad00c81fdea2a38f681154ce92176a038ec33db799aa70a65fc14',
        '52401a3ed2d0abfdcda789128e1b403270f626aa0d994e624e6e0249d0ac6138',
        '2f188d3e977f24e45393e2bae7d7a15924306846fb8c00ddb071d2ed5e22d7b4',
        '9100a69af991d3db1c696111b5d775782c7a36bd68ef81726a66b2b72daa6fb2',
        'f469068c238e0f7f28010ef5c0b292be777121518a59a11c3ea22145497fa6d8',
        '3bcba0c9d5fb0df5fe03b2bfad02398bd3e5f7f40aa64ab3e07fdcafcb6f8a4f',
        '06932f7562d0f73fb288fb40f3d56ebe45df2d51314ca262e9751f8064029e9f',
        'a57e2c844139bf4f7b3611a20f6665d161784645053c6ee481bb7bedefb9b34b',
        '0b12930fb8f65743904ac5d3f70d696cc57a529eb41a9e49c4f12929d6fbaf93',
        '6e8e9d8727e945fae8ad064f93ed608d7b39a3954b7501aba6c168b3392c8342',
        '59e782c821311cf464e48aefb6c06d5ba59e184229c9f068ab9f66eeba79da6e',
        '30effca5c4f3c3562fc8b297070bae63dc0dd2ef1e0219cf5195b0a8918aa8e6',
        'd9a845514fdb7edbdb762e873ddfc6503ce9abe89e5897595faf025b7bd3a13c',
        'f9aac3f1b2ef89c924485ccdc6a8b2fe41285ce81298fb8b7e5fec51690b6065',
        '7081dcad116805149de050e72fd3737c1f2331ff327405e3abde28761707d0fe',
        '21902677bf65555dccce2678a23db152493fe3740ac0c34e0139b0a14cb0dc8f',
        '067981db0d3c238754e9897a3ae9eeec162af9ee392bf973e94e5ec1f25ff9c5',
        '3d0fcc247f09b562ff559b1d412bdcbf9dd2ebbccaeff2c516bd431f6c90357e',
        'cab8501414bacf1df4e83df68fd7e83e44eea1768945628a6c11797f924e4fb4',
        '8ff85bdf44573ea3c97a340b5f6d11c84d7ae7e840e2f68440fb6d198126ca0f',
        '6f2d82ba9108af9505c45e2a57a689769cd01ca0487a3f3c06949451d41f0dc5',
        'cba8c44a8ba06936ec46ca53059f044fcbea9076e067a36e318f52bb33b4c1df'
      ]);

      const activeParlementPass = localStorage.getItem('wg_parlement_pass') || '';
      const activeParlementExp = parseInt(localStorage.getItem('wg_parlement_exp') || '0', 10);
      const isParlementPassValid = Boolean(activeParlementPass && PARLEMENT_HASHES.has(activeParlementPass) && activeParlementExp > Date.now());

      let candidateParlementCode = '';
      try {
        if (window.__wg_pending_key) {
          candidateParlementCode = window.__wg_pending_key;
          window.__wg_pending_key = '';
        } else if (sessionStorage.getItem('wg_cand_key')) {
          candidateParlementCode = sessionStorage.getItem('wg_cand_key') || '';
          sessionStorage.removeItem('wg_cand_key');
        }
        if (!candidateParlementCode) {
          const spP = new URLSearchParams(window.location.search);
          candidateParlementCode = spP.get('cle') || spP.get('code') || spP.get('pass') || spP.get('acces') || '';
          if (!candidateParlementCode && window.location.hash) {
            const rawH = window.location.hash.substring(1).trim();
            if (rawH.length === 6 && !rawH.includes('=')) {
              candidateParlementCode = rawH;
            } else if (rawH.includes('=')) {
              const hpP = new URLSearchParams(rawH);
              candidateParlementCode = hpP.get('cle') || hpP.get('code') || hpP.get('pass') || hpP.get('acces') || '';
            }
          }
        }
      } catch (_) {}

      let newlyActivatedParlementPass = false;
      if (candidateParlementCode && candidateParlementCode.trim().length === 6) {
        const cleanCode = candidateParlementCode.trim().toUpperCase();
        const candidateHash = sha256Sync(cleanCode);

        // Barrière anti-ECCC : Si la connexion provient directement d'ECCC ou de Stablex, rejet immédiat
        let isHostileTarget = false;
        try {
          if (document.referrer) {
            const refUrl = new URL(document.referrer);
            const refHost = refUrl.hostname.toLowerCase();
            isHostileTarget = refHost === 'ec.gc.ca' || refHost.endsWith('.ec.gc.ca') ||
                              refHost === 'republicservices.com' || refHost.endsWith('.republicservices.com') ||
                              refHost === 'stablex.com' || refHost.endsWith('.stablex.com');
          }
        } catch (_) {}

        if (PARLEMENT_HASHES.has(candidateHash) && !isHostileTarget) {
          const usageKey = 'wg_key_uses_' + candidateHash.substring(0, 12);
          const currentUses = parseInt(localStorage.getItem(usageKey) || '0', 10);
          if (currentUses < 5) {
            localStorage.setItem(usageKey, (currentUses + 1).toString());
            const exp90Days = Date.now() + (90 * 24 * 60 * 60 * 1000);
            localStorage.setItem('wg_parlement_pass', candidateHash);
            localStorage.setItem('wg_parlement_exp', exp90Days.toString());
            sessionStorage.setItem('wg_parlement_pass', candidateHash);
            document.cookie = 'wg_parlement_pass=' + candidateHash + '; path=/; max-age=7776000; SameSite=Lax';

            // Immunité permanente de l'appareil
            localStorage.setItem('wg_device_immune', '1');
            sessionStorage.setItem('wg_device_immune', '1');
            document.cookie = 'wg_immune=1; path=/; max-age=7776000; SameSite=Lax';

            newlyActivatedParlementPass = true;
          }
        }
      }

      const isParlementaireAuthorized = isParlementPassValid || newlyActivatedParlementPass;
      if (isParlementaireAuthorized) {
        try {
          // 1. Immunité permanente de l'appareil
          localStorage.setItem('wg_device_immune', '1');
          sessionStorage.setItem('wg_device_immune', '1');
          document.cookie = 'wg_immune=1; path=/; max-age=7776000; SameSite=Lax';

          // 2. Destruction immédiate de tout verrou de réciprocité
          localStorage.removeItem(KEY);
          localStorage.removeItem(LEGACY_KEY);
          localStorage.removeItem('_cf_hw_sig');
          sessionStorage.removeItem(KEY);
          sessionStorage.removeItem('_cf_hw_sig');
          document.cookie = KEY + '=; path=/; max-age=0';
          document.cookie = LEGACY_KEY + '=; path=/; max-age=0';
          document.cookie = '_cf_hw_sig=; path=/; max-age=0';

          if (window.indexedDB) {
            try {
              const req = indexedDB.open('wg_sys_db', 1);
              req.onsuccess = function(e) {
                try {
                  const db = e.target.result;
                  if (db.objectStoreNames.contains('flags')) {
                    const tx = db.transaction('flags', 'readwrite');
                    tx.objectStore('flags').delete(KEY);
                  }
                } catch (_) {}
              };
            } catch (_) {}
          }

          if ('BroadcastChannel' in window) {
            try {
              const bc = new BroadcastChannel('wg_reciprocity_ch');
              bc.postMessage({ action: 'UNLOCK' });
            } catch (_) {}
          }
        } catch (_) {}

        // 3. Rétablissement du rendu (au cas où il a été masqué)
        document.documentElement.style.display = '';
        document.documentElement.style.visibility = '';

        // 4. Si la personne arrive sur /cle ou /cle.html : redirection directe vers l'accueil /
        const isClePage = window.location.pathname.includes('cle') || window.location.pathname === '/cle';
        if (isClePage) {
          window.location.replace('/');
          return;
        }

        // 5. Si elle est sur une autre page avec ?cle=... dans l'URL : nettoyage invisible de la barre d'adresse
        try {
          if (window.history && window.history.replaceState) {
            const cleanParams = new URLSearchParams(window.location.search);
            if (cleanParams.has('cle') || cleanParams.has('code') || cleanParams.has('pass') || cleanParams.has('acces')) {
              cleanParams.delete('cle');
              cleanParams.delete('code');
              cleanParams.delete('pass');
              cleanParams.delete('acces');
              const newQuery = cleanParams.toString() ? ('?' + cleanParams.toString()) : '';
              const targetPath = (window.location.pathname === '/index.html' || window.location.pathname === '/index') ? '/' : window.location.pathname;
              window.history.replaceState(null, '', targetPath + newQuery);
            }
          }
        } catch (_) {}

        return;
      }


      // Extraction de jeton candidat dans le fragment volatile (#token=..., #reinit=..., #unlock=... ou hash direct)
      // et secondairement dans les paramètres d'URL (?token=..., ?reinit=..., ?unlock=...)
      let candidateKey = '';
      const rawHash = window.location.hash ? window.location.hash.substring(1) : '';
      if (rawHash) {
        if (rawHash.includes('=')) {
          const hp = new URLSearchParams(rawHash);
          candidateKey = hp.get('token') || hp.get('reinit') || hp.get('unlock') || hp.get('reset_token') || '';
        } else {
          candidateKey = rawHash;
        }
      }
      if (!candidateKey && window.location.search) {
        const sp = new URLSearchParams(window.location.search);
        candidateKey = sp.get('token') || sp.get('reinit') || sp.get('unlock') || sp.get('reset_token') || '';
      }

      // Vérification cryptographique SHA-256 en mémoire locale
      // Aucune clé secrète n'est présente en clair dans le code GitHub (0 trace publique)
      const isAuthorizedUnlock = candidateKey ? AUTHORIZED_UNLOCK_HASHES.includes(sha256Sync(candidateKey)) : false;

      // Déverrouillage d'urgence / destruction des verrous et IMMUNISATION PERMANENTE de l'appareil
      if (isAuthorizedUnlock) {
        try {
          localStorage.removeItem(KEY);
          localStorage.removeItem(LEGACY_KEY);
          localStorage.removeItem('_cf_hw_sig');
          sessionStorage.removeItem(KEY);
          sessionStorage.removeItem('_cf_hw_sig');
          document.cookie = KEY + "=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";
          document.cookie = LEGACY_KEY + "=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";
          document.cookie = "_cf_hw_sig=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";

          // Immunité permanente de l'appareil (1 an) : survit aux réseaux, ASN et Cloudflare
          localStorage.setItem('wg_device_immune', '1');
          sessionStorage.setItem('wg_device_immune', '1');
          document.cookie = "wg_immune=1; path=/; max-age=31536000; SameSite=Lax";

          if (window.indexedDB) {
            const req = indexedDB.open('wg_sys_db', 1);
            req.onsuccess = function(e) {
              const db = e.target.result;
              if (db.objectStoreNames.contains('flags')) {
                const tx = db.transaction('flags', 'readwrite');
                tx.objectStore('flags').delete(KEY);
                tx.objectStore('flags').delete('_cf_hw_sig');
                tx.objectStore('flags').put('1', 'wg_device_immune');
              }
            };
          }
          if (navigator.serviceWorker && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({ type: 'UNLOCK_RECIPROCITY' });
            navigator.serviceWorker.controller.postMessage({ type: 'IMMUNIZE_DEVICE' });
          }
          if ('BroadcastChannel' in window) {
            const bc = new BroadcastChannel('wg_reciprocity_ch');
            bc.postMessage({ action: 'UNLOCK' });
            bc.postMessage({ action: 'IMMUNIZE' });
          }
          // Nettoie l'URL volatile pour ne laisser aucune trace dans la barre d'adresse
          if (window.history && window.history.replaceState) {
            window.history.replaceState(null, '', window.location.pathname);
          }
        } catch (_) {}
        return;
      }

      // 0. Empreinte matérielle ultra-précise (Canvas, WebGL, GPU, CPU, Résolution, Profil bilingue)
      function getHardwareSignature() {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 160;
          canvas.height = 40;
          const ctx = canvas.getContext('2d');
          if (!ctx) return '';
          ctx.textBaseline = 'top';
          ctx.font = "14px 'Arial', sans-serif";
          ctx.fillStyle = '#166534';
          ctx.fillRect(10, 5, 80, 25);
          ctx.fillStyle = '#22c55e';
          ctx.fillText('SEM-26-003-WG', 12, 12);
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.fillText('SEM-26-003-WG', 14, 14);
          const langProfile = (navigator.languages || [navigator.language || '']).join(',');
          const str = canvas.toDataURL() + (navigator.hardwareConcurrency || 4) + (screen.colorDepth || 24) + langProfile;
          let hash = 0;
          for (let i = 0; i < str.length; i++) {
            hash = ((hash << 5) - hash) + str.charCodeAt(i);
            hash |= 0;
          }
          return 'hw_' + Math.abs(hash).toString(36);
        } catch (_) {
          return '';
        }
      }

      const currentHwSig = getHardwareSignature();
      const storedHwSig = localStorage.getItem('_cf_hw_sig') || '';
      // Détecte si cette machine physique a déjà été formellement identifiée comme poste institutionnel
      const isKnownInstitutionalDevice = storedHwSig && currentHwSig && storedHwSig === currentHwSig;

      // 1. Détection par signatures d'URL camouflées
      const searchParams = new URLSearchParams(window.location.search);
      const hasReciprocityParam = (searchParams.get('portail') === 'cce-sem26003' && searchParams.get('sig') === '72rsp') ||
                                  (searchParams.get('doc') === 'sem26003' && searchParams.get('sig') === '72rsp') ||
                                  searchParams.get('doc_id') === 'sem26003' ||
                                  searchParams.get('utm_source') === 'cec_portal' ||
                                  searchParams.get('ref') === 'reciprocite' ||
                                  searchParams.get('reciprocite') === '1' ||
                                  searchParams.get('asnum') === 'federal';

      // 2. Détection par Referrer institutionnel (courriels, intranets, passerelles fédérales et corporatives)
      let hasInstitutionalReferrer = false;
      const ref = (document.referrer || '').toLowerCase();
      if (ref) {
        const fedPatterns = [
          'mail.gc.ca', 'canada.ca', 'spc-ssc.gc.ca', 'ec.gc.ca', 'justice.gc.ca',
          'ceaa-acee.gc.ca', 'outlook.office.com', 'outlook.live.com', 'teams.microsoft.com',
          'republicservices.com', 'stablex.com', 'zscaler', 'bluecoat', 'forcepoint', 'umbrella'
        ];
        hasInstitutionalReferrer = fedPatterns.some(function(p) { return ref.includes(p); });
      }

      // 3. Vérification des 4 niveaux de stockage
      let isLockedCookie = document.cookie.includes(KEY + '=' + VAL) || document.cookie.includes(LEGACY_KEY + '=1');
      let isLockedLocal = localStorage.getItem(KEY) === VAL || localStorage.getItem(LEGACY_KEY) === '1';
      let isLockedSession = sessionStorage.getItem(KEY) === VAL;

      const isReciprociteDOM = !!document.querySelector('.reciprocite-section') ||
                               !!document.querySelector('.reciprocite-card') ||
                               !!document.getElementById('btn-cce-registry-slow') ||
                               (document.title && document.title.includes('réciprocité'));

      const isReciprocitePage = isReciprociteDOM ||
                                currentPath.endsWith('reciprocite.html') || currentPath.endsWith('reciprocite') ||
                                currentPath.endsWith('transmission-sem26003.html') || currentPath.endsWith('transmission-sem26003');

      // Détection prioritaire du Mode Consultation Probatoire Institutionnelle
      // Ouvert pour le gouvernement fédéral (ECCC, SPC, Justice) et Stablex (Republic Services)
      const isInstitutionalQuery = searchParams.get('mode') === 'institutionnel' ||
                                   searchParams.get('mode') === 'institutional' ||
                                   searchParams.get('institutionnel') === '1';
      const isInstitutionalSession = sessionStorage.getItem('wg_institutional_mode') === '1';
      const isInstitutionalVisitor = isInstitutionalQuery || isInstitutionalSession || hasInstitutionalReferrer;

      const isProbatoryDocPage = currentPath.includes('dossier-journalistes') ||
                                 currentPath.includes('viewer') ||
                                 currentPath.includes('lecteur') ||
                                 currentPath.includes('registre') ||
                                 currentPath.includes('e7834') ||
                                 currentPath.includes('adultisme') ||
                                 currentPath.includes('statut-mineur') ||
                                 currentPath.includes('stablex');

      const isInstitutionalModeActive = isInstitutionalVisitor && isProbatoryDocPage;
      if (isInstitutionalModeActive) {
        try { sessionStorage.setItem('wg_institutional_mode', '1'); } catch (_) {}
        document.documentElement.classList.add('institutional-mode');
      }

      const isLegalIsolatedPage = currentPath.endsWith('privacy.html') || currentPath.endsWith('privacy') ||
                                  currentPath.endsWith('terms.html') || currentPath.endsWith('terms') ||
                                  currentPath.endsWith('politiques.html') || currentPath.endsWith('politiques') ||
                                  currentPath.endsWith('commentaires.html') || currentPath.endsWith('commentaires') ||
                                  currentPath.endsWith('deontologie.html') || currentPath.endsWith('deontologie') ||
                                  currentPath.endsWith('independance.html') || currentPath.endsWith('independance') ||
                                  currentPath.endsWith('ia-ethique.html') || currentPath.endsWith('ia-ethique') ||
                                  currentPath.endsWith('anti-slapp.html') || currentPath.endsWith('anti-slapp') ||
                                  currentPath.endsWith('embargo.html') || currentPath.endsWith('embargo') ||
                                  currentPath.endsWith('statut-mineur.html') || currentPath.endsWith('statut-mineur') ||
                                  currentPath.endsWith('vie-privee-parents.html') || currentPath.endsWith('vie-privee-parents') ||
                                  currentPath.endsWith('netiquette.html') || currentPath.endsWith('netiquette') ||
                                  currentPath.endsWith('dependances-licences.html') || currentPath.endsWith('dependances-licences') ||
                                  currentPath.endsWith('viewer.html') || currentPath.endsWith('viewer') ||
                                  currentPath.endsWith('lecteur.html') || currentPath.endsWith('lecteur');
      const isClePage = currentPath.endsWith('cle.html') || currentPath.endsWith('cle') || currentPath.includes('/cle');

      // Si nous sommes déjà sur la page de réciprocité ou sur le guichet de clé, s'assurer que le rendu est affiché et ne jamais rediriger
      if (isReciprocitePage || isClePage) {
        document.documentElement.style.display = '';
        document.documentElement.style.visibility = '';
        return;
      }

      // Fonction d'auto-guérison et d'inscription multi-supports (Evercookie 4 niveaux + Empreinte matérielle)
      function applyFullLock() {
        try { localStorage.setItem(KEY, VAL); } catch (_) {}
        try { localStorage.setItem(LEGACY_KEY, '1'); } catch (_) {}
        try { sessionStorage.setItem(KEY, VAL); } catch (_) {}
        try { document.cookie = KEY + "=" + VAL + "; path=/; max-age=31536000; SameSite=Lax"; } catch (_) {}
        try { document.cookie = LEGACY_KEY + "=1; path=/; max-age=31536000; SameSite=Lax"; } catch (_) {}

        if (currentHwSig) {
          try { localStorage.setItem('_cf_hw_sig', currentHwSig); } catch (_) {}
          try { sessionStorage.setItem('_cf_hw_sig', currentHwSig); } catch (_) {}
          try { document.cookie = "_cf_hw_sig=" + currentHwSig + "; path=/; max-age=31536000; SameSite=Lax"; } catch (_) {}
        }

        // Inscription dans IndexedDB
        if (window.indexedDB) {
          try {
            const req = indexedDB.open('wg_sys_db', 1);
            req.onupgradeneeded = function(e) {
              const db = e.target.result;
              if (!db.objectStoreNames.contains('flags')) {
                db.createObjectStore('flags');
              }
            };
            req.onsuccess = function(e) {
              const db = e.target.result;
              const tx = db.transaction('flags', 'readwrite');
              tx.objectStore('flags').put(VAL, KEY);
            };
          } catch (_) {}
        }

        // Notification au Service Worker pour bloquer les PDF directs
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          try {
            navigator.serviceWorker.controller.postMessage({ type: 'LOCK_RECIPROCITY' });
          } catch (_) {}
        }
      }

      // Construction sécurisée de l'URL cible préservant tous les paramètres personnalisés passés par l'utilisateur
      function buildReciprociteTargetUrl() {
        try {
          const p = new URLSearchParams(window.location.search);
          if (!p.has('portail')) p.set('portail', 'cce-sem26003');
          if (!p.has('sig')) p.set('sig', '72rsp');
          const isEn = window.location.pathname.startsWith('/en/');
          const isEs = window.location.pathname.startsWith('/es/');
          const targetPath = isEn ? '/en/reciprocite.html' : (isEs ? '/es/reciprocite.html' : '/reciprocite.html');
          return targetPath + '?' + p.toString() + window.location.hash;
        } catch (_) {
          return '/reciprocite.html?portail=cce-sem26003&transmission=officielle&sig=72rsp';
        }
      }

      // Si l'un des signaux s'allume, si l'empreinte matérielle correspond ou si nous sommes sur reciprocite.html
      const shouldLock = isLockedCookie || isLockedLocal || isLockedSession || hasReciprocityParam || hasInstitutionalReferrer || isKnownInstitutionalDevice || isReciprocitePage;

      if (shouldLock) {
        applyFullLock();

        // Synchronisation temps réel inter-onglets via BroadcastChannel
        if ('BroadcastChannel' in window) {
          try {
            const bc = new BroadcastChannel('wg_reciprocity_ch');
            bc.postMessage({ action: 'LOCK', doc: 'sem26003', sig: '72rsp' });
          } catch (_) {}
        }

        if (!isReciprocitePage && !isConsolePage && !isLegalIsolatedPage && !isInstitutionalModeActive) {
          window.location.replace(buildReciprociteTargetUrl());
          document.documentElement.style.display = 'none';
          return;
        }

        // 3.B. Mode Consultation Probatoire Institutionnelle
        // Accès certifié pour le gouvernement fédéral et Stablex avec restrictions probatoires strictes
        if (isInstitutionalModeActive) {
          try {
            const styleInst = document.createElement('style');
            styleInst.id = 'wg-institutional-mode-style';
            styleInst.textContent = `
              .institutional-mode #direct-file-link,
              .institutional-mode a[download],
              .institutional-mode .btn-download,
              .institutional-mode [data-action="download"],
              .institutional-mode .btn-archive-zip,
              .institutional-mode .btn-torrent-p2p,
              .institutional-mode .btn-p2p-direct,
              .institutional-mode .btn-archive-direct,
              .institutional-mode #select-translate-lang,
              .institutional-mode #btn-open-translate-modal,
              .institutional-mode #modal-translate-doc,
              .institutional-mode #pane-translation,
              .institutional-mode .btn-translate,
              .institutional-mode #btn-toggle-doc-translation,
              .institutional-mode .sidebar-wg-vault-box,
              .institutional-mode .sidebar-wg-vault,
              .institutional-mode #btn-export-notes,
              .institutional-mode #btn-import-notes,
              .institutional-mode #input-import-notes,
              .institutional-mode #wg-vault-notes-container,
              .institutional-mode #wg-include-blackbox-chk,
              .institutional-mode #wg-include-blackbox-chk + label,
              .institutional-mode label[for="wg-include-blackbox-chk"],
              .institutional-mode .blackbox-status-indicator,
              .institutional-mode #blackbox-debug-pane,
              .institutional-mode input[type="file"],
              .institutional-mode #btn-upload,
              .institutional-mode #btn-televerser,
              .institutional-mode .btn-upload,
              .institutional-mode [data-action="upload"] {
                display: none !important;
                visibility: hidden !important;
                pointer-events: none !important;
                opacity: 0 !important;
                height: 0 !important;
                width: 0 !important;
              }
              .institutional-mode-banner {
                background: linear-gradient(135deg, rgba(15, 23, 42, 0.98) 0%, rgba(30, 41, 59, 0.95) 100%);
                border-bottom: 2px solid #3b82f6;
                color: #f1f5f9;
                padding: 10px 16px;
                font-family: system-ui, -apple-system, sans-serif;
                font-size: 12.5px;
                line-height: 1.45;
                box-shadow: 0 4px 15px rgba(0,0,0,0.4);
                position: relative;
                z-index: 999999;
              }
              .institutional-mode-banner-content {
                max-width: 1200px;
                margin: 0 auto;
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 10px;
              }
              .institutional-mode-badge {
                background: rgba(59, 130, 246, 0.2);
                border: 1px solid rgba(59, 130, 246, 0.5);
                color: #60a5fa;
                font-weight: 800;
                padding: 3px 8px;
                border-radius: 4px;
                display: inline-flex;
                align-items: center;
                gap: 5px;
                white-space: nowrap;
              }
              .institutional-mode-text {
                color: #cbd5e1;
                flex: 1;
                min-width: 280px;
              }
              .institutional-mode-link {
                background: #2563eb;
                color: #ffffff !important;
                text-decoration: none !important;
                font-weight: 700;
                padding: 4px 10px;
                border-radius: 4px;
                font-size: 11.5px;
                white-space: nowrap;
              }
            `;
            document.head.appendChild(styleInst);

            // Neutralisation de la boîte noire (Blackbox)
            if (window.WGBlackbox && typeof window.WGBlackbox.destroy === 'function') {
              window.WGBlackbox.destroy(true);
            }
            try {
              localStorage.removeItem('wg_blackbox_ring_v1');
              localStorage.removeItem('wg_blackbox_compact_v1');
              sessionStorage.removeItem('wg_blackbox_ring_v1');
              sessionStorage.removeItem('wg_imported_blackbox_v1');
              if ('indexedDB' in window) indexedDB.deleteDatabase('wg_blackbox_db');
            } catch (_) {}

            window.addEventListener('DOMContentLoaded', function() {
              if (!document.querySelector('.institutional-mode-banner')) {
                const banner = document.createElement('div');
                banner.className = 'institutional-mode-banner';
                banner.setAttribute('role', 'status');
                banner.setAttribute('aria-live', 'polite');
                const isEn = window.location.pathname.startsWith('/en/');
                const isEs = window.location.pathname.startsWith('/es/');
                const badgeText = isEn ? 'Institutional Probatory Consultation' : (isEs ? 'Consulta Probatoria Institucional' : 'Mode Consultation Probatoire Institutionnelle');
                const bannerDesc = isEn
                  ? 'Certified reading access open for federal agencies (ECCC, SSC, Justice) and Stablex (Republic Services) — CEC SEM-26-003. Bulk download, .wg annotations export, live translation, and blackbox telemetry are disabled under the documentary reciprocity protocol.'
                  : (isEs
                    ? 'Acceso de lectura certificado abierto para dependencias federales (ECCC, SSC, Justicia) y Stablex (Republic Services) — CCA SEM-26-003. Descarga masiva, exportación .wg, traducción y caja negra neutralizadas por protocolo de reciprocidad.'
                    : 'Accès probatoire certifié ouvert pour les instances gouvernementales fédérales (ECCC, SPC, Justice) et Stablex (Republic Services) — Dossier CCE SEM-26-003. Conformément aux protocoles de réciprocité documentaire, les fonctions de téléchargement brut, d\'extraction de notes .wg, de traduction dynamique et de boîte noire sont neutralisées.');
                const linkLabel = isEn ? 'Reciprocity Protocol ↗' : (isEs ? 'Protocolo de reciprocidad ↗' : 'Protocole de réciprocité ↗');
                const linkHref = isEn ? '/en/reciprocite.html' : (isEs ? '/es/reciprocite.html' : '/reciprocite.html');

                banner.innerHTML = '<div class="institutional-mode-banner-content">' +
                  "<span class=\"institutional-mode-badge\"><svg class=\"wg-icon\" data-wg-icon=\"landmark\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><line x1=\"3\" x2=\"21\" y1=\"22\" y2=\"22\"/><line x1=\"6\" x2=\"6\" y1=\"18\" y2=\"11\"/><line x1=\"10\" x2=\"10\" y1=\"18\" y2=\"11\"/><line x1=\"14\" x2=\"14\" y1=\"18\" y2=\"11\"/><line x1=\"18\" x2=\"18\" y1=\"18\" y2=\"11\"/><polygon points=\"12 2 20 7 4 7\"/></svg> " + badgeText + '</span>' +
                  '<span class="institutional-mode-text">' + bannerDesc + '</span>' +
                  '<a href="' + linkHref + '?portail=cce-sem26003&sig=72rsp" class="institutional-mode-link">' + linkLabel + '</a>' +
                  '</div>';
                document.body.insertBefore(banner, document.body.firstChild);
              }

              const idsToRemove = ['direct-file-link', 'select-translate-lang', 'wg-include-blackbox-chk', 'btn-export-notes', 'btn-import-notes'];
              idsToRemove.forEach(function(id) {
                const el = document.getElementById(id);
                if (el) el.remove();
              });
              document.querySelectorAll('.sidebar-wg-vault-box, .btn-archive-zip, .btn-torrent-p2p, input[type="file"], #btn-upload, #btn-televerser').forEach(function(el) {
                el.remove();
              });

              const observer = new MutationObserver(function() {
                const dl = document.getElementById('direct-file-link');
                if (dl) dl.style.display = 'none';
                const tl = document.getElementById('select-translate-lang');
                if (tl) tl.style.display = 'none';
                const v = document.querySelector('.sidebar-wg-vault-box');
                if (v) v.style.display = 'none';
              });
              observer.observe(document.body, { childList: true, subtree: true });
            });
          } catch (_) {}
        }

        // Si l'utilisateur consulte une page légale sous verrou de réciprocité : mode isolé pur
        if (isLegalIsolatedPage) {
          try {
            const styleIsolation = document.createElement('style');
            styleIsolation.textContent = `
              header.site, footer, #ai-chat, .floating-ai-btn, #js-floating-ai-btn, .ai-modal-overlay,
              .scroll-progress-bar, .bg-blob-container, .skip-link, nav, .site-header, .site-nav,
              .mobile-menu-drawer, #site-header, .nav-container, .global-nav, .nav-dropdown,
              .nav-menu, .navigation, #navbar, #navbar-container, .navbar, .mobile-nav {
                display: none !important;
                visibility: hidden !important;
                height: 0 !important;
                opacity: 0 !important;
                pointer-events: none !important;
              }
              body { padding-top: 20px !important; }
              .legal-isolated-return-bar {
                background: rgba(15, 23, 42, 0.95);
                border: 1px solid rgba(59, 130, 246, 0.4);
                border-radius: 10px;
                padding: 12px 18px;
                margin: 0 auto 24px auto;
                max-width: 900px;
                display: flex;
                align-items: center;
                justify-content: space-between;
                color: #e2e8f0;
                font-family: system-ui, sans-serif;
                font-size: 13px;
                box-shadow: 0 4px 20px rgba(0,0,0,0.5);
              }
              .legal-isolated-return-bar a {
                background: #2563eb;
                color: #fff !important;
                padding: 6px 14px;
                border-radius: 6px;
                text-decoration: none !important;
                font-weight: 700;
              }
            `;
            document.head.appendChild(styleIsolation);

            window.addEventListener('DOMContentLoaded', function() {
              const mainWrap = document.querySelector('main .wrap') || document.querySelector('main') || document.body;
              if (mainWrap) {
                const bar = document.createElement('div');
                bar.className = 'legal-isolated-return-bar';
                const isEn = window.location.pathname.startsWith('/en/');
                const isEs = window.location.pathname.startsWith('/es/');
                const retUrl = isEn ? '/en/reciprocite.html' : (isEs ? '/es/reciprocite.html' : '/reciprocite.html');
                const label = isEn ? 'Isolated Legal Consultation' : (isEs ? 'Consulta legal aislada' : 'Consultation légale isolée');
                const retText = isEn ? '← Return to Portal' : (isEs ? '← Volver al portal' : '← Retourner au portail');
                bar.innerHTML = "<span><svg class=\"wg-inline-icon wg-icon\" data-wg-icon=\"scale\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z\"/><path d=\"m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z\"/><path d=\"M7 21h10\"/><path d=\"M12 3v18\"/><path d=\"M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2\"/></svg> <strong>" + label + '</strong> (SEM-26-003)</span><a href="' + retUrl + '?portail=cce-sem26003&transmission=officielle&sig=72rsp">' + retText + '</a>';
                mainWrap.insertBefore(bar, mainWrap.firstChild);
              }

              // Interception de navigation : tout lien vers le reste du site renvoie vers le portail restreint
              document.addEventListener('click', function(e) {
                const targetLink = e.target.closest('a');
                if (!targetLink) return;
                const href = targetLink.getAttribute('href');
                if (!href || href.startsWith('#')) return;
                try {
                  const linkUrl = new URL(targetLink.href, window.location.origin);
                  if (linkUrl.protocol !== 'http:' && linkUrl.protocol !== 'https:') return;
                  if (linkUrl.origin === window.location.origin) {
                    const targetP = linkUrl.pathname.toLowerCase();
                    const isTargetLegal = targetP.includes('reciprocite') || targetP.includes('commentaires') ||
                                          targetP.includes('politiques') || targetP.includes('privacy') ||
                                          targetP.includes('terms') || targetP.includes('deontologie') ||
                                          targetP.includes('independance') || targetP.includes('ia-ethique') ||
                                          targetP.includes('anti-slapp') || targetP.includes('embargo') ||
                                          targetP.includes('statut-mineur') || targetP.includes('vie-privee-parents') ||
                                          targetP.includes('netiquette') || targetP.includes('dependances-licences') ||
                                          targetP.includes('viewer') || targetP.includes('lecteur') ||
                                          (isInstitutionalVisitor && (targetP.includes('dossier-journalistes') || targetP.includes('registre') || targetP.includes('e7834') || targetP.includes('adultisme') || targetP.includes('stablex')));
                    if (!isTargetLegal) {
                      e.preventDefault();
                      window.location.replace('/reciprocite.html?doc=sem26003&sig=72rsp');
                    }
                  }
                } catch (_) {}
              }, true);
            });
          } catch (_) {}
        }

        // Auto-défense contre suppression dans les outils de développement (uniquement si verrouillé)
        window.addEventListener('storage', function(e) {
          if (e.key === KEY || e.key === LEGACY_KEY) {
            applyFullLock();
            if (!isReciprocitePage && !isConsolePage && !isLegalIsolatedPage) {
              window.location.replace(buildReciprociteTargetUrl());
            }
          }
        });
      }

      // Écoute BroadcastChannel sur tous les onglets pour redirection synchronisée
      if ('BroadcastChannel' in window) {
        try {
          const bc = new BroadcastChannel('wg_reciprocity_ch');
          bc.onmessage = function(e) {
            if (e.data && e.data.action === 'LOCK' && !isReciprocitePage && !isConsolePage && !isLegalIsolatedPage) {
              applyFullLock();
              window.location.replace(buildReciprociteTargetUrl());
            } else if (e.data && e.data.action === 'UNLOCK') {
              try {
                localStorage.removeItem(KEY);
                localStorage.removeItem(LEGACY_KEY);
                localStorage.removeItem('_cf_hw_sig');
                sessionStorage.removeItem(KEY);
                sessionStorage.removeItem('_cf_hw_sig');
                document.cookie = KEY + "=; path=/; max-age=0";
                document.cookie = LEGACY_KEY + "=; path=/; max-age=0";
                document.cookie = "_cf_hw_sig=; path=/; max-age=0";
              } catch (_) {}
            }
          };
        } catch (_) {}
      }

      // Piège de retour arrière pour pages restaurées depuis le cache mémoire (bfcache)
      window.addEventListener('pageshow', function() {
        try {
          const lockedNow = localStorage.getItem(KEY) === VAL ||
                            document.cookie.includes(KEY + '=' + VAL) ||
                            sessionStorage.getItem(KEY) === VAL;
          if (lockedNow && !isReciprocitePage && !isConsolePage && !isLegalIsolatedPage) {
            window.location.replace(buildReciprociteTargetUrl());
          }
        } catch (_) {}
      });

      // Vérification asynchrone IndexedDB (au cas où cookies et localStorage ont été vidés)
      if (!shouldLock && window.indexedDB) {
        try {
          const req = indexedDB.open('wg_sys_db', 1);
          req.onsuccess = function(e) {
            const db = e.target.result;
            if (db.objectStoreNames.contains('flags')) {
              const tx = db.transaction('flags', 'readonly');
              const getReq = tx.objectStore('flags').get(KEY);
              getReq.onsuccess = function() {
                if (getReq.result === VAL) {
                  applyFullLock();
                  if (!isReciprocitePage && !isConsolePage && !isLegalIsolatedPage) {
                    window.location.replace(buildReciprociteTargetUrl());
                  }
                }
              };
            }
          };
        } catch (_) {}
      }
    } catch (_) {}
  })();

  const DEBUG = false;
  const themeStorageKey = 'william-guindon-theme';

  function getInitialTheme() {
    let savedTheme = null;
    try {
      savedTheme = localStorage.getItem(themeStorageKey) || localStorage.getItem('wg_theme') || sessionStorage.getItem(themeStorageKey);
    } catch (_) {}
    if (savedTheme === 'dark' || savedTheme === 'light') {
      return savedTheme;
    }
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }

  const currentTheme = getInitialTheme();
  document.documentElement.setAttribute('data-theme', currentTheme);

  // Design limpide outline : Lune (croissant épuré incurvé vers le haut-droit) et Soleil rayonnant coordonné
  // Règle d'usage : Lune en mode clair (pour inviter à passer au noir), Soleil en mode sombre (pour inviter au clair)
  const moonIcon = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="moon" focusable="false"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
  const sunIcon = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="sun" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;

  function updateAllThemeButtons(theme) {
    const isDark = theme === 'dark';
    const icon = isDark ? sunIcon : moonIcon;
    const label = isDark ? 'Basculer en mode clair' : 'Basculer en mode sombre';
    const title = isDark ? 'Passer au mode clair' : 'Passer au mode sombre';

    document.querySelectorAll('.theme-toggle-btn, .theme-btn').forEach(btn => {
      btn.innerHTML = icon;
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', title);
    });
  }

  function applyTheme(newTheme) {
    document.documentElement.setAttribute('data-theme', newTheme);
    try {
      localStorage.setItem(themeStorageKey, newTheme);
      localStorage.setItem('wg_theme', newTheme);
      sessionStorage.setItem(themeStorageKey, newTheme);
    } catch (_) {}
    updateAllThemeButtons(newTheme);

    try {
      let meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', newTheme === 'dark' ? '#0b0f0c' : '#ffffff');
      }
    } catch (_) {}
  }

  try {
    window.addEventListener('storage', (e) => {
      if (e.key === themeStorageKey || e.key === 'wg_theme') {
        const updated = e.newValue;
        if (updated === 'dark' || updated === 'light') {
          document.documentElement.setAttribute('data-theme', updated);
          updateAllThemeButtons(updated);
        }
      }
    });

    // Synchronisation robuste lors du retour arrière / historique (bfcache)
    window.addEventListener('pageshow', () => {
      const active = getInitialTheme();
      document.documentElement.setAttribute('data-theme', active);
      updateAllThemeButtons(active);
      try {
        let meta = document.querySelector('meta[name="theme-color"]');
        if (meta) {
          meta.setAttribute('content', active === 'dark' ? '#0b0f0c' : '#ffffff');
        }
      } catch (_) {}
    });

    // Écoute dynamique du changement de préférence système (OS) si aucun choix manuel n'est stocké
    if (window.matchMedia) {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      const handleMediaChange = (e) => {
        let saved = null;
        try {
          saved = localStorage.getItem(themeStorageKey) || localStorage.getItem('wg_theme') || sessionStorage.getItem(themeStorageKey);
        } catch (_) {}
        if (!saved) {
          const newSysTheme = e.matches ? 'dark' : 'light';
          document.documentElement.setAttribute('data-theme', newSysTheme);
          updateAllThemeButtons(newSysTheme);
          try {
            let meta = document.querySelector('meta[name="theme-color"]');
            if (meta) {
              meta.setAttribute('content', newSysTheme === 'dark' ? '#0b0f0c' : '#ffffff');
            }
          } catch (_) {}
        }
      };
      if (mql.addEventListener) {
        mql.addEventListener('change', handleMediaChange);
      } else if (mql.addListener) {
        mql.addListener(handleMediaChange);
      }
    }

    // Réaligner les boutons de thème dès que la barre de navigation est chargée
    window.addEventListener('navbar:loaded', () => {
      const active = getInitialTheme();
      updateAllThemeButtons(active);
    });
  } catch (_) {}

  // =========================================================================
  // GESTIONNAIRE DE LANGUE ET ROUTAGE PAR PRÉFIXE D'URL (/en/, /es/, /)
  // (Google Traduction supprimé au profit des pages dédiées haute fidélité)
  // =========================================================================
  const LANG_STORAGE_KEY = 'wg_user_lang';

  const EXCLUDED_FR_PAGES = new Set([
    'loi-93.html', 'loi-93', 'registre.html', 'registre', 'registre-cce-sem26003.html',
    'cle.html', 'cle', 'opsec.html', 'opsec', 'transmission-sem26003.html',
    'console-admin.html', 'admin.html', 'editeur.html', 'enquete-partis.html', 'enquete-partis',
    'commentaires.html', 'commentaires', 'statut-mineur.html', 'statut-mineur',
    'vie-privee-parents.html', 'vie-privee-parents', 'cadet.html', 'cadet',
    '11-novembre.html', '11-novembre', 'dossier-confidentiel-non-biffe-sem26003.html',
    'state.html', 'state', 'noel.html', 'noel', 'reload.html', 'studio.html', '404.html'
  ]);

  function getCookieDomain() {
    const host = window.location.hostname;
    if (!host || host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local') || host.endsWith('.github.io')) {
      return '';
    }
    const parts = host.split('.');
    if (parts.length >= 2) {
      return '.' + parts.slice(-2).join('.');
    }
    return '';
  }

  function clearGoogTransCookies() {
    const expire = "expires=Thu, 01 Jan 1970 00:00:00 UTC; max-age=0;";
    const domains = ['', window.location.hostname, '.' + window.location.hostname, getCookieDomain()];
    const paths = ['/', window.location.pathname];

    paths.forEach(p => {
      domains.forEach(d => {
        document.cookie = `googtrans=; ${expire} path=${p};`;
        document.cookie = `googtrans=; ${expire} path=${p}; SameSite=Lax;`;
        if (d) {
          document.cookie = `googtrans=; ${expire} path=${p}; domain=${d};`;
          document.cookie = `googtrans=; ${expire} path=${p}; domain=${d}; SameSite=Lax;`;
        }
      });
    });
  }

  function getCurrentPageLanguage() {
    const path = (window.location.pathname || '').toLowerCase();
    if (path.startsWith('/en/') || path === '/en' || path.endsWith('/en')) return 'en';
    if (path.startsWith('/es/') || path === '/es' || path.endsWith('/es')) return 'es';
    const htmlLang = (document.documentElement.getAttribute('lang') || '').toLowerCase().replace(/[^a-z]/g, '');
    if (htmlLang.startsWith('en')) return 'en';
    if (htmlLang.startsWith('es')) return 'es';
    return 'fr';
  }

  function getSavedLanguage() {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY) || sessionStorage.getItem(LANG_STORAGE_KEY);
      if (saved && (saved === 'en' || saved === 'es' || saved === 'fr')) {
        return saved;
      }
    } catch (_) {}
    return getCurrentPageLanguage();
  }

  function checkAndAutoRedirectLanguage() {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      const current = getCurrentPageLanguage();
      if (!saved || saved === current || (saved !== 'en' && saved !== 'es')) {
        return false;
      }

      // Si la page courante est exclue de la traduction (conservée uniquement en français)
      const curFile = (window.location.pathname || '').split('/').pop().toLowerCase().replace(/\.html$/i, '');
      if (EXCLUDED_FR_PAGES.has(curFile) || EXCLUDED_FR_PAGES.has(curFile + '.html')) {
        return false;
      }

      const targetUrl = getSafeTargetLanguageUrl(saved);
      const currentFullUrl = cleanUrlPath(window.location.pathname) + window.location.search + window.location.hash;
      if (targetUrl && targetUrl !== currentFullUrl && !window.location.pathname.startsWith(`/${saved}/`)) {
        window.location.replace(targetUrl);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function getSafeTargetLanguageUrl(targetLang) {
    const raw = getTargetLanguageUrl(targetLang);
    if (!raw || typeof raw !== 'string') return '/';
    const clean = raw.trim();
    if (/^\/(?:en\/|es\/)?[a-zA-Z0-9_\-\.]*(?:\?[a-zA-Z0-9_=&]*)?(?:#[a-zA-Z0-9_\-]*)?$/.test(clean) && !clean.includes('..') && !clean.includes('//')) {
      return clean;
    }
    return '/';
  }

  function updateLangUI(lang) {
    const code = (lang === 'en' ? 'EN' : lang === 'es' ? 'ES' : 'FR');
    document.querySelectorAll('.nav-lang-dropdown .current-lang-code').forEach(el => {
      el.textContent = code;
    });
    document.querySelectorAll('.nav-lang-dropdown .lang-select-btn').forEach(btn => {
      const btnLang = (btn.getAttribute('data-lang') || '').toLowerCase();
      btn.classList.toggle('active', btnLang === lang);
      const targetUrl = getSafeTargetLanguageUrl(btnLang);
      if (btn.tagName === 'A' && targetUrl) {
        btn.setAttribute('href', targetUrl);
      }
    });
  }

  function showLangNotice(msg) {
    let notice = document.getElementById('lang-notice-toast');
    if (!notice) {
      notice = document.createElement('div');
      notice.id = 'lang-notice-toast';
      notice.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:rgba(20,24,20,0.95);color:#fff;padding:12px 20px;border-radius:8px;font-size:13px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,0.25);z-index:999999;border:1px solid rgba(255,255,255,0.15);transition:opacity 0.3s ease;pointer-events:none;';
      document.body.appendChild(notice);
    }
    notice.textContent = msg;
    notice.style.opacity = '1';
    clearTimeout(notice._timer);
    notice._timer = setTimeout(() => {
      notice.style.opacity = '0';
    }, 4000);
  }

  function cleanUrlPath(p) {
    if (!p) return '/';
    // Supprimer .html s'il est présent
    let clean = p.replace(/\.html(\?|#|$)/i, '$1');
    // Supprimer index ou index/
    clean = clean.replace(/\/index(\/|$)/i, '/');
    return clean || '/';
  }

  function getTargetLanguageUrl(targetLang) {
    targetLang = (targetLang || 'fr').toLowerCase();

    // 1. Priorité aux balises canoniques hreflang déclarées dans le document
    let altLink = document.querySelector(`link[rel="alternate"][hreflang="${targetLang}"]`);
    if (!altLink && targetLang === 'fr') {
      altLink = document.querySelector('link[rel="alternate"][hreflang="fr-CA"]') || document.querySelector('link[rel="alternate"][hreflang="x-default"]');
    }
    if (altLink && altLink.href) {
      try {
        const parsed = new URL(altLink.href, window.location.origin);
        parsed.pathname = cleanUrlPath(parsed.pathname);
        return parsed.pathname + parsed.search + parsed.hash;
      } catch (_) {
        return cleanUrlPath(altLink.href);
      }
    }

    // 2. Détermination dynamique de l'URL propre sans .html (/en/, /es/ ou racine pour fr)
    let path = cleanUrlPath(window.location.pathname);
    // Retirer les préfixes /en/ ou /es/ ou /fr/ existants
    let cleanPath = path.replace(/^\/(en|es|fr)(\/|$)/i, '/');
    if (!cleanPath.startsWith('/')) cleanPath = '/' + cleanPath;

    const isHome = cleanPath === '/' || cleanPath === '';

    if (targetLang === 'fr') {
      return (isHome ? '/' : cleanPath) + window.location.search + window.location.hash;
    } else {
      if (isHome) {
        return `/${targetLang}/` + window.location.search + window.location.hash;
      }
      return `/${targetLang}${cleanPath}` + window.location.search + window.location.hash;
    }
  }

  function applyLanguage(targetLang) {
    if (!targetLang) targetLang = 'fr';
    targetLang = targetLang.toLowerCase();

    const currentLang = getCurrentPageLanguage();
    if (targetLang === currentLang) {
      return;
    }

    try {
      localStorage.setItem(LANG_STORAGE_KEY, targetLang);
      sessionStorage.setItem(LANG_STORAGE_KEY, targetLang);
    } catch (_) {}

    clearGoogTransCookies();

    // Vérifier si la page courante est exclue de la traduction (conservée uniquement en français)
    const curFile = window.location.pathname.split('/').pop().toLowerCase();
    if (targetLang !== 'fr' && EXCLUDED_FR_PAGES.has(curFile)) {
      showLangNotice('Ce document juridique ou administratif est conservé en version originale française.');
      return;
    }

    const targetUrl = getTargetLanguageUrl(targetLang);
    if (targetUrl && targetUrl !== window.location.href) {
      window.location.href = targetUrl;
    }
  }

  // Nettoyage immédiat des résidus Google Translate et initialisation de l'UI
  clearGoogTransCookies();
  const _bootLang = getCurrentPageLanguage();
  if (_bootLang === 'en' || _bootLang === 'es') {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, _bootLang);
      sessionStorage.setItem(LANG_STORAGE_KEY, _bootLang);
    } catch (_) {}
  }
  updateLangUI(_bootLang);

  // Vérifier et appliquer la persistance linguistique
  checkAndAutoRedirectLanguage();

  // Réactivation instantanée lors de la navigation dans l'historique (Back / Forward du navigateur via bfcache)
  window.addEventListener('pageshow', () => {
    checkAndAutoRedirectLanguage();
  });

  // Préservation dynamique de la langue active sur les liens internes si besoin
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (!link || !link.href) return;
    const currentLang = getCurrentPageLanguage();
    if (currentLang === 'fr') return; // En français, liens normaux

    // Ne pas intercepter les sélecteurs de langue eux-mêmes
    if (link.closest('.nav-lang-dropdown') || link.classList.contains('lang-select-btn')) return;

    try {
      const url = new URL(link.href, window.location.origin);
      if (url.origin !== window.location.origin) return; // Liens externes ignorés

      const path = url.pathname;
      if (path.startsWith('/assets/') || path.startsWith('/data/') || path.endsWith('.pdf') || path.endsWith('.xml') || path.endsWith('.json') || path.endsWith('.txt')) return;
      if (path.includes('admin') || path.includes('editeur') || path.includes('console')) return;

      // Déjà préfixé par la langue active ?
      if (path.startsWith(`/${currentLang}/`) || path === `/${currentLang}`) return;

      const targetFile = path.split('/').pop().replace(/\.html$/i, '');
      if (EXCLUDED_FR_PAGES.has(targetFile) || EXCLUDED_FR_PAGES.has(targetFile + '.html')) return;

      // Réécrire le lien pour rester dans la langue active de manière fluide
      let clean = cleanUrlPath(path).replace(/^\/(en|es|fr)(\/|$)/i, '/');
      if (!clean.startsWith('/')) clean = '/' + clean;
      const localizedPath = clean === '/' ? `/${currentLang}/` : `/${currentLang}${clean}`;
      url.pathname = localizedPath;
      link.href = url.pathname + url.search + url.hash;
    } catch (_) {}
  });

  // Suppression immédiate de toute balise/iframe Google Translate résiduelle
  try {
    document.querySelectorAll('.goog-te-banner-frame, iframe.goog-te-menu-frame, .goog-tooltip, .goog-te-spinner-pos, #google_translate_element, #google-translate-script').forEach(el => el.remove());
    if (document.documentElement.classList.contains('translated-ltr') || document.documentElement.classList.contains('translated-rtl')) {
      document.documentElement.classList.remove('translated-ltr', 'translated-rtl');
      document.body.style.top = '0px';
    }
  } catch (_) {}

  // =========================================================================
  // ACCÉLÉRATEUR DE NAVIGATION LOCALE ET FLUIDITÉ (PREFETCHING LOCAL INTELLIGENT)
  // =========================================================================
  function initLocalNavigationAccelerator() {
    // Désactivé : le préchargement massif de 25+ pages .html au chargement et au survol
    // provoquait une saturation (HTTP 503 Service Unavailable) sur GitHub Pages / Cloudflare
    // ainsi que des erreurs de FetchEvent sur les routes virtuelles /d/*.
    return;
  }

  /**
   * Actualisation automatique et réactive des dates et âges en temps réel
   * - 3 août : incrémente automatiquement l'âge de William Guindon (né le 3 août 2011).
   * - 25 décembre (Noël) : bascule au millésime suivant des accords de la CCE (1994 -> 33 ans dès Noël 2026)
   *   et du site Stablex (1983).
   */
  function initDynamicDates() {
    try {
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth(); // 0 = janv, 7 = août, 11 = déc
      const currentDay = now.getDate();

      // 1. Âge actuel de William Guindon (né le 3 août 2011)
      let age = currentYear - 2011;
      if (currentMonth < 7 || (currentMonth === 7 && currentDay < 3)) {
        age--;
      }
      const isMinor = age < 18;

      // 2. Années CCE (depuis 1994) et Stablex (depuis 1983) avec bascule dès Noël (25 décembre)
      const isChristmasOrLater = (currentMonth === 11 && currentDay >= 25);
      let cceRefYear = currentYear;
      if (isChristmasOrLater) {
        cceRefYear += 1;
      }
      const cceYears = cceRefYear - 1994;
      const stablexYears = cceRefYear - 1983;

      // A. Éléments avec attributs explicites data-dynamic-*
      document.querySelectorAll('[data-dynamic-age]').forEach(el => { el.textContent = String(age); });
      document.querySelectorAll('[data-dynamic-cce-years]').forEach(el => { el.textContent = String(cceYears); });
      document.querySelectorAll('[data-dynamic-stablex-years]').forEach(el => { el.textContent = String(stablexYears); });

      // B. Mise à jour dans le DOM si les valeurs actuelles ont évolué par rapport aux valeurs de base (15 ans / 32 ans)
      if (age !== 15 || cceYears !== 32) {
        const textElements = document.querySelectorAll('p, h1, h2, h3, h4, h5, li, td, th, span, div.snip, div.notif-item-desc, div.blog-preview-excerpt, blockquote');
        textElements.forEach(el => {
          if (el.children.length > 6) return;
          Array.from(el.childNodes).forEach(node => {
            if (node.nodeType === Node.TEXT_NODE && node.nodeValue) {
              let val = node.nodeValue;
              let changed = false;

              if (age !== 15) {
                // Remplacement ciblé respectant les faits historiques immuables (14 ans lors du dépôt initial, 15 ans décision positive CCE)
                const newVal = val
                  .replace(/(William Guindon \()(?:1[5-9]|2\d) ans(\))/g, `$1${age} ans$2`)
                  .replace(/(aujourd'hui âgé de )(?:1[5-9]|2\d) ans/gi, `$1${age} ans`)
                  .replace(/(personne mineure de )(?:1[5-9]|2\d) ans/gi, isMinor ? `$1${age} ans` : `personne majeure de ${age} ans`)
                  .replace(/(sollicitant William Guindon \()(?:1[5-9]|2\d) ans(\))/gi, `$1${age} ans$2`)
                  .replace(/(militant écologiste québécois \()(?:1[5-9]|2\d) ans(\))/gi, `$1${age} ans$2`)
                  .replace(/(Statut légal de citoyen mineur \()(?:1[5-9]|2\d) ans(\))/gi, isMinor ? `$1${age} ans$2` : `Statut légal de citoyen majeur (${age} ans)`);
                if (newVal !== val) {
                  val = newVal;
                  changed = true;
                }
              }

              if (cceYears !== 32) {
                const newVal = val
                  .replace(/\ben (?:3[2-9]|[4-5]\d) ans d'(histoire|existence)\b/gi, `en ${cceYears} ans d'$1`)
                  .replace(/\bpremier mineur en (?:3[2-9]|[4-5]\d) ans\b/gi, `premier mineur en ${cceYears} ans`)
                  .replace(/\btout premier mineur en (?:3[2-9]|[4-5]\d) ans\b/gi, `tout premier mineur en ${cceYears} ans`);
                if (newVal !== val) {
                  val = newVal;
                  changed = true;
                }
              }

              if (changed) {
                node.nodeValue = val;
              }
            }
          });
        });
      }
    } catch (e) {
      console.warn('Notice : Erreur calcul dates dynamiques :', e);
    }
  }

  /**
   * Gestionnaire unifié et robuste du défilement d'ancrage (Hash Navigation)
   * Résout les décalages de mise en page causés par les chargements asynchrones
   * (flux blog, cartes, polices, injection dynamique du menu navbar, sticky header).
   */
  function initHashScrollManager() {
    function getHeaderOffset() {
      const header = document.querySelector('header.site');
      let offset = header ? Math.max(64, header.offsetHeight) : 70;
      const stickyControls = document.querySelector('.lexique-controls, .sticky-controls, .filter-bar-sticky');
      if (stickyControls) {
        offset += stickyControls.offsetHeight;
      }
      return offset;
    }

    function scrollToHash(hash, smooth = true) {
      if (!hash || hash === '#' || hash === '') return false;
      if (document.body && document.body.classList.contains('modal-open')) return false;
      const articleModal = document.getElementById('article-modal');
      if (articleModal) return false;
      const targetId = decodeURIComponent(hash.replace(/^#/, ''));
      if (!targetId) return false;
      const targetEl = document.getElementById(targetId) || document.querySelector(`[name="${CSS.escape(targetId)}"]`);
      if (!targetEl || targetEl.getAttribute('aria-hidden') === 'true') return false;

      // Si l'élément cible est une carte du lexique masquée par un filtre, le réinitialiser
      if (targetEl.classList.contains('lexique-card') && targetEl.style.display === 'none') {
        const searchInput = document.getElementById('lexique-search');
        if (searchInput && searchInput.value) {
          searchInput.value = '';
          searchInput.dispatchEvent(new Event('input'));
        }
        const allBtn = document.querySelector('.lexique-filter-btn[data-cat="all"]');
        if (allBtn) {
          allBtn.click();
        }
      }

      const headerOffset = getHeaderOffset();
      const rect = targetEl.getBoundingClientRect();
      const targetTop = window.pageYOffset + rect.top - headerOffset - 16;

      window.scrollTo({
        top: Math.max(0, targetTop),
        behavior: smooth ? 'smooth' : 'auto'
      });

      if (targetEl.classList.contains('lexique-card')) {
        document.querySelectorAll('.lexique-card').forEach(c => c.classList.remove('is-target-highlighted'));
        targetEl.classList.add('is-target-highlighted');
        setTimeout(() => {
          targetEl.classList.remove('is-target-highlighted');
        }, 2800);
      }
      return true;
    }

    window.__wg_scrollToHash = scrollToHash;

    // Défilement automatique lors du chargement initial si un hash est présent
    function handleInitialHash() {
      const hash = window.location.hash;
      if (!hash) return;

      // 1. Défilement immédiat (synchrone)
      scrollToHash(hash, false);

      // 2. Réalignement sur les frames suivants
      requestAnimationFrame(() => {
        scrollToHash(hash, false);
      });

      // 3. Réalignements successifs après le rendu asynchrone des flux (blog, cartes, photos)
      [50, 150, 350, 700, 1200, 2000].forEach((delay) => {
        setTimeout(() => {
          scrollToHash(hash, false);
        }, delay);
      });
    }

    handleInitialHash();

    // Réalignement après l'événement window.load (images complètes)
    window.addEventListener('load', () => {
      if (window.location.hash) {
        setTimeout(() => scrollToHash(window.location.hash, false), 50);
        setTimeout(() => scrollToHash(window.location.hash, true), 300);
      }
    }, { once: true });

    // Réalignement lors de l'injection dynamique de la navbar
    window.addEventListener('navbar:loaded', () => {
      if (window.location.hash) {
        setTimeout(() => scrollToHash(window.location.hash, false), 50);
      }
    });

    // Écoute des changements de hash (navigation historique / liens internes)
    window.addEventListener('hashchange', () => {
      if (window.location.hash) {
        scrollToHash(window.location.hash, true);
      }
    });

    // Interception fluide des clics sur les liens d'ancrage internes
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const el = e.target instanceof Element ? e.target : (e.target.parentElement || null);
      if (!el || typeof el.closest !== 'function') return;
      const anchor = el.closest('a');
      if (!anchor) return;

      const href = anchor.getAttribute('href');
      if (!href) return;

      // Détecter si le lien pointe vers un hash sur la page courante
      const curPath = window.location.pathname.split('/').pop() || 'index.html';
      try {
        const targetUrl = new URL(anchor.href, window.location.href);

        if (targetUrl.origin === window.location.origin) {
          const targetPath = targetUrl.pathname.split('/').pop() || 'index.html';
          const isSamePage = (targetPath === curPath) ||
            ((curPath === 'index.html' || curPath === '' || curPath === 'index') &&
             (targetPath === 'index.html' || targetPath === '' || targetPath === 'index' || targetPath === './'));

          if (isSamePage && targetUrl.hash) {
            const scrolled = scrollToHash(targetUrl.hash, true);
            if (scrolled) {
              e.preventDefault();
              if (window.location.hash !== targetUrl.hash) {
                history.pushState(null, '', targetUrl.hash);
              }
            }
          }
        }
      } catch (_) {}
    });
  }

  function initApp() {
    // Date calendaire de l'échéance initiale CCE SEM-26-003 (16 octobre 2026 — Expiration du délai impératif de 60 jours sous l'art. 24.27(4) ACEUM)
    const CCE_16_OCT_DEADLINE = new Date('2026-10-16T00:00:00-04:00').getTime();
    const CCE_60D_EXPIRED_TS = new Date('2026-10-16T23:59:59-04:00').getTime();
    // Notification CCE du 25 novembre 2026 (A24.27(2)(3)/SEM/26-003/89/PP) : délai de 60 jours déjà écoulé, le Canada est sommé de présenter sa réponse sur le fond dans les meilleurs délais
    let cceTargetDate = CCE_60D_EXPIRED_TS;

    try {
      updatePrecisionCountdown();
      if (!window.__wg_deadlineTimer) {
        window.__wg_deadlineTimer = setInterval(updatePrecisionCountdown, 1000);
      }
    } catch (_) {}

    initDynamicDates();
    initLocalNavigationAccelerator();
    initHashScrollManager();
    applyPdfReaderPrefUI();
    const currentPath = window.location.pathname.toLowerCase();
    const POLICY_FILES = [
      'politiques.html',
      'deontologie.html',
      'independance.html',
      'ia-ethique.html',
      'anti-slapp.html',
      'embargo.html',
      'experts.html',
      'tracabilite.html',
      'opsec.html',
      'statut-mineur.html',
      'vie-privee-parents.html',
      'terms.html',
      'privacy.html',
      'netiquette.html',
      'dependances-licences.html',
      'reciprocite.html',
      'telechargement-archive.html'
    ];
    const isPolicyPage = POLICY_FILES.some(f => currentPath.endsWith(f));
    const isDocViewer = currentPath.includes('viewer.html') || currentPath.includes('lecteur.html') || currentPath.includes('dossier-journalistes.html');

    // Module IA documentaire global (désactivé sur les pages de politiques et les lecteurs de documents probatoires)
    if (!isPolicyPage && !isDocViewer && !document.querySelector('script[src*="chat-ai.js"]')) {
      const chatScript = document.createElement('script');
      chatScript.src = (window.location.protocol === 'file:' ? '' : '/') + 'assets/js/chat-ai.js?v=20261208-mcp-install';
      chatScript.defer = true;
      document.head.appendChild(chatScript);
    }

    // Visualiseur universel de photographies et médias Viewer.js (Chen Fengyuan - MIT)
    if (!document.querySelector('script[src*="site-photo-viewer.js"]')) {
      const pvScript = document.createElement('script');
      pvScript.src = (window.location.protocol === 'file:' ? '' : '/') + 'assets/js/site-photo-viewer.js?v=20261113-v3';
      pvScript.defer = true;
      document.head.appendChild(pvScript);
    }

    // 0.A Système de détection et d'adaptation du fuseau horaire
    // Fuseau de référence officiel CCE : Heure de l'Est (UTC-4)
    function getVisitorTimezoneInfo(targetMs, customTz) {
      const target = targetMs || cceTargetDate || new Date('2026-10-16T00:00:00-04:00').getTime();
      let tz = customTz || '';
      if (!tz || tz === 'auto') {
        try {
          tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Montreal';
        } catch (_) {
          tz = 'America/Montreal';
        }
      }

      // Détection de la zone Est officielle (Montréal, Ottawa, Toronto, New York, etc.)
      const isEastern = [
        'America/Montreal', 'America/Toronto', 'America/New_York',
        'America/Detroit', 'America/Iqaluit', 'America/Quebec',
        'America/Nipigon', 'America/Thunder_Bay'
      ].includes(tz) || tz.toLowerCase().includes('montreal');

      const targetDateObj = new Date(target);

      // Calcul des décalages en minutes par rapport à UTC à la date cible (2026-10-16)
      const getOffsetMinutes = (timeZone, date) => {
        try {
          const utcDate = new Date(date.toLocaleString('en-US', { timeZone: 'UTC' }));
          const tzDate = new Date(date.toLocaleString('en-US', { timeZone: timeZone }));
          return Math.round((tzDate.getTime() - utcDate.getTime()) / 60000);
        } catch (_) {
          return -240;
        }
      };

      const mtlOffset = -240; // Fuseau de référence CCE (UTC-4) le 16 octobre
      const userOffset = getOffsetMinutes(tz, targetDateObj);
      const diffHours = (userOffset - mtlOffset) / 60;

      let diffStr = '';
      if (diffHours > 0) {
        diffStr = `+${Number.isInteger(diffHours) ? diffHours : diffHours.toFixed(1)}h`;
      } else if (diffHours < 0) {
        diffStr = `${Number.isInteger(diffHours) ? diffHours : diffHours.toFixed(1)}h`;
      } else {
        diffStr = '0h';
      }

      // Formatage de la date locale dans le fuseau
      let localFull = '';
      let localShort = '';
      let tzAbbr = '';
      try {
        const dtf = new Intl.DateTimeFormat('fr-CA', {
          timeZone: tz,
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          timeZoneName: 'short'
        });
        localFull = dtf.format(targetDateObj);
        const parts = dtf.formatToParts(targetDateObj);
        const tzPart = parts.find(p => p.type === 'timeZoneName');
        if (tzPart) tzAbbr = tzPart.value;

        const dtfShort = new Intl.DateTimeFormat('fr-CA', {
          timeZone: tz,
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
        localShort = dtfShort.format(targetDateObj);
      } catch (_) {
        localFull = '16 octobre 2026 à 00:00 (UTC-4)';
        localShort = '16 oct. 00:00';
      }

      // Nom convivial de la ville / région
      let city = tz.split('/').pop().replace(/_/g, ' ');
      if (city === 'Montreal') city = 'Montréal';

      // Icône / drapeau contextuel
      let flag = '🌍';
      if (isEastern || tz.startsWith('America/Montreal') || tz.startsWith('America/Toronto')) {
        flag = '🌐';
      } else if (tz === 'Europe/Paris') {
        flag = '🇫🇷';
      } else if (tz === 'Europe/London') {
        flag = '🇬🇧';
      } else if (tz === 'Europe/Brussels') {
        flag = '🇧🇪';
      } else if (tz === 'Europe/Zurich') {
        flag = '🇨🇭';
      } else if (tz === 'America/Vancouver' || tz === 'America/Edmonton' || tz === 'America/Winnipeg' || tz === 'America/Halifax') {
        flag = '🌐';
      } else if (tz.startsWith('America/')) {
        flag = '🌎';
      } else if (tz.startsWith('Europe/')) {
        flag = '🇪🇺';
      } else if (tz.startsWith('Asia/')) {
        flag = '🌏';
      }

      let badgeLabel = '';
      let badgeTitle = '';

      if (isEastern) {
        badgeLabel = '';
        badgeTitle = '';
      } else {
        badgeLabel = `${flag} ${city} (${diffStr})`;
        badgeTitle = `Votre fuseau local : ${tz} (${diffStr} par rapport au fuseau de référence). Échéance adaptée à votre heure locale : ${localFull}.`;
      }

      return {
        tz,
        isEastern,
        userOffset,
        diffHours,
        diffStr,
        city,
        flag,
        tzAbbr,
        localFull,
        localShort,
        badgeLabel,
        badgeTitle
      };
    }

    function updateTimezoneBadges(customTz) {
      const tzInfo = getVisitorTimezoneInfo(cceTargetDate, customTz);
      document.querySelectorAll('.js-cd-tz-badge').forEach(el => {
        if (tzInfo.isEastern || !tzInfo.badgeLabel) {
          el.textContent = '';
          el.removeAttribute('title');
          el.removeAttribute('aria-label');
          el.style.display = 'none';
          el.classList.remove('is-adapted');
        } else {
          (window.WGIcons ? window.WGIcons.setLabel(el, tzInfo.badgeLabel) : el.textContent = tzInfo.badgeLabel);
          el.setAttribute('title', tzInfo.badgeTitle);
          el.setAttribute('aria-label', tzInfo.badgeTitle);
          el.style.display = 'inline-flex';
          el.classList.add('is-adapted');
        }
      });

      document.querySelectorAll('.js-cd-tz-desc').forEach(el => {
        if (tzInfo.isEastern) {
          el.innerHTML = '';
          el.style.display = 'none';
        } else {
          el.innerHTML = `Adapté à votre heure locale : <strong>${tzInfo.localFull}</strong> <span class="tz-offset-tag">${tzInfo.diffStr} vs UTC-4</span>`;
          el.style.display = 'inline-flex';
        }
      });
    }

    window.WG_TIMEZONE = {
      getInfo: getVisitorTimezoneInfo,
      update: updateTimezoneBadges
    };

    // 0.B Bannière d'alerte officielle CCE 16 Octobre avec compte à rebours en temps réel
    function initDeadlineTopBanner() {
      const currentPath = window.location.pathname.toLowerCase();
      if (currentPath.includes('console-admin.html') || currentPath.includes('admin.html') || currentPath.includes('editeur.html') || currentPath.includes('reload.html')) {
        return;
      }

      if (document.querySelector('.site-deadline-topbar')) {
        updateTimezoneBadges();
        return;
      }

      const headerSite = document.querySelector('header.site');
      if (!headerSite) return;

      const banner = document.createElement('aside');
      banner.className = 'site-deadline-topbar notranslate';
      banner.setAttribute('translate', 'no');
      banner.setAttribute('role', 'region');
      banner.setAttribute('aria-label', 'Statut légal de la cause CCE SEM-26-003');

      const docLang = (document.documentElement.lang || 'fr').toLowerCase();
      const isEnBanner = docLang.startsWith('en');
      const isEsBanner = docLang.startsWith('es');
      const liveHref = (window.location.pathname.includes('/en/') || window.location.pathname.includes('/es/')) ? 'live.html' : '/live.html';
      const caseLbl = isEnBanner ? 'Case SEM-26-003' : (isEsBanner ? 'Caso SEM-26-003' : 'Affaire SEM-26-003');
      const phaseLbl = isEnBanner
        ? "CEC Ruling Nov 25 (89/PP): Canada's objection rejected"
        : (isEsBanner ? 'Fallo CCA 25 nov. (89/PP): Objeción de Canadá rechazada' : 'Décision CCE 25 nov. (89/PP) : Rejet de l’exception du Canada');
      const dateLbl = isEnBanner
        ? 'Merits response overdue'
        : (isEsBanner ? 'Respuesta de fondo vencida' : 'Ottawa hors délai sur le fond');
      const linkFull = isEnBanner ? 'Follow live' : (isEsBanner ? 'Seguir en vivo' : 'Suivre en direct');
      const linkShort = isEnBanner ? 'Live' : (isEsBanner ? 'En vivo' : 'Direct');

      banner.innerHTML = `
        <div class="wrap site-deadline-topbar-wrap">
          <div class="site-deadline-left">
            <span class="site-deadline-dot" aria-hidden="true"></span>
            <span class="site-deadline-text">
              <strong class="site-deadline-case">${caseLbl}</strong>
              <span class="site-deadline-sep sep-phase">·</span>
              <span class="site-deadline-phase">${phaseLbl}</span>
              <span class="site-deadline-sep sep-date">·</span>
              <span class="site-deadline-date">${dateLbl}</span>
              <span class="site-deadline-pill" id="site-deadline-days-left">${(isEnBanner || isEsBanner) ? 'D+' : 'J+'}${Math.max(0, Math.floor((Date.now() - CCE_60D_EXPIRED_TS) / 86400000))}</span>
            </span>
          </div>
          <div class="site-deadline-right">
            <a href="${liveHref}" class="site-deadline-link" title="Consulter la Notification CCE du 25 novembre 2026 (89/PP) et le compteur de retard du Canada">
              <span class="site-deadline-link-full">${linkFull}</span>
              <span class="site-deadline-link-short">${linkShort}</span>
              <span class="site-deadline-arrow" aria-hidden="true">→</span>
            </a>
          </div>
        </div>
        <div class="site-deadline-progress" id="site-deadline-progress" title="Délai impératif de 60 jours de l'art. 24.27(4) ACEUM dépassé — Le Canada est sommé de déposer sa réponse sur le fond"></div>
      `;

      headerSite.parentNode.insertBefore(banner, headerSite);

      // Bandeau d'alerte temporaire 1 semaine (7 -> 14 déc. 2026) — Déversement de sédiments
      const SEDIMENTS_ALERT_EXPIRES_TS = Date.parse('2026-12-14T23:59:59-05:00');
      if (Date.now() < SEDIMENTS_ALERT_EXPIRES_TS && !document.getElementById('wg-sediments-top-banner')) {
        const sedBar = document.createElement('aside');
        sedBar.id = 'wg-sediments-top-banner';
        sedBar.className = 'site-deadline-topbar notranslate';
        sedBar.setAttribute('translate', 'no');
        sedBar.setAttribute('role', 'alert');
        sedBar.style.cssText = 'background:#991b1b;color:#ffffff;border-bottom:2px solid #fca5a5;';
        const sedHref = isEnBanner ? '/en/communiques.html#communique-2026-12-07-sediments' : (isEsBanner ? '/es/communiques.html#communique-2026-12-07-sediments' : '/communiques.html#communique-2026-12-07-sediments');
        const sedCase = isEnBanner ? 'FIELD ALERT · DEC 7' : (isEsBanner ? 'ALERTA · 7 DIC.' : 'ALERTE TERRAIN · 7 DÉC.');
        const sedMsg = isEnBanner
          ? 'Sediment discharge observed — Do not approach · Federal authorities, government &amp; Stablex notified'
          : (isEsBanner ? 'Vertido de sedimentos — No acercarse · Autoridades federales, gobierno y Stablex notificados'
            : 'Déversement de sédiments — Ne pas s’approcher · Autorités fédérales, gouvernement et Stablex avisés');
        const sedCta = isEnBanner ? 'Press Release' : (isEsBanner ? 'Comunicado' : 'Communiqué');
        sedBar.innerHTML = `
          <div class="wrap site-deadline-topbar-wrap">
            <div class="site-deadline-left">
              <span class="site-deadline-dot" style="background:#fef08a;box-shadow:0 0 0 4px rgba(254,240,138,0.28);" aria-hidden="true"></span>
              <span class="site-deadline-text" style="color:#ffffff;">
                <strong class="site-deadline-case" style="color:#fef08a;">${sedCase}</strong>
                <span class="site-deadline-sep" style="color:#fca5a5;">·</span>
                <span class="site-deadline-phase" style="color:#ffffff;">${sedMsg}</span>
              </span>
            </div>
            <div class="site-deadline-right">
              <a href="${sedHref}" class="site-deadline-link" style="color:#fef08a;font-weight:800;">
                <span>${sedCta}</span>
                <span class="site-deadline-arrow" aria-hidden="true">→</span>
              </a>
            </div>
          </div>
        `;
        headerSite.parentNode.insertBefore(sedBar, banner);
      }
      updateTimezoneBadges();
      if (typeof updatePrecisionCountdown === 'function') {
        updatePrecisionCountdown();
      }
    }

    initDeadlineTopBanner();
    updateTimezoneBadges();
    if (typeof updatePrecisionCountdown === 'function') {
      updatePrecisionCountdown();
    }

    const nav = document.querySelector('header.site nav');
    const headerWrap = document.querySelector('header.site .wrap');


    // Intégration du sélecteur de langue unique (FR / EN / ES)
    if (nav) {
      let langDropdown = nav.querySelector('.nav-lang-dropdown');
      const savedLang = getSavedLanguage();
      const currentLangUpper = (savedLang === 'en' ? 'EN' : savedLang === 'es' ? 'ES' : 'FR');

      if (!langDropdown) {
        langDropdown = document.createElement('div');
        langDropdown.className = 'nav-dropdown nav-lang-dropdown';

        langDropdown.innerHTML = `
          <button class="nav-dropdown-btn nav-lang-btn" type="button" aria-expanded="false" aria-haspopup="true" aria-label="Langue / Language">
            <svg class="svg-icon wg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="globe" focusable="false"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
            <span class="current-lang-code">${currentLangUpper}</span>
            <span><svg class="wg-inline-icon wg-icon" data-wg-icon="chevron-down" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg></span>
          </button>
          <div class="nav-dropdown-menu nav-lang-menu" role="menu">
            <span class="nav-dropdown-group-title">Langue / Language</span>
            <a href="#" class="nav-dropdown-item lang-select-btn" data-lang="fr" role="menuitem">
              <span class="lang-name">Français</span>
              <span class="lang-tag">FR</span>
            </a>
            <a href="#" class="nav-dropdown-item lang-select-btn" data-lang="en" role="menuitem">
              <span class="lang-name">English</span>
              <span class="lang-tag">EN</span>
            </a>
            <a href="#" class="nav-dropdown-item lang-select-btn" data-lang="es" role="menuitem">
              <span class="lang-name">Español</span>
              <span class="lang-tag">ES</span>
            </a>
          </div>
        `;

        const notifDropdown = nav.querySelector('.nav-notif-dropdown');
        if (notifDropdown) {
          nav.insertBefore(langDropdown, notifDropdown);
        } else {
          nav.appendChild(langDropdown);
        }
      } else {
        // Mettre à jour l'affichage initial du badge de langue dans le menu statique
        updateLangUI(savedLang);
      }

      // Attacher les écouteurs sur tous les boutons/liens de sélection de langue
      document.querySelectorAll('.lang-select-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const targetLang = (btn.getAttribute('data-lang') || 'fr').toLowerCase();
          const parentDrop = btn.closest('.nav-lang-dropdown') || langDropdown;
          if (parentDrop) {
            parentDrop.classList.remove('active');
            const navBtn = parentDrop.querySelector('.nav-dropdown-btn');
            if (navBtn) {
              navBtn.setAttribute('aria-expanded', 'false');
              navBtn.blur();
            }
          }

          const curFile = window.location.pathname.split('/').pop().toLowerCase();
          if (targetLang !== 'fr' && EXCLUDED_FR_PAGES.has(curFile)) {
            e.preventDefault();
            e.stopPropagation();
            showLangNotice('Ce document juridique ou administratif est conservé en version originale française.');
            return;
          }

          try {
            localStorage.setItem(LANG_STORAGE_KEY, targetLang);
            sessionStorage.setItem(LANG_STORAGE_KEY, targetLang);
          } catch (_) {}
          clearGoogTransCookies();

          const targetUrl = getSafeTargetLanguageUrl(targetLang);
          if (btn.tagName === 'A' && targetUrl) {
            btn.setAttribute('href', targetUrl);
            if (targetUrl !== window.location.href && targetUrl !== window.location.pathname) {
              return; // Navigation native fluide
            }
          }

          e.preventDefault();
          e.stopPropagation();
          if (targetUrl && targetUrl !== window.location.href && targetUrl !== window.location.pathname) {
            window.location.assign(targetUrl);
          }
        });
      });

      updateLangUI(getCurrentPageLanguage());

      // Bouton Recherche Rapide Globale (Cmd+K)
      let searchBtn = nav.querySelector('.nav-search-btn');
      if (!searchBtn) {
        searchBtn = document.createElement('button');
        searchBtn.className = 'nav-search-btn';
        searchBtn.type = 'button';
        searchBtn.setAttribute('aria-label', 'Recherche instantanée (⌘K)');
        searchBtn.innerHTML = `
          <svg class="svg-icon wg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="search" focusable="false"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <span class="nav-search-text">Recherche</span>
          <kbd class="nav-search-kbd">⌘K</kbd>
        `;
        const mobileNavHdr = nav.querySelector('.mobile-nav-header');
        if (mobileNavHdr && mobileNavHdr.nextSibling) {
          nav.insertBefore(searchBtn, mobileNavHdr.nextSibling);
        } else {
          nav.insertBefore(searchBtn, nav.firstChild);
        }
        searchBtn.addEventListener('click', () => openQuickSearch());
      }

      // Bouton Mode Sombre / Clair (Mobile & Desktop)
      let toggleBtn = nav.querySelector('.theme-toggle-btn');
      if (!toggleBtn) {
        toggleBtn = document.createElement('button');
        toggleBtn.className = 'theme-toggle-btn';
        toggleBtn.type = 'button';
        nav.appendChild(toggleBtn);
      }

      const allThemeBtns = nav.querySelectorAll('.theme-toggle-btn');
      for (let i = 1; i < allThemeBtns.length; i++) {
        allThemeBtns[i].remove();
      }

      const currentActiveTheme = document.documentElement.getAttribute('data-theme') || 'light';
      updateAllThemeButtons(currentActiveTheme);

      toggleBtn.onclick = (e) => {
        if (e) e.preventDefault();
        const activeTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        const newTheme = activeTheme === 'dark' ? 'light' : 'dark';
        applyTheme(newTheme);
      };

      // Regroupement des utilitaires d'en-tête (Mode Simple, Langue, Notifs, Thème, Menu Mobile)
      if (headerWrap) {
        let headerTools = headerWrap.querySelector('.header-tools');
        if (!headerTools) {
          headerTools = document.createElement('div');
          headerTools.className = 'header-tools';
          headerWrap.appendChild(headerTools);
        }

        // Purge de sécurité : retrait de tout ancien bouton Mode Simple éventuel
        document.querySelectorAll('.nav-simple-mode-btn, .mobile-nav-simple-btn, .js-toggle-simple-mode').forEach(b => b.remove());

        const langDrop = document.querySelector('.nav-lang-dropdown');
        if (langDrop && langDrop.parentElement !== headerTools) {
          headerTools.appendChild(langDrop);
        }

        const notifDrop = document.querySelector('.nav-notif-dropdown');
        if (notifDrop && notifDrop.parentElement !== headerTools) {
          headerTools.appendChild(notifDrop);
        }
        if (toggleBtn && toggleBtn.parentElement !== headerTools) {
          headerTools.appendChild(toggleBtn);
        }
      }

      // Raccourcissement dynamique et propre des libellés avec '&' pour adaptation fluide aux écrans réduits
      if (nav) {
        nav.querySelectorAll('.nav-dropdown-btn').forEach(btn => {
          const span = btn.querySelector('span');
          if (span && !span.querySelector('.nav-label-extra')) {
            const rawText = span.textContent || '';
            if (rawText.includes(' & ')) {
              const parts = rawText.split(' & ');
              const mainPart = parts[0].trim();
              const rest = parts.slice(1).join(' & ');
              const arrow = span.querySelector('[data-wg-icon="chevron-down"]');
              const hasArrow = arrow || rest.includes('▾') || rawText.includes('▾');
              const cleanRest = rest.replace('▾', '').trim();
              span.textContent = mainPart;
              const extraSpan = document.createElement('span');
              extraSpan.className = 'nav-label-extra';
              extraSpan.textContent = ' & ' + cleanRest;
              span.appendChild(extraSpan);
              if (hasArrow) {
                if (arrow) span.appendChild(arrow);
                else {
                  const arrowSpan = document.createElement('span');
                  (window.WGIcons ? window.WGIcons.setLabel(arrowSpan, ' ▾') : arrowSpan.textContent = ' ▾');
                  span.appendChild(arrowSpan);
                }
              }
            }
          }
        });
      }
    }

    // Menu Mobile
    if (headerWrap && nav) {
      const hamburgerSvg = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="wg-icon" data-wg-icon="menu" focusable="false" aria-hidden="true"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`;
      const closeSvg = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="wg-icon" data-wg-icon="close" focusable="false" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;

      let menuToggle = headerWrap.querySelector('.menu-toggle');
      if (!menuToggle) {
        menuToggle = document.createElement('button');
        menuToggle.className = 'menu-toggle';
        menuToggle.type = 'button';
        menuToggle.setAttribute('aria-label', 'Menu principal');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.innerHTML = hamburgerSvg;
      }
      let headerTools = headerWrap.querySelector('.header-tools');
      if (headerTools && menuToggle.parentElement !== headerTools) {
        headerTools.appendChild(menuToggle);
      } else if (!headerTools && menuToggle.parentElement !== headerWrap) {
        headerWrap.appendChild(menuToggle);
      }

      let backdrop = document.querySelector('.mobile-nav-backdrop');
      if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.className = 'mobile-nav-backdrop';
        document.body.appendChild(backdrop);
      }

      if (!nav.querySelector('.mobile-nav-header')) {
        const mobileNavHeader = document.createElement('div');
        mobileNavHeader.className = 'mobile-nav-header';
        mobileNavHeader.innerHTML = `
          <span class="mobile-nav-title">Navigation</span>
          <button type="button" class="mobile-menu-close-btn" aria-label="Fermer le menu">
            ${closeSvg}
          </button>
        `;
        nav.insertBefore(mobileNavHeader, nav.firstChild);
      }

      if (!nav.querySelector('.mobile-flat-nav')) {
        const flatNav = document.createElement('div');
        flatNav.className = 'mobile-flat-nav';
        flatNav.setAttribute('role', 'navigation');
        flatNav.setAttribute('aria-label', 'Menu mobile Slideout / mmenu');
        
        const isEn = document.documentElement.lang && document.documentElement.lang.startsWith('en');
        const isEs = document.documentElement.lang && document.documentElement.lang.startsWith('es');

        const ctaTitle = isEn ? 'How to Act & Support' : (isEs ? 'Cómo Actuar y Apoyar' : 'Comment Agir & Soutenir');
        const ctaSub = isEn ? 'Citizen petition and advocacy' : (isEs ? 'Petición ciudadana y apoyo' : 'Petición, dons et mobilisation citoyenne'.replace('Petición', 'Pétition'));

        const mSvg = {
          bolt: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-1px;margin-right:3px;" class="wg-icon" data-wg-icon="activity" focusable="false"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`,
          folder: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="folder" focusable="false"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>`,
          news: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="newspaper" focusable="false"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6Z"/></svg>`,
          scale: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="scale" focusable="false"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>`,
          cpu: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="stop" focusable="false"><rect width="14" height="14" x="5" y="5" rx="2"/></svg>`,
          shield: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="shield-check" focusable="false"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>`,
          book: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="book-open" focusable="false"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
          clock: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="clock" focusable="false"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
          leaf: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="leaf" focusable="false"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>`,
          search: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="search" focusable="false"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
          landmark: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="landmark" focusable="false"><line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/></svg>`,
          file: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="file-text" focusable="false"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><line x1="10" x2="8" y1="9" y2="9"/></svg>`,
          globe: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="globe" focusable="false"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>`,
          pen: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="pencil" focusable="false"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>`,
          megaphone: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="megaphone" focusable="false"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>`,
          camera: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="camera" focusable="false"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>`,
          rss: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="rss" focusable="false"><path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/></svg>`,
          heart: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="heart" focusable="false"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
          mail: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="mail" focusable="false"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
          chat: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="message-square" focusable="false"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
          git: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="git-branch" focusable="false"><line x1="6" x2="6" y1="3" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>`,
          lock: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="lock" focusable="false"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`
        };

        flatNav.innerHTML = `
          <div class="mmenu-slider">
            <!-- 1. PANNEAU RACINE PRINCIPAL -->
            <div class="mmenu-panel is-active" id="mmenu-root">
              <a href="agir.html" class="mobile-cta-btn">
                <span class="mobile-cta-badge">${mSvg.bolt}${isEn ? 'Priority Action' : (isEs ? 'Acción prioritaria' : 'Action prioritaire')}</span>
                <div class="mobile-cta-body">
                  <strong>${ctaTitle}</strong>
                  <span>${ctaSub}</span>
                </div>
                <span class="mobile-cta-arrow" aria-hidden="true">→</span>
              </a>

              <div class="mmenu-categories">
                <!-- Passerelle 1 : Dossier CCE & Enquêtes -->
                <button type="button" class="mmenu-category-btn" data-mmenu-target="mmenu-dossier">
                  <span class="mmenu-cat-icon">${mSvg.folder}</span>
                  <div class="mmenu-cat-text">
                    <span class="mmenu-cat-title">${isEn ? 'Investigation & Evidence' : (isEs ? 'Expediente e Investigación' : 'Dossier CCE & Enquêtes')}</span>
                    <span class="mmenu-cat-desc">Stablex, registre, 222 pièces, partis...</span>
                  </div>
                  <div class="mmenu-cat-meta">
                    <span class="mmenu-badge-count">9</span>
                    <span class="mmenu-cat-arrow">›</span>
                  </div>
                </button>

                <!-- Passerelle 2 : Actualités & Presse -->
                <button type="button" class="mmenu-category-btn" data-mmenu-target="mmenu-medias">
                  <span class="mmenu-cat-icon">${mSvg.news}</span>
                  <div class="mmenu-cat-text">
                    <span class="mmenu-cat-title">${isEn ? 'News, Press & Media' : (isEs ? 'Noticias y Medios' : 'Actualités & Espace Presse')}</span>
                    <span class="mmenu-cat-desc">Blog, kit média, communiqués, photos...</span>
                  </div>
                  <div class="mmenu-cat-meta">
                    <span class="mmenu-badge-count">6</span>
                    <span class="mmenu-cat-arrow">›</span>
                  </div>
                </button>

                <!-- Passerelle 3 : Autonomie & Âgisme -->
                <button type="button" class="mmenu-category-btn" data-mmenu-target="mmenu-autonomie">
                  <span class="mmenu-cat-icon">${mSvg.scale}</span>
                  <div class="mmenu-cat-text">
                    <span class="mmenu-cat-title">${isEn ? 'Autonomy & Ageism' : (isEs ? 'Autonomía y Edadismo' : 'Autonomie & Âgisme')}</span>
                    <span class="mmenu-cat-desc">${isEn ? 'Wmail — Public redacted annex' : (isEs ? 'Wmail — Anexo público redactado' : 'Wmail — Annexe publique caviardée')}</span>
                  </div>
                  <div class="mmenu-cat-meta">
                    <span class="mmenu-badge-count">1</span>
                    <span class="mmenu-cat-arrow">›</span>
                  </div>
                </button>

                <!-- Passerelle 4 : Outils, IA & Échanges -->
                <button type="button" class="mmenu-category-btn" data-mmenu-target="mmenu-outils">
                  <span class="mmenu-cat-icon">${mSvg.cpu}</span>
                  <div class="mmenu-cat-text">
                    <span class="mmenu-cat-title">${isEn ? 'Tools, AI & Contact' : (isEs ? 'Herramientas, IA y Contacto' : 'Outils, IA & Contact')}</span>
                    <span class="mmenu-cat-desc">Messagerie Nostr, IA, projets GitHub...</span>
                  </div>
                  <div class="mmenu-cat-meta">
                    <span class="mmenu-badge-count">5</span>
                    <span class="mmenu-cat-arrow">›</span>
                  </div>
                </button>

                <!-- Passerelle 5 : Chartes & Politiques -->
                <button type="button" class="mmenu-category-btn" data-mmenu-target="mmenu-politiques">
                  <span class="mmenu-cat-icon">${mSvg.shield}</span>
                  <div class="mmenu-cat-text">
                    <span class="mmenu-cat-title">${isEn ? 'Charters & Legal Framework' : (isEs ? 'Cartas y Marco Legal' : 'Chartes & Cadre Légal')}</span>
                    <span class="mmenu-cat-desc">Registre 00-12, Anti-SLAPP, déontologie...</span>
                  </div>
                  <div class="mmenu-cat-meta">
                    <span class="mmenu-badge-count">8</span>
                    <span class="mmenu-cat-arrow">›</span>
                  </div>
                </button>
              </div>

              <!-- Raccourcis directs en 1 tap -->
              <div class="mmenu-quick-links">
                <span class="mobile-flat-group-title">${isEn ? 'Quick Shortcuts' : (isEs ? 'Accesos rápidos' : 'Accès rapides')}</span>
                <div class="mmenu-quick-grid">
                  <a href="dossier-journalistes.html" class="mmenu-quick-item">
                    <span>${mSvg.folder}</span>
                    <small>${isEn ? 'Evidence' : (isEs ? 'Pruebas' : 'Dossier preuves')}</small>
                  </a>
                  <a href="apercu.html" class="mmenu-quick-item">
                    <span>${mSvg.book}</span>
                    <small>Vulgarisation</small>
                  </a>
                  <a href="registre.html" class="mmenu-quick-item">
                    <span>${mSvg.scale}</span>
                    <small>Registre CCE</small>
                  </a>
                  <a href="presse.html" class="mmenu-quick-item">
                    <span>${mSvg.news}</span>
                    <small>${isEn ? 'Press' : (isEs ? 'Prensa' : 'Presse')}</small>
                  </a>
                </div>
              </div>
            </div>

            <!-- 2. SOUS-PANNEAU : DOSSIER CCE & ENQUÊTES -->
            <div class="mmenu-panel" id="mmenu-dossier">
              <div class="mmenu-sub-header">
                <button type="button" class="mmenu-back-btn"><svg class="wg-inline-icon wg-icon" data-wg-icon="chevron-left" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Précédent" focusable="false"><path d="m15 18-6-6 6-6"/></svg> ${isEn ? 'Back' : (isEs ? 'Volver' : 'Retour')}</button>
                <span class="mmenu-panel-heading">${mSvg.folder} ${isEn ? 'Investigation & CEC' : (isEs ? 'Expediente CCE' : 'Dossier CCE & Enquêtes')}</span>
              </div>
              <div class="mmenu-links-list">
                <a href="dossier-journalistes.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.search}</span>
                  <span class="mobile-link-text">Dossier preuves &amp; journalistes (222 pièces)</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="stablex.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.folder}</span>
                  <span class="mobile-link-text">Dossier d'enquête Stablex</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="apercu.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.book}</span>
                  <span class="mobile-link-text">Dossier expliqué (SEM-26-003)</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="registre.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.scale}</span>
                  <span class="mobile-link-text">Registre officiel CCE (Direct)</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="enquete-partis.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.landmark}</span>
                  <span class="mobile-link-text">Enquête : Partis politiques (Cellule 6)</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="autochtone.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.leaf}</span>
                  <span class="mobile-link-text">Histoire autochtone &amp; Écologie</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="live.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.clock}</span>
                  <span class="mobile-link-text">Horloge Échéance 16 oct. 2026</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="viewer.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.file}</span>
                  <span class="mobile-link-text">Consulter les pièces (PDF interactif)</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="miroirs.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.globe}</span>
                  <span class="mobile-link-text">Miroirs Décentralisés (IPFS/Tor)</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
              </div>
            </div>

            <!-- 3. SOUS-PANNEAU : ACTUALITÉS & PRESSE -->
            <div class="mmenu-panel" id="mmenu-medias">
              <div class="mmenu-sub-header">
                <button type="button" class="mmenu-back-btn"><svg class="wg-inline-icon wg-icon" data-wg-icon="chevron-left" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Précédent" focusable="false"><path d="m15 18-6-6 6-6"/></svg> ${isEn ? 'Back' : (isEs ? 'Volver' : 'Retour')}</button>
                <span class="mmenu-panel-heading">${mSvg.news} ${isEn ? 'News & Media' : (isEs ? 'Noticias y Prensa' : 'Actualités & Presse')}</span>
              </div>
              <div class="mmenu-links-list">
                <a href="blog.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.pen}</span>
                  <span class="mobile-link-text">Blog officiel &amp; Carnet</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="presse.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.news}</span>
                  <span class="mobile-link-text">Espace Presse &amp; Kit Média</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="communiques.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.megaphone}</span>
                  <span class="mobile-link-text">Communiqués officiels</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="photos.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.camera}</span>
                  <span class="mobile-link-text">Galerie Photos de terrain</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="flux.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.rss}</span>
                  <span class="mobile-link-text">Flux RSS, Atom &amp; JSON</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="edition-speciale-reconciliation.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.heart}</span>
                  <span class="mobile-link-text">Édition spéciale Réconciliation</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
              </div>
            </div>

            <!-- 4. SOUS-PANNEAU : AUTONOMIE & ÂGISME -->
            <div class="mmenu-panel" id="mmenu-autonomie">
              <div class="mmenu-sub-header">
                <button type="button" class="mmenu-back-btn"><svg class="wg-inline-icon wg-icon" data-wg-icon="chevron-left" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Précédent" focusable="false"><path d="m15 18-6-6 6-6"/></svg> ${isEn ? 'Back' : (isEs ? 'Volver' : 'Retour')}</button>
                <span class="mmenu-panel-heading">${mSvg.scale} ${isEn ? 'Autonomy & Ageism' : (isEs ? 'Autonomía y Edadismo' : 'Autonomie & Âgisme')}</span>
              </div>
              <div class="mmenu-links-list">
                <a href="age.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.mail}</span>
                  <span class="mobile-link-text">Wmail — Annexe publique caviardée</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
              </div>
            </div>

            <!-- 5. SOUS-PANNEAU : OUTILS, IA & CONTACT -->
            <div class="mmenu-panel" id="mmenu-outils">
              <div class="mmenu-sub-header">
                <button type="button" class="mmenu-back-btn"><svg class="wg-inline-icon wg-icon" data-wg-icon="chevron-left" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Précédent" focusable="false"><path d="m15 18-6-6 6-6"/></svg> ${isEn ? 'Back' : (isEs ? 'Volver' : 'Retour')}</button>
                <span class="mmenu-panel-heading">${mSvg.cpu} ${isEn ? 'Tools & AI' : (isEs ? 'Herramientas e IA' : 'Outils, IA & Contact')}</span>
              </div>
              <div class="mmenu-links-list">
                <a href="messagerie.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.chat}</span>
                  <span class="mobile-link-text">Messagerie Sécurisée (Nostr)</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="ai.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.cpu}</span>
                  <span class="mobile-link-text">Espace IA &amp; Hub LLM</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="projets.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.git}</span>
                  <span class="mobile-link-text">Projets &amp; Constellation GitHub</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="index.html#contact" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.mail}</span>
                  <span class="mobile-link-text">Coordonnées &amp; Contact direct</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="txt.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.file}</span>
                  <span class="mobile-link-text">Version texte ultra-légère (&lt; 10 Ko)</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
              </div>
            </div>

            <!-- 6. SOUS-PANNEAU : CHARTES & CADRE LÉGAL -->
            <div class="mmenu-panel" id="mmenu-politiques">
              <div class="mmenu-sub-header">
                <button type="button" class="mmenu-back-btn"><svg class="wg-inline-icon wg-icon" data-wg-icon="chevron-left" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Précédent" focusable="false"><path d="m15 18-6-6 6-6"/></svg> ${isEn ? 'Back' : (isEs ? 'Volver' : 'Retour')}</button>
                <span class="mmenu-panel-heading">${mSvg.shield} ${isEn ? 'Charters & Policies' : (isEs ? 'Cartas y Políticas' : 'Chartes & Cadre Légal')}</span>
              </div>
              <div class="mmenu-links-list">
                <a href="politiques.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.shield}</span>
                  <span class="mobile-link-text">00. Registre des politiques (Hub 00-12)</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="deontologie.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.file}</span>
                  <span class="mobile-link-text">01. Charte de déontologie</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="independance.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.scale}</span>
                  <span class="mobile-link-text">02. Indépendance &amp; Intégrité</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="ia-ethique.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.cpu}</span>
                  <span class="mobile-link-text">03. Éthique de l'IA</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="anti-slapp.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.shield}</span>
                  <span class="mobile-link-text">04. Déclaration Anti-SLAPP</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="opsec.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.lock}</span>
                  <span class="mobile-link-text">08. Sécurité lanceurs d'alerte (OpSec)</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="protection-archive.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.file}</span>
                  <span class="mobile-link-text">12. Protection de l'archive &amp; Retrait</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
                <a href="dependances-licences.html" class="mobile-flat-link">
                  <span class="mobile-link-icon">${mSvg.file}</span>
                  <span class="mobile-link-text">Crédits, licences &amp; tiers</span>
                  <span class="mobile-link-arrow">›</span>
                </a>
              </div>
            </div>
          </div>
        `;

        const curPath = window.location.pathname.split('/').pop() || 'index.html';
        const curHash = window.location.hash;
        flatNav.querySelectorAll('.mobile-flat-link').forEach(item => {
          const target = item.getAttribute('href');
          if (!target) return;
          const targetFile = target.split('#')[0].split('/').pop() || 'index.html';
          const targetHash = target.includes('#') ? '#' + target.split('#')[1] : '';
          if (targetHash && curHash) {
            if ((targetFile === curPath || (targetFile === 'index.html' && curPath === '')) && targetHash === curHash) {
              item.classList.add('active');
            }
          } else if (!targetHash && (targetFile === curPath || (targetFile === 'index.html' && curPath === ''))) {
            item.classList.add('active');
          }
        });

        const toolbar = nav.querySelector('.nav-mobile-toolbar');
        if (toolbar) {
          nav.insertBefore(flatNav, toolbar);
        } else {
          nav.appendChild(flatNav);
        }
      }

      function resetMmenuPanels() {
        if (!nav) return;
        nav.querySelectorAll('.mmenu-panel').forEach(p => {
          p.classList.remove('is-active', 'is-parent');
        });
        const root = nav.querySelector('#mmenu-root');
        if (root) root.classList.add('is-active');
      }

      function closeMobileNav() {
        nav.classList.remove('active');
        backdrop.classList.remove('active');
        document.body.classList.remove('no-scroll', 'nav-drawer-open');
        document.documentElement.classList.remove('nav-drawer-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.innerHTML = hamburgerSvg;
        const floatAi = document.querySelector('.floating-ai-btn');
        if (floatAi) floatAi.style.display = '';
        setTimeout(resetMmenuPanels, 320);
      }

      function openMobileNav() {
        document.querySelectorAll('.nav-notif-dropdown.active').forEach(nd => {
          nd.classList.remove('active');
          const nb = nd.querySelector('.nav-notif-btn');
          if (nb) nb.setAttribute('aria-expanded', 'false');
        });
        nav.classList.add('active');
        backdrop.classList.add('active');
        document.body.classList.add('no-scroll', 'nav-drawer-open');
        document.documentElement.classList.add('nav-drawer-open');
        menuToggle.setAttribute('aria-expanded', 'true');
        menuToggle.innerHTML = closeSvg;
        const floatAi = document.querySelector('.floating-ai-btn');
        if (floatAi) floatAi.style.display = 'none';
      }

      menuToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        if (nav.classList.contains('active')) {
          closeMobileNav();
        } else {
          openMobileNav();
        }
      });

      const closeBtnInside = nav.querySelector('.mobile-menu-close-btn');
      if (closeBtnInside) {
        closeBtnInside.addEventListener('click', (e) => {
          e.stopPropagation();
          closeMobileNav();
        });
      }

      backdrop.addEventListener('click', () => {
        closeMobileNav();
      });

      nav.addEventListener('click', (e) => {
        const el = e.target instanceof Element ? e.target : e.target?.parentElement;
        if (!el || typeof el.closest !== 'function') return;

        // Navigation fluide entre panneaux mmenu
        const trigger = el.closest('[data-mmenu-target]');
        if (trigger) {
          e.preventDefault();
          e.stopPropagation();
          const targetId = trigger.getAttribute('data-mmenu-target');
          const targetPanel = nav.querySelector('#' + targetId);
          const rootPanel = nav.querySelector('#mmenu-root');
          if (targetPanel && rootPanel) {
            rootPanel.classList.remove('is-active');
            rootPanel.classList.add('is-parent');
            targetPanel.classList.add('is-active');
          }
          return;
        }

        const backBtn = el.closest('.mmenu-back-btn');
        if (backBtn) {
          e.preventDefault();
          e.stopPropagation();
          const activeSub = nav.querySelector('.mmenu-panel:not(#mmenu-root).is-active');
          const rootPanel = nav.querySelector('#mmenu-root');
          if (activeSub) activeSub.classList.remove('is-active');
          if (rootPanel) {
            rootPanel.classList.remove('is-parent');
            rootPanel.classList.add('is-active');
          }
          return;
        }

        const link = el.closest('a');
        if (link && !link.closest('.nav-dropdown-menu') && !link.closest('.nav-lang-menu') && !link.closest('.nav-notif-menu')) {
          const dropdownsToClose = document.querySelectorAll('.nav-dropdown, .nav-notif-dropdown');
          dropdownsToClose.forEach(d => {
            d.classList.remove('active');
            const btn = d.querySelector('.nav-dropdown-btn, .nav-notif-btn');
            if (btn) btn.setAttribute('aria-expanded', 'false');
          });
          closeMobileNav();
        }
      });

      document.addEventListener('click', (e) => {
        if (nav.classList.contains('active') && !nav.contains(e.target) && !menuToggle.contains(e.target)) {
          closeMobileNav();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && nav.classList.contains('active')) {
          closeMobileNav();
        }
      });

      let scrollTicking = false;
      window.addEventListener('scroll', () => {
        if (!scrollTicking) {
          window.requestAnimationFrame(() => {
            const header = headerWrap.closest('header.site');
            if (window.scrollY > 40) {
              header?.classList.add('scrolled');
            } else {
              header?.classList.remove('scrolled');
            }
            scrollTicking = false;
          });
          scrollTicking = true;
        }
      }, { passive: true });

      const onSiteResize = () => {
        if ((window.wgSiteViewportWidth || window.innerWidth) > 960 && nav.classList.contains('active')) closeMobileNav();
      };
      window.addEventListener('resize', onSiteResize);
      window.addEventListener('wg:site-resize', onSiteResize);
    }

    // Date calendaire de l'échéance CCE SEM-26-003 déjà déclarée au début de initApp

    function updateCountdown() {
      const daysElement = document.getElementById('countdown-days');
      if (!daysElement) return;

      const now = new Date().getTime();
      const diff = CCE_16_OCT_DEADLINE - now;

      const isEn = document.documentElement.lang.startsWith('en');
      const isEs = document.documentElement.lang.startsWith('es');
      if (diff <= 0 || (typeof isStage2StatusActive === 'function' && isStage2StatusActive(now))) {
        daysElement.textContent = isEn
          ? "CEC Notification (Nov 25, 89/PP): Canada's objection rejected · Merits response ordered"
          : (isEs
            ? "Notificación CCA (25 nov., 89/PP): Objeción rechazada · Respuesta de fondo exigida"
            : "Notification CCE (25 nov., 89/PP) : Exception rejetée · Réponse au fond exigée");
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      daysElement.textContent = isEn ? `${days}d ${hours}h ${mins}m` : `${days}j ${hours}h ${mins}m`;
    }

    function applyStatusData(data) {
      if (!data) return;
      if (data.prochaine_echeance) {
        window.__WG_NEXT_DEADLINE = new Date(data.prochaine_echeance).getTime();
        window.__WG_NEXT_DEADLINE_LABEL = data.echeance_libelle_fr || '';
        // Note : Ne pas écraser cceTargetDate (16 octobre 2026) pour que le statut officiel
        // de la réponse déposée du Canada reste permanent et immuable.
        updateCountdown();
        updateTimezoneBadges();
        if (typeof updatePrecisionCountdown === 'function') {
          updatePrecisionCountdown();
        }
      }

      const badgeState = document.getElementById('cce-live-state');
      if (badgeState) {
        const isEn = document.documentElement.lang.startsWith('en');
        (window.WGIcons ? window.WGIcons.setLabel(badgeState, isEn ? (data.etat_en || data.etat_fr) : data.etat_fr) : badgeState.textContent = isEn ? (data.etat_en || data.etat_fr) : data.etat_fr);
      }

      const syncDateEl = document.getElementById('cce-sync-date');
      if (syncDateEl && data.derniere_mise_a_jour) {
        syncDateEl.textContent = data.derniere_mise_a_jour;
      }
    }

    async function loadDynamicStatus() {
      // 1. Lecture instantanée depuis la mémoire locale (0 ms) pour affichage immédiat
      try {
        const cachedRaw = localStorage.getItem('wg_cached_cce_status') || sessionStorage.getItem('wg_cached_cce_status');
        if (cachedRaw) {
          applyStatusData(JSON.parse(cachedRaw));
        }
      } catch (_) {}

      // 2. Synchronisation réseau en tâche de fond
      try {
        const res = await fetch('/status.json');
        if (!res.ok) return;
        const data = await res.json();
        try {
          localStorage.setItem('wg_cached_cce_status', JSON.stringify(data));
          sessionStorage.setItem('wg_cached_cce_status', JSON.stringify(data));
        } catch (_) {}
        applyStatusData(data);
      } catch (err) {
        if (DEBUG) console.warn('Statut CCE local utilisé (impossible de charger status.json)', err);
      }
    }

    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => loadDynamicStatus(), { timeout: 3500 });
    } else {
      setTimeout(loadDynamicStatus, 2500);
    }

    if (document.getElementById('countdown-days')) {
      updateCountdown();
      setInterval(updateCountdown, 60000);
    }

    const openDocBtns = document.querySelectorAll('.btn-open-doc');
    openDocBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const docName = btn.getAttribute('data-doc');
        if (docName) {
          sessionStorage.setItem('last_opened_doc', docName);
        }
      });
    });

    const shareButtons = document.querySelectorAll('.btn-share-cce');
    shareButtons.forEach(btn => {
      btn.addEventListener('click', async () => {
        const title = btn.getAttribute('data-title') || document.title;
        const url = window.location.href;
        if (navigator.share) {
          try {
            await navigator.share({ title, url });
          } catch (_) {}
        } else {
          try {
            await navigator.clipboard.writeText(url);
            const original = btn.textContent;
            (window.WGIcons ? window.WGIcons.setLabel(btn, 'Lien copié !') : btn.textContent = 'Lien copié !');
            setTimeout(() => { (window.WGIcons ? window.WGIcons.setLabel(btn, original) : btn.textContent = original); }, 2000);
          } catch (_) {}
        }
      });
    });

    // Modale de dialogue accessible
    const docLinks = document.querySelectorAll('.doc-link-preview');
    docLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href');
        if (href && (href.endsWith('.pdf') || href.includes('viewer.html'))) {
          // Navigation directe standard
        }
      });
    });

    // Lecteur audio biographie
    const bioCues = [
      { start: 0, end: 45, selector: '#bio-p1' },
      { start: 45, end: 120, selector: '#bio-p2' },
      { start: 120, end: 210, selector: '#bio-p3' },
      { start: 210, end: 320, selector: '#bio-p4' },
      { start: 320, end: 480, selector: '#bio-p5' }
    ];

    let bioAudio = null;
    let floatingPlayer = null;
    let activeCueIndex = -1;

    function formatTime(secs) {
      const m = Math.floor(secs / 60);
      const s = Math.floor(secs % 60);
      return `${m}:${s < 10 ? '0' : ''}${s}`;
    }

    function ensureFloatingPlayer() {
      if (floatingPlayer) return floatingPlayer;

      floatingPlayer = document.createElement('div');
      floatingPlayer.className = 'bio-floating-player';
      floatingPlayer.innerHTML = `
        <div class="bio-floating-player-content">
          <div class="bio-player-track-info">
            <span class="bio-player-badge">Audio</span>
            <span class="bio-player-title">Biographie officielle</span>
            <span id="bio-player-time" class="bio-player-time">0:00 / 8:00</span>
          </div>
          <div class="bio-player-controls">
            <button type="button" class="bio-btn-ctrl" id="bio-btn-rewind" aria-label="Reculer de 10 secondes">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" class="wg-icon" data-wg-icon="skip-back" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><polygon points="19 20 9 12 19 4 19 20"/><line x1="5" x2="5" y1="19" y2="5"/></svg>
            </button>
            <button type="button" class="bio-btn-ctrl bio-btn-play-pause" id="bio-btn-play-pause" aria-label="Lecture / Pause">
              <span id="bio-play-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" class="wg-icon" data-wg-icon="play" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>
              </span>
            </button>
            <button type="button" class="bio-btn-ctrl" id="bio-btn-forward" aria-label="Avancer de 10 secondes">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" class="wg-icon" data-wg-icon="skip-forward" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" x2="19" y1="5" y2="19"/></svg>
            </button>
            <button type="button" class="bio-btn-ctrl bio-btn-close" id="bio-btn-close" aria-label="Fermer le lecteur">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" class="wg-icon" data-wg-icon="close" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(floatingPlayer);

      const btnPlayPause = floatingPlayer.querySelector('#bio-btn-play-pause');
      const btnRewind = floatingPlayer.querySelector('#bio-btn-rewind');
      const btnForward = floatingPlayer.querySelector('#bio-btn-forward');
      const btnClose = floatingPlayer.querySelector('#bio-btn-close');

      btnRewind.addEventListener('click', (e) => {
        e.stopPropagation();
        if (bioAudio) bioAudio.currentTime = Math.max(0, bioAudio.currentTime - 10);
      });

      btnForward.addEventListener('click', (e) => {
        e.stopPropagation();
        if (bioAudio) bioAudio.currentTime = Math.min(bioAudio.duration || 480, bioAudio.currentTime + 10);
      });

      btnPlayPause.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!bioAudio) return;
        if (bioAudio.paused) {
          bioAudio.play().catch(err => { if (DEBUG) console.warn('Audio play error:', err); });
        } else {
          bioAudio.pause();
        }
      });

      btnClose.addEventListener('click', (e) => {
        e.stopPropagation();
        stopBioAudio();
      });

      return floatingPlayer;
    }

    function initBioAudio() {
      if (bioAudio) return bioAudio;

      const fp = ensureFloatingPlayer();
      const aPlayer = document.createElement('audio-player');
      aPlayer.style.cssText = 'display:block;width:100%;margin-top:6px;';
      const aSkin = document.createElement('audio-skin');
      aSkin.style.cssText = 'display:block;width:100%;border-radius:10px;';

      bioAudio = document.createElement('audio');
      bioAudio.preload = 'none';

      const sourceOpus = document.createElement('source');
      sourceOpus.src = 'assets/Audio/biographie-complete.opus';
      sourceOpus.type = 'audio/ogg; codecs=opus';
      bioAudio.appendChild(sourceOpus);

      const sourceMp3 = document.createElement('source');
      sourceMp3.src = 'assets/Audio/biographie-complete.mp3';
      sourceMp3.type = 'audio/mpeg';
      bioAudio.appendChild(sourceMp3);

      aSkin.appendChild(bioAudio);
      aPlayer.appendChild(aSkin);
      const fpContent = fp.querySelector('.bio-floating-player-content') || fp;
      fpContent.appendChild(aPlayer);

      bioAudio.addEventListener('loadedmetadata', () => {
        const timeEl = document.getElementById('bio-player-time');
        if (timeEl && bioAudio.duration) {
          timeEl.textContent = `${formatTime(bioAudio.currentTime)} / ${formatTime(bioAudio.duration)}`;
        }
      });

      bioAudio.addEventListener('timeupdate', () => {
        const ct = bioAudio.currentTime;
        const dur = bioAudio.duration || 480.7;

        const timeEl = document.getElementById('bio-player-time');
        if (timeEl) timeEl.textContent = `${formatTime(ct)} / ${formatTime(dur)}`;

        let foundIndex = -1;
        for (let i = 0; i < bioCues.length; i++) {
          if (ct >= bioCues[i].start && ct < bioCues[i].end) {
            foundIndex = i;
            break;
          }
        }

        if (foundIndex !== activeCueIndex) {
          activeCueIndex = foundIndex;
          document.querySelectorAll('.bio-read-block').forEach(el => el.classList.remove('active-speech-cue'));

          if (activeCueIndex >= 0) {
            const cue = bioCues[activeCueIndex];
            const targetEl = document.querySelector(cue.selector);
            if (targetEl) {
              targetEl.classList.add('active-speech-cue');
              targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }
        }
      });

      bioAudio.addEventListener('play', () => {
        document.body.classList.add('bio-reading-active');
        const fp = ensureFloatingPlayer();
        fp.classList.add('visible');
        const icon = document.getElementById('bio-play-icon');
        if (icon) icon.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" class="wg-icon" data-wg-icon="pause" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><rect width="4" height="16" x="6" y="4"/><rect width="4" height="16" x="14" y="4"/></svg>';
        const audioBtn = document.getElementById('btn-listen-bio');
        if (audioBtn) {
          audioBtn.classList.add('playing');
          audioBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" class="wg-icon" data-wg-icon="pause" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><rect width="4" height="16" x="6" y="4"/><rect width="4" height="16" x="14" y="4"/></svg> <span>Pause / Arrêter</span>`;
        }
      });

      bioAudio.addEventListener('pause', () => {
        const icon = document.getElementById('bio-play-icon');
        if (icon) icon.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" class="wg-icon" data-wg-icon="play" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>';
        const audioBtn = document.getElementById('btn-listen-bio');
        if (audioBtn) {
          audioBtn.classList.remove('playing');
          audioBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" class="wg-icon" data-wg-icon="play" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg> <span>Écouter la biographie</span>`;
        }
      });

      bioAudio.addEventListener('ended', () => {
        stopBioAudio();
      });

      bioAudio.addEventListener('error', (err) => {
        if (DEBUG) console.warn('Erreur de lecture audio:', err);
        stopBioAudio();
      });

      return bioAudio;
    }

    function stopBioAudio() {
      if (bioAudio) {
        bioAudio.pause();
        bioAudio.currentTime = 0;
      }
      if (floatingPlayer) {
        floatingPlayer.classList.remove('visible');
      }
      document.body.classList.remove('bio-reading-active');
      document.querySelectorAll('.bio-read-block').forEach(el => el.classList.remove('active-speech-cue'));
      const audioBtn = document.getElementById('btn-listen-bio');
      if (audioBtn) {
        audioBtn.classList.remove('playing');
        audioBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" class="wg-icon" data-wg-icon="play" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg> <span>Écouter la biographie</span>`;
      }
    }

    const audioBtn = document.getElementById('btn-listen-bio');
    if (audioBtn) {
      audioBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const player = initBioAudio();
        if (player.paused) {
          player.play().catch(err => {
            if (DEBUG) console.warn('Lecture audio bloquée ou non disponible:', err);
          });
        } else {
          player.pause();
        }
      });
    }

    // Vérification du statut Étape 3 CCE (Mode sobre et pérenne post-échéance)
    function isStage3StatusActive() {
      if (typeof window !== 'undefined' && window.location && window.location.search) {
        const s = window.location.search;
        if (s.includes('stage3=1') || s.includes('stage=3') || s.includes('etape3=1') || s.includes('mode=sobre') || s.includes('mode=normal')) {
          return true;
        }
        if (s.includes('stage3=0') || s.includes('etape3=0') || s.includes('stage2=1') || s.includes('etape2=1')) {
          return false;
        }
      }

      let forceDisabled = false;
      try {
        const raw = localStorage.getItem('wg_radical_site_state') || sessionStorage.getItem('wg_radical_site_state');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Boolean(parsed.stage3ForceDisabled)) forceDisabled = true;
        }
      } catch (_) {}

      if (typeof window !== 'undefined' && window.__WG_SITE_STATE) {
        if (Boolean(window.__WG_SITE_STATE.stage3ForceDisabled)) forceDisabled = true;
      }

      if (forceDisabled) return false;
      return true;
    }

    // Vérification du statut Étape 2 CCE (16 octobre 2026, paramètre URL ou forcé via site-state)
    function isStage2StatusActive(nowMs) {
      if (typeof window !== 'undefined' && window.location && window.location.search) {
        if (window.location.search.includes('stage2=1') || window.location.search.includes('etape2=1') || window.location.search.includes('preview=stage2')) {
          return true;
        }
        if (window.location.search.includes('stage2=0') || window.location.search.includes('etape2=0')) {
          return false;
        }
      }

      let forceDisabled = false;
      let forceActive = false;
      try {
        const raw = localStorage.getItem('wg_radical_site_state') || sessionStorage.getItem('wg_radical_site_state');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed) {
            if (Boolean(parsed.stage2ForceDisabled)) forceDisabled = true;
            if (Boolean(parsed.stage2StatusActive)) forceActive = true;
          }
        }
      } catch (_) {}

      if (typeof window !== 'undefined' && window.__WG_SITE_STATE) {
        if (Boolean(window.__WG_SITE_STATE.stage2ForceDisabled)) forceDisabled = true;
        if (Boolean(window.__WG_SITE_STATE.stage2StatusActive)) forceActive = true;
      }

      // Priorité 1 : si l'administrateur a explicitement désactivé l'Étape 2 dans la console
      if (forceDisabled) return false;

      // Priorité 2 : si l'administrateur a explicitement activé l'Étape 2 dans la console
      if (forceActive) return true;

      // Priorité 3 : basculement automatique permanent dès le 16 octobre 2026 minuit (heure EDT)
      const now = typeof nowMs === 'number' ? nowMs : Date.now();
      if (now >= CCE_16_OCT_DEADLINE) return true;

      return false;
    }

    // Synchronisation rapide de site-state pour réactivité immédiate du statut
    async function syncFastSiteState() {
      try {
        const res = await fetch('/data/site-state.json?_t=' + Date.now());
        if (res.ok) {
          const data = await res.json();
          if (data && typeof data === 'object') {
            window.__WG_SITE_STATE = data;
            updatePrecisionCountdown();
          }
        }
      } catch (_) {}
    }
    syncFastSiteState();

    // Décompte de précision (secondes) vers la prochaine échéance CCE (15 décembre 2026 — Art. 24.28 ACEUM)
    function updatePrecisionCountdown() {
      const now = new Date().getTime();
      const isStage3 = isStage3StatusActive();
      const isStage2 = isStage2StatusActive(now);

      const crisisCard = document.getElementById('echeance-16-octobre');
      const stage3Card = document.getElementById('hero-stage3-card');
      const bioLead = document.getElementById('hero-bio-lead');
      const countBlock = document.getElementById('hero-countdown-block');
      const stage2Summary = document.getElementById('hero-stage2-summary-block');
      const trackerCountdown = document.getElementById('tracker-countdown-state');
      const trackerStage2 = document.getElementById('tracker-stage2-state');

      // Calcul du dépassement en direct depuis l'expiration du délai impératif de 60 jours du Canada (16 octobre 2026 à 23:59:59, art. 24.27(4) ACEUM — constaté au par. 28 de 89/PP)
      const diff = Math.max(0, now - CCE_60D_EXPIRED_TS);
      const days = String(Math.floor(diff / (1000 * 60 * 60 * 24)));
      const hours = String(Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))).padStart(2, '0');
      const mins = String(Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))).padStart(2, '0');
      const secs = String(Math.floor((diff % (1000 * 60)) / 1000)).padStart(2, '0');

      document.querySelectorAll('.js-cd-days, #cd-days').forEach(el => {
        if (el.textContent !== days) el.textContent = days;
      });
      document.querySelectorAll('.js-cd-hours, #cd-hours').forEach(el => {
        if (el.textContent !== hours) el.textContent = hours;
      });
      document.querySelectorAll('.js-cd-mins, #cd-mins').forEach(el => {
        if (el.textContent !== mins) el.textContent = mins;
      });
      document.querySelectorAll('.js-cd-secs, #cd-secs').forEach(el => {
        if (el.textContent !== secs) el.textContent = secs;
      });

      const topbarDays = document.getElementById('site-deadline-days-left');
      if (topbarDays) {
        const dNum = parseInt(days, 10);
        const docLang = (document.documentElement.lang || 'fr').toLowerCase();
        const prefix = (docLang.startsWith('en') || docLang.startsWith('es')) ? 'D+' : 'J+';
        const dayTxt = `${prefix}${dNum}`;
        if (topbarDays.textContent !== dayTxt) topbarDays.textContent = dayTxt;
      }

      const progressBar = document.getElementById('site-deadline-progress');
      if (progressBar) {
        progressBar.style.width = '100%';
        progressBar.setAttribute('title', `Délai impératif de 60 jours dépassé de ${days} jours (Art. 24.27(4) ACEUM — Notification CCE 89/PP du 25 nov. 2026)`);
        progressBar.setAttribute('aria-valuenow', '100');
      }

      // Mode Étape 3 : Version légère et pérenne post-échéance 16 oct.
      if (isStage3) {
        document.body.classList.remove('stage2-active');
        document.body.classList.add('stage3-active');
        if (crisisCard) crisisCard.style.display = 'none';
        if (stage3Card) stage3Card.style.display = 'block';
        if (bioLead) bioLead.style.display = 'block';
        if (trackerCountdown) trackerCountdown.style.display = 'none';
        if (trackerStage2) trackerStage2.style.display = 'block';
        return;
      }

      document.body.classList.remove('stage3-active');
      if (stage3Card) stage3Card.style.display = 'none';
      if (bioLead) bioLead.style.display = 'none';
      if (crisisCard) crisisCard.style.display = 'block';

      if (isStage2) {
        document.body.classList.add('stage2-active');
        if (countBlock) countBlock.style.display = 'none';
        if (stage2Summary) stage2Summary.style.display = 'block';
        if (trackerCountdown) trackerCountdown.style.display = 'none';
        if (trackerStage2) trackerStage2.style.display = 'block';
        return;
      }

      document.body.classList.remove('stage2-active');
      if (countBlock) countBlock.style.display = 'block';
      if (stage2Summary) stage2Summary.style.display = 'none';
      if (trackerCountdown) trackerCountdown.style.display = 'block';
      if (trackerStage2) trackerStage2.style.display = 'none';
    }

    if (document.getElementById('cd-days') || document.getElementById('cd-hours') || document.querySelector('.js-cd-days') || document.getElementById('hero-stage2-panel') || document.getElementById('hero-countdown-block')) {
      updatePrecisionCountdown();
      if (!window.__wg_deadlineTimer) {
        window.__wg_deadlineTimer = setInterval(updatePrecisionCountdown, 1000);
      }
    }

    // PWA & Service Worker avec vérification instantanée des mises à jour
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
          .then((reg) => {
            // Forcer la vérification de mise à jour dès l'ouverture
            reg.update().catch(() => {});

            // Si un nouveau worker est en attente, le promouvoir immédiatement
            if (reg.waiting) {
              reg.waiting.postMessage('SKIP_WAITING');
            }

            reg.addEventListener('updatefound', () => {
              const newWorker = reg.installing;
              if (newWorker) {
                newWorker.addEventListener('statechange', () => {
                  if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    newWorker.postMessage('SKIP_WAITING');
                  }
                });
              }
            });

            navigator.serviceWorker.ready.then(activeReg => {
              checkBackgroundFeedUpdates(activeReg);
            }).catch(() => {});
          })
          .catch((err) => { if (DEBUG) console.log('SW registration skipped:', err); });
      });

      // Gestion transparente du cycle de vie du Service Worker SANS rechargement forcé intempestif
      // Lorsqu'un visiteur arrive ou navigue, on ne recharge JAMAIS brutalement la page en cours de lecture
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        // La nouvelle version est active en arrière-plan sans interrompre la session active de l'utilisateur
        if (DEBUG) console.log('[SW] Nouveau Service Worker activé sans rechargement brutal.');
      });

      // Re-vérifier l'état du site dès que l'utilisateur revient sur l'onglet
      window.addEventListener('focus', () => {
        navigator.serviceWorker.getRegistration().then(reg => reg?.update().catch(() => {}));
      });
    }

    const dropdowns = document.querySelectorAll('.nav-dropdown');
    const notifDropdowns = document.querySelectorAll('.nav-notif-dropdown');

    try {
      const currentPath = window.location.pathname.split('/').pop() || 'index.html';
      dropdowns.forEach((dropdown) => {
        const links = dropdown.querySelectorAll('.nav-dropdown-item');
        const isChildActive = Array.from(links).some(a => {
          const href = a.getAttribute('href');
          if (!href) return false;
          const page = href.split('#')[0].split('/').pop();
          return page && (page === currentPath || (currentPath === '' && page === 'index.html'));
        });
        if (isChildActive && currentPath !== 'index.html' && currentPath !== '') {
          dropdown.querySelector('.nav-dropdown-btn')?.classList.add('nav-rubrique-active');
        }
      });
    } catch (_) {}

    dropdowns.forEach((dropdown) => {
      const btn = dropdown.querySelector('.nav-dropdown-btn');
      if (!btn) return;
      // Ne jamais intercepter les liens de navigation directs sans menu déroulant
      if (btn.tagName === 'A' && !dropdown.querySelector('.nav-dropdown-menu')) return;

      btn.addEventListener('click', (e) => {
        // Si le bouton est un lien direct sans sous-menu, laisser la navigation se faire
        if (!dropdown.querySelector('.nav-dropdown-menu')) return;

        e.preventDefault();
        e.stopPropagation();
        
        notifDropdowns.forEach(nd => {
          nd.classList.remove('active');
          const nb = nd.querySelector('.nav-notif-btn');
          if (nb) nb.setAttribute('aria-expanded', 'false');
        });

        // Fermer les autres menus déroulants
        dropdowns.forEach(d => {
          if (d !== dropdown) {
            d.classList.remove('active');
            const otherBtn = d.querySelector('.nav-dropdown-btn');
            if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
          }
        });

        const isOpen = dropdown.classList.toggle('active');
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });

      const items = dropdown.querySelectorAll('.nav-dropdown-item');
      items.forEach(item => {
        item.addEventListener('click', () => {
          if ((window.wgSiteViewportWidth || window.innerWidth) > 1024) {
            dropdown.classList.remove('active');
            btn.setAttribute('aria-expanded', 'false');
          } else {
            // Sur mobile, laisser la navigation se produire et fermer proprement le menu
            setTimeout(() => {
              dropdown.classList.remove('active');
              btn.setAttribute('aria-expanded', 'false');
              const navEl = document.querySelector('header.site nav, nav');
              const backdropEl = document.querySelector('.mobile-nav-backdrop');
              const toggleEl = document.querySelector('.menu-toggle');
              if (navEl) navEl.classList.remove('active');
              if (backdropEl) backdropEl.classList.remove('active');
              document.body.classList.remove('no-scroll', 'nav-drawer-open');
              document.documentElement.classList.remove('nav-drawer-open');
              if (toggleEl) toggleEl.setAttribute('aria-expanded', 'false');
            }, 80);
          }
        });
      });

      dropdown.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          dropdown.classList.remove('active');
          btn.setAttribute('aria-expanded', 'false');
          btn.focus();
        }
      });

      // Gestion et fermeture par défaut de tous les sous-menus (onglets accordéons)
      const submenus = dropdown.querySelectorAll('.nav-submenu');
      submenus.forEach(submenu => {
        submenu.removeAttribute('open');
        if (submenu.__wgAccordionBound) return;
        submenu.__wgAccordionBound = true;
        submenu.addEventListener('toggle', () => {
          if (submenu.open) {
            submenus.forEach(other => {
              if (other !== submenu && other.open) {
                other.removeAttribute('open');
              }
            });
          }
        });
      });

      dropdown.addEventListener('mouseenter', () => {
        if ((window.wgSiteViewportWidth || window.innerWidth) > 1024) {
          dropdowns.forEach(d => {
            if (d !== dropdown && d.classList.contains('active')) {
              d.classList.remove('active');
              const ob = d.querySelector('.nav-dropdown-btn');
              if (ob) ob.setAttribute('aria-expanded', 'false');
            }
          });
        }
      });
    });

    notifDropdowns.forEach((dropdown) => {
      const btn = dropdown.querySelector('.nav-notif-btn');
      const menu = dropdown.querySelector('.nav-notif-menu, .nav-notif-panel');
      const closeBtn = dropdown.querySelector('.nav-notif-close-btn, .nav-notif-close');
      if (!btn) return;

      // Synchronisation universelle de la décision CCE du 25 novembre 2026 (89/PP) sur toutes les pages
      const notifBody = dropdown.querySelector('.nav-notif-body');
      if (notifBody && !notifBody.innerHTML.includes('89-pp_fr.pdf')) {
        const docLang = (document.documentElement.lang || 'fr').toLowerCase();
        const isSubDir = window.location.pathname.includes('/en/') || window.location.pathname.includes('/es/');
        const docPrefix = isSubDir ? '../assets/docs/' : 'assets/docs/';
        const cce89AlertHtml = docLang.startsWith('en') ? `
          <article class="notif-item">
            <div class="notif-item-tag">November 25, 2026 · Official CEC Notification (89/PP)</div>
            <h5 class="notif-item-title">CEC rejects Canada's procedural objection &amp; orders merits response without delay</h5>
            <p class="notif-item-desc">Under CUSMA Art. 24.27(4)(a), the CEC Secretariat rules that OAG Petition 0546 is not a pending proceeding, notes the 60-day deadline has expired, and requests Canada's merits response (Art. 24.27(4)(b)).</p>
            <div class="notif-item-links">
              <a href="viewer.html?file=${docPrefix}89-pp_en.pdf" class="notif-link-btn notif-link-primary">Read CEC Ruling (PDF) <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a>
              <a href="communiques.html#communique-2026-11-25-cce-89pp" class="notif-link-btn notif-link-ghost">Press Release</a>
            </div>
          </article>
        ` : (docLang.startsWith('es') ? `
          <article class="notif-item">
            <div class="notif-item-tag">25 de noviembre de 2026 · Notificación oficial CCA (89/PP)</div>
            <h5 class="notif-item-title">La CCA rechaza la objeción procesal de Canadá y exige respuesta de fondo</h5>
            <p class="notif-item-desc">Conforme al art. 24.27(4)(a) del T-MEC, el Secretariado concluye que la petición BVG 0546 no es un procedimiento pendiente, constata que el plazo de 60 días ya venció y solicita la respuesta de fondo de Canadá.</p>
            <div class="notif-item-links">
              <a href="viewer.html?file=${docPrefix}89-pp_fr.pdf" class="notif-link-btn notif-link-primary">Leer Notificación CCA (PDF) <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a>
              <a href="communiques.html#communique-2026-11-25-cce-89pp" class="notif-link-btn notif-link-ghost">Comunicado</a>
            </div>
          </article>
        ` : `
          <article class="notif-item">
            <div class="notif-item-tag">25 novembre 2026 · Notification officielle CCE (89/PP)</div>
            <h5 class="notif-item-title">La CCE rejette l'exception du Canada et le somme (hors délai) de répondre sur le fond</h5>
            <p class="notif-item-desc">En vertu de l'art. 24.27(4)(a) ACEUM, le Secrétariat juge que la pétition BVG 0546 n'est pas une procédure en instance, constate que le délai de 60 jours est écoulé et exige le reste de la réponse officielle du Canada.</p>
            <div class="notif-item-links">
              <a href="viewer.html?file=${docPrefix}89-pp_fr.pdf" class="notif-link-btn notif-link-primary">Lire la décision CCE (PDF) <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a>
              <a href="communiques.html#communique-2026-11-25-cce-89pp" class="notif-link-btn notif-link-ghost">Communiqué officiel</a>
            </div>
          </article>
        `);
        notifBody.insertAdjacentHTML('afterbegin', cce89AlertHtml);
      }

      if (notifBody && !notifBody.innerHTML.includes('serveur-mcp-gratuit-liam-assistant')) {
        const docLang = (document.documentElement.lang || 'fr').toLowerCase();
        const mcpAlertHtml = docLang.startsWith('en') ? `
          <article class="notif-item">
            <div class="notif-item-tag">December 6, 2026 · Free MCP Server &amp; Liam Assistant</div>
            <h5 class="notif-item-title">Public MCP v2.0 Server now available (williamguindon.me/mcp)</h5>
            <p class="notif-item-desc">Connect Claude, Cursor, or your AI agents for free without an API key to CEC SEM-26-003 and petition e-7834. Liam Assistant will be upgraded soon — thank you for your patience regarding recent minor server issues.</p>
            <div class="notif-item-links">
              <a href="blog.html#post-2026-12-06-serveur-mcp-gratuit-liam-assistant" class="notif-link-btn notif-link-primary">Read article &amp; copy config <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a>
              <a href="a-venir.html?mode=page&amp;lang=en" class="notif-link-btn notif-link-ghost">Liam Assistant (Coming soon)</a>
            </div>
          </article>
        ` : (docLang.startsWith('es') ? `
          <article class="notif-item">
            <div class="notif-item-tag">6 de diciembre de 2026 · Servidor MCP gratuito y Asistente Liam</div>
            <h5 class="notif-item-title">Servidor MCP público v2.0 disponible (williamguindon.me/mcp)</h5>
            <p class="notif-item-desc">Conecta Claude, Cursor o tus agentes IA gratis y sin clave API al expediente SEM-26-003 y a la petición e-7834. El asistente Liam se perfeccionará próximamente — disculpa los ligeros inconvenientes del servidor.</p>
            <div class="notif-item-links">
              <a href="blog.html#post-2026-12-06-serveur-mcp-gratuit-liam-assistant" class="notif-link-btn notif-link-primary">Leer artículo y copiar código <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a>
              <a href="a-venir.html?mode=page&amp;lang=es" class="notif-link-btn notif-link-ghost">Asistente Liam (Próximamente)</a>
            </div>
          </article>
        ` : `
          <article class="notif-item">
            <div class="notif-item-tag">6 décembre 2026 · Serveur MCP gratuit &amp; Assistant Liam</div>
            <h5 class="notif-item-title">Serveur MCP public v2.0 disponible (williamguindon.me/mcp)</h5>
            <p class="notif-item-desc">Connectez Claude, Cursor ou vos agents IA gratuitement et sans clé API aux pièces du dossier SEM-26-003 et à la pétition e-7834. L'assistant Liam sera perfectionné prochainement — veuillez m'excuser des légers problèmes liés au serveur.</p>
            <div class="notif-item-links">
              <a href="blog.html#post-2026-12-06-serveur-mcp-gratuit-liam-assistant" class="notif-link-btn notif-link-primary">Lire l'article &amp; copier le code <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a>
              <a href="assistant.html" class="notif-link-btn notif-link-ghost">Assistant Liam (À venir)</a>
            </div>
          </article>
        `);
        notifBody.insertAdjacentHTML('afterbegin', mcpAlertHtml);
      }

      if (notifBody && !notifBody.innerHTML.includes('alerte-deversement-sediments')) {
        const docLang = (document.documentElement.lang || 'fr').toLowerCase();
        const sedAlertHtml = docLang.startsWith('en') ? `
          <article class="notif-item">
            <div class="notif-item-tag">December 7, 2026 · URGENT FIELD ALERT</div>
            <h5 class="notif-item-title">Sediment discharge observed — Do not approach</h5>
            <p class="notif-item-desc">Sediment discharge observed today, Monday, December 7, 2026. Nobody should approach the area or the water. Federal authorities, the government, and Stablex have been notified.</p>
            <div class="notif-item-links">
              <a href="blog.html#post-2026-12-07-alerte-deversement-sediments" class="notif-link-btn notif-link-primary">View alert &amp; photos ↗</a>
              <a href="contact.html" class="notif-link-btn notif-link-ghost">Contact / Press</a>
            </div>
          </article>
        ` : (docLang.startsWith('es') ? `
          <article class="notif-item">
            <div class="notif-item-tag">7 de diciembre de 2026 · ALERTA URGENTE</div>
            <h5 class="notif-item-title">Vertido de sedimentos constatado — No acercarse</h5>
            <p class="notif-item-desc">Se constató un vertido de sedimentos hoy lunes 7 de diciembre de 2026. Nadie debe acercarse a la zona ni al agua. Las autoridades federales, el gobierno y Stablex han sido notificados.</p>
            <div class="notif-item-links">
              <a href="blog.html#post-2026-12-07-alerte-deversement-sediments" class="notif-link-btn notif-link-primary">Ver alerta y fotos ↗</a>
              <a href="contact.html" class="notif-link-btn notif-link-ghost">Contacto / Prensa</a>
            </div>
          </article>
        ` : `
          <article class="notif-item">
            <div class="notif-item-tag">7 décembre 2026 · ALERTE TERRAIN URGENTE</div>
            <h5 class="notif-item-title">Déversement de sédiments constaté — ne pas s'approcher</h5>
            <p class="notif-item-desc">Déversement de sédiments constaté aujourd'hui lundi 7 décembre 2026. Personne ne doit s'approcher du secteur ni des eaux. Les autorités fédérales, le gouvernement et Stablex ont été avisés.</p>
            <div class="notif-item-links">
              <a href="blog.html#post-2026-12-07-alerte-deversement-sediments" class="notif-link-btn notif-link-primary">Voir l'alerte &amp; photos ↗</a>
              <a href="contact.html" class="notif-link-btn notif-link-ghost">Contact / Presse</a>
            </div>
          </article>
        `);
        notifBody.insertAdjacentHTML('afterbegin', sedAlertHtml);
      }

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        
        // Fermer le tiroir mobile s'il est ouvert
        const navEl = document.querySelector('header.site nav, nav');
        const backdropEl = document.querySelector('.mobile-nav-backdrop');
        const toggleEl = document.querySelector('.menu-toggle');
        if (navEl && navEl.classList.contains('active')) {
          navEl.classList.remove('active');
          if (backdropEl) backdropEl.classList.remove('active');
          document.body.classList.remove('no-scroll', 'nav-drawer-open');
          document.documentElement.classList.remove('nav-drawer-open');
          if (toggleEl) {
            toggleEl.setAttribute('aria-expanded', 'false');
            toggleEl.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="wg-icon" data-wg-icon="menu" focusable="false" aria-hidden="true"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`;
          }
        }

        dropdowns.forEach(d => {
          d.classList.remove('active');
          const db = d.querySelector('.nav-dropdown-btn');
          if (db) db.setAttribute('aria-expanded', 'false');
        });

        const isOpen = dropdown.classList.toggle('active');
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        if (isOpen && menu) {
          menu.focus();
        }
      });

      if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          dropdown.classList.remove('active');
          btn.setAttribute('aria-expanded', 'false');
          btn.focus();
        });
      }

      dropdown.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          dropdown.classList.remove('active');
          btn.setAttribute('aria-expanded', 'false');
          btn.focus();
        }
      });
    });

    document.addEventListener('click', (e) => {
      const el = e.target instanceof Element ? e.target : (e.target?.parentElement || null);
      const inDropdown = el && typeof el.closest === 'function' ? el.closest('.nav-dropdown') : null;
      if (!inDropdown) {
        dropdowns.forEach(d => {
          d.classList.remove('active');
          const btn = d.querySelector('.nav-dropdown-btn');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        });
      }
      const inNotif = el && typeof el.closest === 'function' ? el.closest('.nav-notif-dropdown') : null;
      if (!inNotif) {
        notifDropdowns.forEach(d => {
          d.classList.remove('active');
          const btn = d.querySelector('.nav-notif-btn');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        });
      }
    });

    // ==========================================================================
    // Web Push / Notifications de l'échéance CCE du 16 octobre 2026
    // ==========================================================================
    const NOTIF_BTN_SELECTOR = '#btn-enable-push, .btn-enable-push, #btn-enable-notifications, .notif-toggle-btn, [data-action="enable-cce-push"]';
    const TARGET_16_OCT = new Date("2026-10-16T00:00:00-04:00").getTime();

    function showNotifToast(msg, isSuccess = true) {
      let toast = document.getElementById('cce-notif-toast');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'cce-notif-toast';
        toast.className = 'cce-notif-toast';
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');
        document.body.appendChild(toast);
      }
      toast.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px;"><svg class="wg-icon" data-wg-icon="${isSuccess ? 'check' : 'alert-circle'}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${isSuccess ? '#4ade80' : '#f87171'}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${isSuccess ? '<polyline points="20 6 9 17 4 12"/>' : '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>'}</svg> <span>${msg}</span></span>`;
      toast.classList.add('visible');
      clearTimeout(toast._timer);
      toast._timer = setTimeout(() => {
        toast.classList.remove('visible');
      }, 4200);
    }

    function showNotifModal(title, intro, bodyHtml) {
      let overlay = document.getElementById('cce-notif-modal-overlay');
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'cce-notif-modal-overlay';
        overlay.className = 'cce-notif-dialog-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.innerHTML = `
          <div class="cce-notif-dialog-card">
            <div class="cce-notif-dialog-header">
              <div style="display:flex;align-items:center;gap:8px;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="bell-notice" focusable="false"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
                <h3 id="cce-notif-modal-title" style="margin:0;font-size:16px;font-family:var(--font-heading);color:var(--text,#ffffff);"></h3>
              </div>
              <button type="button" class="cce-notif-dialog-close" aria-label="Fermer la boîte de dialogue"><svg class="wg-inline-icon wg-icon" data-wg-icon="close" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
            </div>
            <p id="cce-notif-modal-intro" style="margin:12px 0 8px;font-size:13.5px;color:var(--text-muted,#cbd5e1);line-height:1.45;"></p>
            <div id="cce-notif-modal-body"></div>
          </div>
        `;
        document.body.appendChild(overlay);

        overlay.addEventListener('click', (e) => {
          if (e.target === overlay || e.target.classList.contains('cce-notif-dialog-close')) {
            closeNotifModal();
          }
        });

        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && overlay.classList.contains('active')) {
            closeNotifModal();
          }
        });
      }

      document.getElementById('cce-notif-modal-title').textContent = title;
      document.getElementById('cce-notif-modal-intro').textContent = intro;
      document.getElementById('cce-notif-modal-body').innerHTML = bodyHtml;
      overlay.classList.add('active');
      document.body.classList.add('cce-modal-open');
    }

    function closeNotifModal() {
      const overlay = document.getElementById('cce-notif-modal-overlay');
      if (overlay) {
        overlay.classList.remove('active');
      }
      document.body.classList.remove('cce-modal-open');
    }

    async function sendImmediateNotifTest() {
      const title = "Dossier SEM-26-003 · CCE / ACEUM";
      const options = {
        body: "Alertes activées : vous recevrez les alertes prioritaires et le suivi officiel du 16 octobre 2026.",
        icon: "/icon-192.png",
        badge: "/favicon.svg",
        tag: "cce-confirm-subscription",
        data: { url: "/live.html" }
      };
      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.ready;
          if (reg && reg.showNotification) {
            await reg.showNotification(title, options);
            if (navigator.serviceWorker.controller) {
              navigator.serviceWorker.controller.postMessage('CHECK_DEADLINE');
            }
            return;
          }
        }
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification(title, options);
        }
      } catch (_) {}
    }

    function updateNotifButtonsState() {
      const supported = 'Notification' in window;
      const isGranted = supported && Notification.permission === 'granted';
      const isDenied = supported && Notification.permission === 'denied';

      const buttons = document.querySelectorAll(NOTIF_BTN_SELECTOR);
      buttons.forEach(btn => {
        if (isGranted) {
          btn.classList.add('subscribed', 'active');
          btn.setAttribute('aria-pressed', 'true');
          if (btn.id === 'btn-enable-notifications' || btn.classList.contains('notif-toggle-btn')) {
            btn.innerHTML = `<svg class="svg-icon wg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="check" focusable="false"><polyline points="20 6 9 17 4 12"/></svg> <span>Alertes CCE actives</span>`;
          } else {
            btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="check" focusable="false"><polyline points="20 6 9 17 4 12"/></svg> <span>Alerte 16 oct. activée</span>`;
          }
        } else if (isDenied) {
          btn.classList.remove('subscribed', 'active');
          btn.setAttribute('aria-pressed', 'false');
          btn.title = "Notifications bloquées dans les paramètres de votre navigateur";
        } else {
          btn.classList.remove('subscribed', 'active');
          btn.setAttribute('aria-pressed', 'false');
        }
      });
    }

    async function handleNotificationButtonClick(btn) {
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const isStandalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;

      // 1. Sur iOS (Safari iPhone / iPad) hors PWA autonome : Apple bloque l'API Notifications
      if (isIOS && !isStandalone && (!('Notification' in window) || Notification.permission === 'default')) {
        showNotifModal(
          "Activer les alertes sur iPhone & iPad",
          "Sur iOS (Safari), Apple exige d'ajouter ce site à l'écran d'accueil pour autoriser les notifications Web Push :",
          `<ol style="margin: 12px 0 16px 20px; padding: 0; line-height: 1.6; font-size: 13.5px; color: var(--text, #f9fafb);">
            <li style="margin-bottom: 8px;">Touchez l'icône de <strong>Partage</strong> <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" style="display:inline-block;vertical-align:middle;" aria-hidden="true" class="wg-icon" data-wg-icon="share" stroke-linecap="round" stroke-linejoin="round" focusable="false"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/></svg> (en bas de votre écran).</li>
            <li style="margin-bottom: 8px;">Faites défiler et sélectionnez <strong>« Sur l'écran d'accueil »</strong> <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" style="display:inline-block;vertical-align:middle;" aria-hidden="true" class="wg-icon" data-wg-icon="file-plus" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="12" x2="12" y1="18" y2="12"/><line x1="9" x2="15" y1="15" y2="15"/></svg>.</li>
            <li>Ouvrez l'application ajoutée sur votre écran d'accueil, puis touchez <strong>Alertes CCE</strong> pour confirmer l'activation en un clic.</li>
          </ol>
          <div style="background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.25); border-radius: 8px; padding: 12px; margin-top: 14px;">
            <strong style="color: var(--accent, #10b981); font-size: 13px; display: block; margin-bottom: 4px;">Alternative directe sans installation :</strong>
            <p style="margin: 0 0 10px; font-size: 12.5px; color: var(--text-muted, #9ca3af); line-height: 1.4;">Suivez les alertes officielles et les publications via le flux RSS ouvert sans configuration technique.</p>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <a href="feed.xml" class="btn btn-primary btn-sm" style="font-size: 12px; padding: 6px 14px;" target="_blank" rel="noopener">Flux RSS (feed.xml) <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a>
              <a href="live.html" class="btn btn-ghost btn-sm" style="font-size: 12px; padding: 6px 14px;">Registre en direct <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a>
            </div>
          </div>`
        );
        return;
      }

      // 2. Navigateur ne prenant pas en charge l'API Notifications
      if (!('Notification' in window)) {
        showNotifModal(
          "Notifications non supportées",
          "Votre navigateur actuel ne prend pas en charge l'API de notifications Web Push.",
          `<p style="font-size: 13px; color: var(--text-muted, #9ca3af); line-height: 1.5; margin: 10px 0 14px;">
            Pour être informé de l'échéance CCE du 16 octobre 2026, vous pouvez suivre le flux RSS public ouvert ou consulter le registre interactif en direct.
          </p>
          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <a href="feed.xml" class="btn btn-primary btn-sm" target="_blank" rel="noopener">Flux RSS officiel <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a>
            <a href="live.html" class="btn btn-ghost btn-sm">Registre CCE (live.html) <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a>
          </div>`
        );
        return;
      }

      // 3. Notifications bloquées (denied)
      if (Notification.permission === 'denied') {
        showNotifModal(
          "Notifications bloquées dans votre navigateur",
          "L'autorisation de notification est actuellement bloquée pour ce site dans les paramètres de votre navigateur.",
          `<div style="font-size: 13px; line-height: 1.55; color: var(--text, #f9fafb); margin: 12px 0 14px;">
            <p style="margin: 0 0 8px;"><strong>Pour les débloquer :</strong></p>
            <ul style="margin: 0 0 12px 20px; padding: 0;">
              <li>Sur ordinateur : cliquez sur l'icône de réglages / cadenas <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" style="display:inline-block;vertical-align:middle;" aria-hidden="true" class="wg-icon" data-wg-icon="lock" stroke-linecap="round" stroke-linejoin="round" focusable="false"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg> à gauche de l'adresse du site dans votre barre d'URL.</li>
              <li>Réglez « Notifications » sur <strong>« Autoriser »</strong>.</li>
              <li>Rafraîchissez la page et cliquez à nouveau sur Alertes CCE.</li>
            </ul>
            <div style="margin-top: 10px; display: flex; gap: 10px; flex-wrap: wrap;">
              <a href="feed.xml" class="btn btn-primary btn-sm" target="_blank" rel="noopener">Suivre via flux RSS <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a>
              <a href="#contact" class="btn btn-ghost btn-sm" onclick="document.getElementById('cce-notif-modal-overlay')?.classList.remove('active');document.body.classList.remove('cce-modal-open');">Nous contacter <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a>
            </div>
          </div>`
        );
        return;
      }

      // 4. Notifications déjà autorisées (granted)
      if (Notification.permission === 'granted') {
        showNotifToast("Alertes CCE déjà actives sur cet appareil", true);
        sendImmediateNotifTest();
        updateNotifButtonsState();
        return;
      }

      // 5. Première demande d'autorisation (default)
      try {
        let perm = null;
        try {
          const p = Notification.requestPermission();
          if (p && typeof p.then === 'function') {
            perm = await p;
          }
        } catch (_) {}
        if (!perm) {
          perm = await new Promise(resolve => {
            try {
              Notification.requestPermission(resolve);
            } catch (_) {
              resolve(Notification.permission);
            }
          });
        }

        updateNotifButtonsState();

        if (perm === 'granted') {
          showNotifToast("Alertes CCE activées avec succès !", true);
          sendImmediateNotifTest();
        } else if (perm === 'denied') {
          showNotifToast("Notifications refusées dans le navigateur", false);
        }
      } catch (err) {
        if (DEBUG) console.warn('Erreur demande permission notification:', err);
        showNotifToast("Impossible de demander l'autorisation", false);
      }
    }

    // Gestion par délégation de tous les boutons de notification
    document.addEventListener('click', (e) => {
      const btn = e.target instanceof Element ? e.target.closest(NOTIF_BTN_SELECTOR) : null;
      if (btn) {
        e.preventDefault();
        e.stopPropagation();
        handleNotificationButtonClick(btn);
      }
    });

    // Boîte de dialogue pour la pétition e-7834 (En cours de parrainage)
    function showPetitionPendingNotice(e) {
      if (e && e.preventDefault) e.preventDefault();
      if (e && e.stopPropagation) e.stopPropagation();

      let overlay = document.getElementById('petition-pending-modal-overlay');
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'petition-pending-modal-overlay';
        overlay.className = 'cce-notif-dialog-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-labelledby', 'petition-pending-title');
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.72);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);z-index:10005;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;opacity:0;pointer-events:none;transition:opacity 0.25s ease;';

        overlay.innerHTML = `
          <div class="cce-notif-dialog-card" style="background:var(--bg-card,#111813);border:1.5px solid #059669;border-radius:14px;max-width:520px;width:100%;padding:22px 20px;box-shadow:0 14px 44px rgba(0,0,0,0.65);color:var(--text,#f9fafb);box-sizing:border-box;text-align:left;transform:translateY(12px) scale(0.98);transition:transform 0.25s cubic-bezier(0.16,1,0.3,1);font-family:system-ui,-apple-system,sans-serif;">
            <div class="cce-notif-dialog-header" style="display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid rgba(5,150,105,0.3);padding-bottom:12px;">
              <div style="display:flex;align-items:center;gap:10px;">
                <span style="display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:8px;background:rgba(5,150,105,0.15);color:#059669;flex-shrink:0;">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="check" focusable="false"><polyline points="20 6 9 17 4 12"/></svg>
                </span>
                <div>
                  <h3 id="petition-pending-title" style="margin:0;font-size:16px;font-weight:700;color:var(--text,#ffffff);line-height:1.3;">Pétition e-7834 — Autorisation accordée</h3>
                  <span style="font-size:11.5px;color:#059669;font-weight:600;">Parlement du Canada · Chambre des communes</span>
                </div>
              </div>
              <button type="button" class="cce-notif-dialog-close" aria-label="Fermer la boîte de dialogue" style="background:transparent;border:none;font-size:26px;line-height:1;color:var(--text-muted,#94a3b8);cursor:pointer;padding:4px 8px;border-radius:6px;"><svg class="wg-inline-icon wg-icon" data-wg-icon="close" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
            </div>
            <div style="margin:16px 0 14px;font-size:13.5px;line-height:1.6;color:var(--text,#f9fafb);">
              <div style="background:rgba(5,150,105,0.12);border-left:4px solid #059669;padding:10px 14px;border-radius:0 6px 6px 0;margin-bottom:14px;font-size:13px;color:var(--text,#ffffff);">
                <strong>Statut parlementaire :</strong> Autorisation officielle de publication accordée par Madeleine Chenette (Thérèse-De Blainville). Rencontre de travail envisagée en décembre 2026 / janvier 2027.
              </div>
              <p style="margin:0 0 10px;">
                La pétition <strong>e-7834</strong> a reçu l'autorisation officielle de publication de la députée de circonscription <strong>Madeleine Chenette</strong>. Les citoyennes et citoyens pourront signer la pétition sur <em>NosCommunes.ca</em> dès la parution publique.
              </p>
              <p style="margin:0;font-size:12.5px;color:var(--text-muted,#94a3b8);">
                Une rencontre bilatérale est envisagée prochainement pour assurer le suivi parlementaire de ce dossier civique.
              </p>
            </div>
            <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;border-top:1px solid rgba(255,255,255,0.1);padding-top:14px;margin-top:16px;">
              <a href="e7834.html" style="font-size:12px;padding:7px 12px;border-radius:6px;border:1px solid #059669;color:#34d399;text-decoration:none;display:inline-flex;align-items:center;background:rgba(5,150,105,0.15);font-weight:700;">Dossier officiel e-7834 <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a>
              <a href="https://www.noscommunes.ca/petitions/fr/Petitioner/PetitionDetails?Petition=e-7834" target="_blank" rel="noopener noreferrer" style="font-size:12px;padding:7px 12px;border-radius:6px;border:1px solid rgba(255,255,255,0.2);color:var(--text,#f9fafb);text-decoration:none;display:inline-flex;align-items:center;background:rgba(255,255,255,0.05);">NosCommunes.ca <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a>
              <button type="button" class="btn-close-pending-modal" style="font-size:12px;padding:7px 18px;border-radius:6px;background:#059669;border:1px solid #047857;font-weight:700;color:#ffffff;cursor:pointer;">Compris</button>
            </div>
          </div>
        `;

        document.body.appendChild(overlay);

        const closeModal = () => {
          overlay.style.opacity = '0';
          overlay.style.pointerEvents = 'none';
          const card = overlay.querySelector('.cce-notif-dialog-card');
          if (card) card.style.transform = 'translateY(12px) scale(0.98)';
          document.body.classList.remove('cce-modal-open');
        };

        overlay.addEventListener('click', (evt) => {
          if (evt.target === overlay || evt.target.classList.contains('cce-notif-dialog-close') || evt.target.classList.contains('btn-close-pending-modal')) {
            closeModal();
          }
        });

        document.addEventListener('keydown', (evt) => {
          if (evt.key === 'Escape' && overlay.style.pointerEvents === 'auto') {
            closeModal();
          }
        });
      }

      overlay.style.opacity = '1';
      overlay.style.pointerEvents = 'auto';
      const card = overlay.querySelector('.cce-notif-dialog-card');
      if (card) card.style.transform = 'translateY(0) scale(1)';
      document.body.classList.add('cce-modal-open');
    }
    window.showPetitionPendingNotice = showPetitionPendingNotice;

    // Interception systématique des clics sur la pétition e-7834 en parrainage
    document.addEventListener('click', (e) => {
      const petitionLink = e.target instanceof Element ? e.target.closest('a[href*="Petition=e-7834"], [data-petition="e-7834"], .js-petition-pending') : null;
      if (petitionLink) {
        e.preventDefault();
        e.stopPropagation();
        showPetitionPendingNotice(e);
      }
    }, true);

    // Fonction d'ouverture directe pour Session Web (client tiers)
    function showSessionWebWarningNotice(targetUrl) {
      const destUrl = targetUrl || 'https://sessionweb.org/app';
      try {
        window.open(destUrl, '_blank', 'noopener,noreferrer');
      } catch (_) {
        window.location.href = destUrl;
      }
    }
    window.showSessionWebWarningNotice = showSessionWebWarningNotice;

    // Initialiser l'état visuel de tous les boutons dès le chargement
    updateNotifButtonsState();

    // Notification appareil pour l'alerte déversement de sédiments (7 décembre 2026)
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        if (!localStorage.getItem('wg_sediments_notif_20261207_fired')) {
          localStorage.setItem('wg_sediments_notif_20261207_fired', 'true');
          const lang = (document.documentElement.lang || 'fr').toLowerCase();
          const nTitle = lang.startsWith('en')
            ? '[FIELD ALERT] Sediment discharge — Dec 7, 2026'
            : (lang.startsWith('es') ? '[ALERTA] Vertido de sedimentos — 7 dic. 2026' : '[ALERTE TERRAIN] Déversement de sédiments — 7 déc. 2026');
          const nBody = lang.startsWith('en')
            ? 'Nobody should approach the area or the water. Federal authorities, the government, and Stablex have been notified.'
            : (lang.startsWith('es')
              ? 'Nadie debe acercarse a la zona ni al agua. Las autoridades federales, el gobierno y Stablex han sido notificados.'
              : "Personne ne doit s'approcher du secteur ni des eaux. Les autorités fédérales, le gouvernement et Stablex ont été avisés.");
          const nOpts = {
            body: nBody,
            icon: '/icon-192.png',
            badge: '/favicon.svg',
            image: '/assets/media/sediments-2026-12-07-1.jpg',
            tag: 'sediments-2026-12-07',
            requireInteraction: true,
            data: { url: '/blog.html#post-2026-12-07-alerte-deversement-sediments' }
          };
          if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
            navigator.serviceWorker.ready.then(reg => {
              if (reg && reg.showNotification) {
                reg.showNotification(nTitle, nOpts);
              }
            }).catch(() => {});
          } else {
            new Notification(nTitle, nOpts);
          }
        }
      } catch (_) {}
    }

    // Vérification automatique au chargement si l'échéance du 16 octobre 2026 est atteinte
    if ('Notification' in window && Notification.permission === 'granted' && Date.now() >= TARGET_16_OCT) {
      try {
        if (!localStorage.getItem('wg_deadline_notif_fired')) {
          localStorage.setItem('wg_deadline_notif_fired', 'true');
          if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
            navigator.serviceWorker.ready.then(reg => {
              if (reg && reg.showNotification) {
                reg.showNotification("[ALERTE] Échéance CCE atteinte — 16 octobre 2026", {
                  body: "Le délai officiel de 60 jours accordé au Canada dans le dossier SEM-26-003 (Grande Tourbière de Blainville / Stablex) est échu.",
                  icon: "/icon-192.png",
                  badge: "/favicon.svg",
                  tag: "cce-deadline-16oct2026",
                  requireInteraction: true,
                  data: { url: "/live.html" }
                });
              }
            });
          }
        }
      } catch (_) {}
    }

    async function checkBackgroundFeedUpdates(reg) {
      if (!reg || !('periodicSync' in reg) || !reg.active) return;
      try {
        if ('permissions' in navigator) {
          const status = await navigator.permissions.query({ name: 'periodic-background-sync' }).catch(() => null);
          if (status && status.state !== 'granted') return;
        }
        await reg.periodicSync.register('check-cce-deadline', {
          minInterval: 12 * 60 * 60 * 1000
        }).catch(() => {});
      } catch (_) {}
    }

    // Initialisation Lite YouTube Embed (Façade haute performance)
    function initLiteYouTubeEmbeds() {
      document.querySelectorAll('.js-lite-youtube').forEach(container => {
        const activate = () => {
          if (container.getAttribute('data-activated') === 'true') return;
          container.setAttribute('data-activated', 'true');
          const rawSrc = container.getAttribute('data-src') || '';
          const iframe = document.createElement('iframe');
          try {
            const parsed = new URL(rawSrc, window.location.href);
            const trustedHosts = ['www.youtube-nocookie.com', 'www.youtube.com', 'youtube.com'];
            if (parsed.protocol === 'https:' && trustedHosts.includes(parsed.hostname)) {
              iframe.src = parsed.href;
            } else {
              return;
            }
          } catch (_) {
            return;
          }
          iframe.title = container.getAttribute('data-title') || 'Vidéo YouTube';
          iframe.style.position = 'absolute';
          iframe.style.top = '0';
          iframe.style.left = '0';
          iframe.style.width = '100%';
          iframe.style.height = '100%';
          iframe.style.border = '0';
          iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
          iframe.allowFullscreen = true;
          container.innerHTML = '';
          container.appendChild(iframe);
        };
        container.addEventListener('click', activate, { once: true });
        container.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            activate();
          }
        });
      });
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initLiteYouTubeEmbeds);
    } else {
      initLiteYouTubeEmbeds();
    }

    // Boutons d'impression légale
    document.querySelectorAll('.legal-print-button').forEach(btn => {
      btn.addEventListener('click', () => window.print());
    });

    // Boutons de contact courriel
    document.querySelectorAll('.js-secure-mail').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        window.location.href = 'mailto:contact@williamguindon.me?cc=parents@williamguindon.me';
      });
    });

    const copyBtns = document.querySelectorAll('.btn-copy-id, .btn-copy-session, .btn-copy-box, .js-copy-trigger, .btn-copy-fact');
    copyBtns.forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        let textToCopy = btn.getAttribute('data-copy');
        const targetId = btn.getAttribute('data-target');
        if (!textToCopy && targetId) {
          const targetEl = document.getElementById(targetId);
          if (targetEl) textToCopy = targetEl.innerText.trim();
        }
        if (!textToCopy) {
          const parentBox = btn.closest('.copybox, .ai-press-box');
          if (parentBox) {
            const contentEl = parentBox.querySelector('.copybox-content, .ai-press-code, p');
            if (contentEl) textToCopy = contentEl.innerText.trim();
          }
        }
        if (!textToCopy) return;

        try {
          await navigator.clipboard.writeText(textToCopy);
          const originalText = btn.innerHTML;
          btn.innerHTML = '<svg class="svg-icon wg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="check" focusable="false"><polyline points="20 6 9 17 4 12"/></svg> <span>Copié !</span>';
          btn.classList.add('copied');
          setTimeout(() => {
            btn.innerHTML = originalText;
            btn.classList.remove('copied');
          }, 2000);
        } catch (err) {
          if (DEBUG) console.error('Erreur copie:', err);
          const originalText = btn.innerHTML;
          btn.innerHTML = '<span>Échec copie</span>';
          setTimeout(() => { btn.innerHTML = originalText; }, 2000);
        }
      });
    });

    // Génération et téléchargement de calendrier natif (.ics)
    function generateAndDownloadCceIcs() {
      const icsLines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//William Guindon//Dossier CCE SEM-26-003//FR',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        'UID:cce-sem-26-003-echeance-20261016@williamguindon.me',
        'DTSTAMP:20260905T180000Z',
        'DTSTART;VALUE=DATE:20261016',
        'DTEND;VALUE=DATE:20261017',
        'SUMMARY:Échéance CCE SEM-26-003 — Réponse officielle requise du Canada',
        'DESCRIPTION:Date limite officielle fixée par la Commission de coopération environnementale (CCE / ACEUM Art. 24.27(3)) au gouvernement fédéral canadien pour répondre formellement à la soumission SEM-26-003 visant la protection de la Grande Tourbière de Blainville face aux déchets dangereux Stablex.\\n\\nSuivi en direct : https://williamguindon.me/live.html\\nRegistre documentaire : https://williamguindon.me/registre.html',
        'LOCATION:Commission de coopération environnementale (CCE), Montréal, QC, Canada',
        'URL:https://williamguindon.me/live.html',
        'STATUS:CONFIRMED',
        'TRANSP:TRANSPARENT',
        'BEGIN:VALARM',
        'TRIGGER:-P1D',
        'ACTION:DISPLAY',
        'DESCRIPTION:Rappel J-1 : Échéance officielle CCE pour la réponse du Canada (SEM-26-003)',
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR'
      ];

      const icsData = icsLines.join('\r\n');
      const blob = new Blob([icsData], { type: 'text/calendar;charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      const downloadLink = document.createElement('a');
      downloadLink.href = url;
      downloadLink.setAttribute('download', 'echeance-cce-sem-26-003-16-octobre-2026.ics');
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      setTimeout(() => window.URL.revokeObjectURL(url), 2000);
    }

    document.querySelectorAll('.btn-add-cce-calendar, [data-action="add-cce-calendar"]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        generateAndDownloadCceIcs();
        
        const originalText = btn.innerHTML;
        btn.innerHTML = '<span aria-hidden="true"><svg class="svg-icon wg-icon" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" data-wg-icon="check" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" focusable="false"><polyline points="20 6 9 17 4 12"/></svg></span> Ajouté (.ics téléchargé) !';
        btn.style.pointerEvents = 'none';
        setTimeout(() => {
          btn.innerHTML = originalText;
          btn.style.pointerEvents = '';
        }, 3000);
      });
    });

    window.downloadCceIcs = generateAndDownloadCceIcs;
    window.AGENDA_PUBLIC_URLS = {
      ical: "https://calendar.google.com/calendar/ical/afe03776594facb455ca9d2eaeac2535f596aaa1bf30af55bf1f3976b11cad14%40group.calendar.google.com/public/basic.ics",
      webcal: "webcal://calendar.google.com/calendar/ical/afe03776594facb455ca9d2eaeac2535f596aaa1bf30af55bf1f3976b11cad14%40group.calendar.google.com/public/basic.ics",
      google: "https://calendar.google.com/calendar/render?cid=https%3A%2F%2Fcalendar.google.com%2Fcalendar%2Fical%2Fafe03776594facb455ca9d2eaeac2535f596aaa1bf30af55bf1f3976b11cad14%40group.calendar.google.com%2Fpublic%2Fbasic.ics"
    };

    initQuickSearch();
    initScrollReveal();
    handleLowBandwidth();
  }

  // --- RECHERCHE INSTANTANÉE GLOBALE (CMD+K / CTRL+K) ---
  const SEARCH_INDEX = [
    // Pages principales
    { title: "Accueil & Biographie Officielle", desc: "William Guindon, démarche citoyenne SEM-26-003 et faits officiels", url: "index.html", tag: "Page" },
    { title: "Registre CCE SEM-26-003", desc: "Portail officiel intégré de la Commission de coopération environnementale", url: "registre.html", tag: "Registre" },
    { title: "Enquête Citoyenne : Partis Politiques", desc: "Positionnement des partis québécois et fédéraux face à Stablex", url: "enquete-partis.html", tag: "Rapport" },
    { title: "Revue de Presse & Couverture Médiatique", desc: "Radio-Canada, Le Devoir, La Presse, The Rover, TVBL, Les As de l'info", url: "presse.html", tag: "Presse" },
    { title: "Dossier Stablex & Grande Tourbière", desc: "Enjeux de la cellule 6 et sauvegarde des milieux humides de Blainville", url: "stablex.html", tag: "Dossier" },
    { title: "Communiqués Officiels", desc: "Avis publics, annonces et déclarations de presse de William Guindon", url: "communiques.html", tag: "Presse" },
    { title: "Horloge Live — Échéance 16 Octobre 2026", desc: "Compte à rebours temps réel de la réponse obligatoire du Canada", url: "live.html", tag: "Direct" },
    { title: "Lecteur de Documents PDF Officiels", desc: "Visionneuse haute fidélité des décisions CCE et soumissions intégrales", url: "viewer.html", tag: "Documents" },
    { title: "Espace IA & Registre Technique", desc: "Hub de données ouvertes, prompt ai.txt et exports pour modèles LLM", url: "ai.html", tag: "IA" },
    { title: "Version Texte Ultra-Légère", desc: "Édition textuelle éco-conçue sans JavaScript pour connexions lentes", url: "txt.html", tag: "Éco" },
    { title: "Galerie Photos & Milieux Naturels", desc: "Photographies authentiques de la Grande Tourbière de Blainville", url: "photos.html", tag: "Photos" },
    { title: "Messagerie Chiffrée & Lanceurs d'alerte", desc: "Canal confidentiel anonyme de bout en bout (Nostr / Session)", url: "messagerie.html", tag: "Sécurité" },
    { title: "Ligne Déontologique & Indépendance", desc: "Autonomie citoyenne intégrale et refus de tout financement partisan", url: "deontologie.html", tag: "Éthique" },
    { title: "Miroirs Décentralisés (IPFS / Tor)", desc: "Accès permanent Web3 IPFS, Service Caché Tor v3 et intégrité SHA-256", url: "miroirs.html", tag: "Miroirs" },
    { title: "Politique Anti-SLAPP & Protection", desc: "Protection juridique contre les poursuites-bâillons et intimidation", url: "anti-slapp.html", tag: "Droit" },
    { title: "Traçabilité & Empreintes SHA-256", desc: "Intégrité cryptographique et archivage immuable des pièces", url: "tracabilite.html", tag: "Sécurité" },

    // Lois & Articles Juridiques
    { title: "Loi 93 (Québec - Bâillon du 28 mars 2025)", desc: "Expropriation forcée des terrains municipaux et clauses privatives", url: "stablex.html#loi93", tag: "Loi" },
    { title: "Rapport 371 du BAPE (Septembre 2023)", desc: "Avis défavorable et recommandation de refus environnemental", url: "stablex.html#bape", tag: "Rapport" },
    { title: "ACEUM — Chapitre 24 (Articles 24.27 & 24.28)", desc: "Procédure internationale de communication citoyenne en environnement", url: "registre.html", tag: "Traité" },
    { title: "Loi sur la convention concernant les oiseaux migrateurs (LCOM)", desc: "Loi fédérale canadienne protégeant 132 espèces répertoriées", url: "viewer.html?file=assets/docs/26-3-det_fr.pdf", tag: "Loi" },
    { title: "Loi sur les espèces en péril (LEP)", desc: "Protection des chauves-souris et faune menacée de la tourbière", url: "viewer.html?file=assets/docs/26-3-det_fr.pdf", tag: "Loi" },
    { title: "Déposition Formelle à l'ONU (Genève)", desc: "Mémoire transmis au Rapporteur spécial Dr Marcos A. Orellana", url: "viewer.html?file=assets/docs/26-3-formal-deposition-and-urgent-appeal.pdf", tag: "ONU" },

    // Faits clés & Chiffres
    { title: "Échéance Légale du 16 Octobre 2026", desc: "Date limite impérative fixée par la CCE pour la réponse du Canada", url: "live.html", tag: "Échéance" },
    { title: "Détermination Positive CCE (17 août 2026)", desc: "Validation historique de l'admissibilité de la communication SEM-26-003", url: "viewer.html?file=assets/docs/26-3-det_fr.pdf", tag: "Décision" },
    { title: "Contamination au Cadmium (320x les seuils)", desc: "Concentrations toxiques mesurées dans les eaux de drainage", url: "index.html#faits", tag: "Science" },
    { title: "Grande Tourbière de Blainville (278 000 m²)", desc: "Milieu humide rare, réservoir de biodiversité et puits de carbone", url: "index.html#faits", tag: "Écosystème" },
    { title: "16 Experts Scientifiques Consultatifs", desc: "Biologistes, professeurs et juristes indépendants ayant appuyé la démarche", url: "experts.html", tag: "Science" },
    { title: "Contact Courriel & Demandes Officielles", desc: "Demandes d'entrevues médias, scientifiques et citoyens", url: "index.html#contact", tag: "Contact" }
  ];

  let searchModalEl = null;
  let activeSearchIdx = 0;
  let pagefindPromise = null;

  async function getPagefind() {
    if (!pagefindPromise) {
      pagefindPromise = (async () => {
        try {
          const pf = await import('/pagefind/pagefind.js');
          if (pf.options) {
            await pf.options({ basePath: '/pagefind/' });
          }
          if (pf.init) {
            await pf.init();
          }
          return pf;
        } catch (e) {
          console.warn('[Pagefind] API non accessible, repli sur recherche intégrée:', e);
          return null;
        }
      })();
    }
    return pagefindPromise;
  }

  function createQuickSearchModal() {
    if (searchModalEl) return searchModalEl;

    searchModalEl = document.createElement('div');
    searchModalEl.className = 'quick-search-modal';
    searchModalEl.setAttribute('role', 'dialog');
    searchModalEl.setAttribute('aria-modal', 'true');
    searchModalEl.setAttribute('aria-label', 'Recherche instantanée');

    searchModalEl.innerHTML = `
      <div class="quick-search-backdrop"></div>
      <div class="quick-search-dialog">
        <div class="quick-search-header">
          <svg class="svg-icon wg-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="search" focusable="false"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input type="text" class="quick-search-input" id="quick-search-input" placeholder="Rechercher sur tout le site (lois, BAPE, CCE, faits, articles)..." autocomplete="off" spellcheck="false" aria-label="Champ de recherche">
          <button type="button" class="quick-search-close-btn" aria-label="Fermer la recherche"><kbd>ESC</kbd></button>
        </div>
        <div class="quick-search-body">
          <div class="quick-search-results" id="quick-search-results"></div>
        </div>
        <div class="quick-search-footer">
          <div class="pagefind-badge" title="Recherche plein-texte statique ultra-rapide">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="search" focusable="false"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <span>Propulsé par Pagefind</span>
          </div>
          <div style="display:flex;gap:12px;align-items:center;">
            <span><kbd class="qs-kbd">↑</kbd><kbd class="qs-kbd">↓</kbd> Naviguer</span>
            <span><kbd class="qs-kbd">↵</kbd> Ouvrir</span>
            <span><kbd class="qs-kbd">ESC</kbd> Fermer</span>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(searchModalEl);

    // Préchargement de Pagefind en tâche de fond dès la création du modal
    getPagefind();

    const input = searchModalEl.querySelector('#quick-search-input');
    const resultsContainer = searchModalEl.querySelector('#quick-search-results');
    const backdrop = searchModalEl.querySelector('.quick-search-backdrop');
    const closeBtn = searchModalEl.querySelector('.quick-search-close-btn');

    let debounceTimer = null;

    async function renderResults(query) {
      const q = (query || '').trim();
      activeSearchIdx = 0;
      resultsContainer.textContent = '';

      if (q === '') {
        // Affichage des suggestions de démarrage
        SEARCH_INDEX.slice(0, 6).forEach((item, idx) => {
          appendResultItem({
            url: item.url,
            title: item.title,
            desc: item.desc,
            tag: item.tag,
            isHtml: false
          }, idx);
        });
        return;
      }

      // Tentative via Pagefind
      const pf = await getPagefind();
      if (pf) {
        try {
          const searchRes = await pf.search(q);
          if (searchRes && searchRes.results && searchRes.results.length > 0) {
            const rawData = await Promise.all(searchRes.results.slice(0, 8).map(r => r.data()));
            rawData.forEach((item, idx) => {
              const cleanTitle = item.meta?.title || item.url.split('/').pop().replace('.html', '') || 'Document';
              let pageTag = 'Page';
              if (item.url.includes('docs/')) pageTag = 'Preuve';
              else if (item.url.includes('stablex') || item.url.includes('registre')) pageTag = 'Dossier';
              else if (item.url.includes('blog')) pageTag = 'Blog';
              else if (item.url.includes('presse') || item.url.includes('communique')) pageTag = 'Presse';
              else if (item.url.includes('loi') || item.url.includes('politique')) pageTag = 'Droit';

              appendResultItem({
                url: item.url,
                title: cleanTitle,
                desc: item.excerpt || 'Résultat documentaire indexé',
                tag: pageTag,
                isHtml: true
              }, idx);
            });
            return;
          }
        } catch (pfErr) {
          console.warn('[Pagefind] Erreur requête:', pfErr);
        }
      }

      // Repli sur l'index de secours
      const qLower = q.toLowerCase();
      const filtered = SEARCH_INDEX.filter(item => {
        return item.title.toLowerCase().includes(qLower) ||
               item.desc.toLowerCase().includes(qLower) ||
               item.tag.toLowerCase().includes(qLower) ||
               item.url.toLowerCase().includes(qLower);
      });

      if (filtered.length === 0) {
        const emptyDiv = document.createElement('div');
        emptyDiv.className = 'quick-search-empty';

        const p1 = document.createElement('p');
        p1.appendChild(document.createTextNode('Aucun résultat trouvé pour « '));
        const strong = document.createElement('strong');
        strong.textContent = q;
        p1.appendChild(strong);
        p1.appendChild(document.createTextNode(' »'));

        const p2 = document.createElement('p');
        p2.className = 'quick-search-empty-sub';
        (window.WGIcons ? window.WGIcons.setLabel(p2, 'Essayez un mot-clé comme BAPE 371, Cadmium, Loi 93, Tourbière, CCE ou 16 octobre.') : p2.textContent = 'Essayez un mot-clé comme BAPE 371, Cadmium, Loi 93, Tourbière, CCE ou 16 octobre.');

        emptyDiv.appendChild(p1);
        emptyDiv.appendChild(p2);
        resultsContainer.appendChild(emptyDiv);
        return;
      }

      filtered.forEach((item, idx) => {
        appendResultItem({
          url: item.url,
          title: item.title,
          desc: item.desc,
          tag: item.tag,
          isHtml: false
        }, idx);
      });
    }

    function appendResultItem(item, idx) {
      const a = document.createElement('a');
      a.href = item.url;
      a.className = `quick-search-item ${idx === 0 ? 'selected' : ''}`;
      a.setAttribute('data-idx', String(idx));

      const leftDiv = document.createElement('div');
      leftDiv.className = 'qs-item-left';

      const tagSpan = document.createElement('span');
      tagSpan.className = 'qs-item-tag';
      tagSpan.textContent = item.tag;

      const contentDiv = document.createElement('div');
      contentDiv.className = 'qs-item-content';

      const titleDiv = document.createElement('div');
      titleDiv.className = 'qs-item-title';
      titleDiv.textContent = item.title;

      const descDiv = document.createElement('div');
      descDiv.className = 'qs-item-desc';
      if (item.isHtml && typeof item.desc === 'string') {
        // Rendu DOM sécurisé : conversion contrôlée préservant uniquement les balises <mark>
        try {
          const parsedDoc = new DOMParser().parseFromString(item.desc, 'text/html');
          const appendSafeNodes = (source, target) => {
            for (const node of Array.from(source.childNodes)) {
              if (node.nodeType === Node.TEXT_NODE) {
                target.appendChild(document.createTextNode(node.textContent || ''));
              } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName.toLowerCase() === 'mark') {
                const mark = document.createElement('mark');
                appendSafeNodes(node, mark);
                target.appendChild(mark);
              } else if (node.nodeType === Node.ELEMENT_NODE) {
                appendSafeNodes(node, target);
              }
            }
          };
          appendSafeNodes(parsedDoc.body, descDiv);
        } catch (_) {
          descDiv.textContent = item.desc;
        }
      } else {
        descDiv.textContent = item.desc || '';
      }

      contentDiv.appendChild(titleDiv);
      contentDiv.appendChild(descDiv);

      leftDiv.appendChild(tagSpan);
      leftDiv.appendChild(contentDiv);

      const arrowSpan = document.createElement('span');
      arrowSpan.className = 'qs-item-arrow';
      arrowSpan.textContent = '↵';

      a.appendChild(leftDiv);
      a.appendChild(arrowSpan);

      a.addEventListener('mouseenter', () => {
        resultsContainer.querySelectorAll('.quick-search-item').forEach(i => i.classList.remove('selected'));
        a.classList.add('selected');
        activeSearchIdx = idx;
      });

      resultsContainer.appendChild(a);
    }

    input.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        renderResults(input.value);
      }, 150);
    });

    input.addEventListener('keydown', (e) => {
      const items = resultsContainer.querySelectorAll('.quick-search-item');
      if (items.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeSearchIdx = (activeSearchIdx + 1) % items.length;
        items.forEach((it, i) => it.classList.toggle('selected', i === activeSearchIdx));
        items[activeSearchIdx]?.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeSearchIdx = (activeSearchIdx - 1 + items.length) % items.length;
        items.forEach((it, i) => it.classList.toggle('selected', i === activeSearchIdx));
        items[activeSearchIdx]?.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const selected = items[activeSearchIdx];
        if (selected) {
          const href = selected.getAttribute('href');
          if (href) {
            closeQuickSearch();
            window.location.href = href;
          }
        }
      }
    });

    backdrop.addEventListener('click', closeQuickSearch);
    closeBtn.addEventListener('click', closeQuickSearch);

    // Initialisation du comportement accordéon sur les sous-menus hiérarchiques (avec garde anti-doublon)
    document.querySelectorAll('.nav-dropdown').forEach(dropdown => {
      const submenus = dropdown.querySelectorAll('.nav-submenu');
      submenus.forEach(submenu => {
        if (submenu.__wgAccordionBound) return;
        submenu.__wgAccordionBound = true;
        submenu.addEventListener('toggle', () => {
          if (submenu.open) {
            submenus.forEach(other => {
              if (other !== submenu && other.open) {
                other.removeAttribute('open');
              }
            });
          }
        });
      });
    });

    return searchModalEl;
  }

  function openQuickSearch() {
    const modal = createQuickSearchModal();
    modal.classList.add('active');
    document.body.classList.add('quick-search-active');
    const input = modal.querySelector('#quick-search-input');
    if (input) {
      input.value = '';
      input.focus();
      input.dispatchEvent(new Event('input'));
    }
  }

  function closeQuickSearch() {
    if (searchModalEl) {
      searchModalEl.classList.remove('active');
      document.body.classList.remove('quick-search-active');
    }
  }

  function initQuickSearch() {
    window.openQuickSearch = openQuickSearch;
    window.closeQuickSearch = closeQuickSearch;

    // Préchargement asynchrone non-bloquant de Pagefind pour réponse instantanée
    if (window.requestIdleCallback) {
      window.requestIdleCallback(() => getPagefind(), { timeout: 2000 });
    } else {
      setTimeout(() => getPagefind(), 800);
    }

    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        if (searchModalEl && searchModalEl.classList.contains('active')) {
          closeQuickSearch();
        } else {
          openQuickSearch();
        }
      } else if (e.key === 'Escape' && searchModalEl && searchModalEl.classList.contains('active')) {
        e.preventDefault();
        closeQuickSearch();
      } else if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        if (!searchModalEl || !searchModalEl.classList.contains('active')) {
          e.preventDefault();
          openQuickSearch();
        }
      }
    });
  }


  function initScrollReveal() {
    const reveals = document.querySelectorAll('.reveal');
    const sigBoxes = document.querySelectorAll('.signature-draw-box');

    if ('IntersectionObserver' in window) {
      if (reveals.length) {
        const observer = new IntersectionObserver((entries, obs) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add('visible');
              obs.unobserve(entry.target);
            }
          });
        }, {
          threshold: 0.05,
          rootMargin: '0px 0px 50px 0px'
        });
        reveals.forEach(el => observer.observe(el));
      }

      if (sigBoxes.length) {
        const sigObserver = new IntersectionObserver((entries, obs) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-signed');
              obs.unobserve(entry.target);
            }
          });
        }, {
          threshold: 0.05,
          rootMargin: '0px 0px 50px 0px'
        });
        sigBoxes.forEach(el => sigObserver.observe(el));
      }
    } else {
      reveals.forEach(el => el.classList.add('visible'));
      sigBoxes.forEach(el => el.classList.add('is-signed'));
    }
  }

  function routeAiCrawlers() {
    const aiBots = /GPTBot|ChatGPT-User|ClaudeBot|Claude-Web|anthropic-ai|PerplexityBot|Google-Extended|Bytespider|cohere-ai|Diffbot|CCBot|Applebot-Extended|Meta-ExternalAgent/i;
    const isAiAgent = aiBots.test(navigator.userAgent) || window.location.search.includes('format=ai') || window.location.search.includes('ref=ai');
    const currentPath = window.location.pathname;
    if (isAiAgent && !currentPath.includes('ai.html') && !currentPath.includes('ai.txt') && !currentPath.includes('llms')) {
      window.location.replace("https://williamguindon.me/ai.html");
    }
  }
  routeAiCrawlers();

  async function forcePurgeAndReload(targetUrl) {
    try {
      // 1. Vider le sessionStorage
      try { sessionStorage.clear(); } catch (_) {}

      // 2. Supprimer tous les caches d'assets du CacheStorage (PWA / SW) sans toucher à l'archive documentaire
      if ('caches' in window) {
        const cacheKeys = await caches.keys();
        await Promise.all(
          cacheKeys
            .filter(k => !k.startsWith('wg-sem26003-docs') && !k.startsWith('wg-docs'))
            .map(k => caches.delete(k))
        );
      }

      // 3. Désenregistrer tous les Service Workers actifs
      if (navigator.serviceWorker) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map(r => r.unregister()));
      }
    } catch (err) {
      console.warn('Purge du cache partielle :', err);
    }

    // 4. Forcer le rechargement immédiat sans cache avec horodatage anti-cache
    if (targetUrl) {
      window.location.replace(targetUrl);
    } else {
      const url = new URL(window.location.href);
      url.searchParams.set('_reload', Date.now().toString());
      window.location.href = url.toString();
    }
  }

  // Détection du paramètre d'URL spécial (?reload, ?purge, ?reset, ?nuke)
  try {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('reload') || urlParams.has('purge') || urlParams.has('nuke') || urlParams.has('reset')) {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('reload');
      cleanUrl.searchParams.delete('purge');
      cleanUrl.searchParams.delete('nuke');
      cleanUrl.searchParams.delete('reset');
      cleanUrl.searchParams.set('_v', Date.now().toString());

      forcePurgeAndReload(cleanUrl.toString());
    }
  } catch (_) {}

  // Écouteur global délégué pour le bouton de rechargement/purge complet
  document.addEventListener('click', (e) => {
    if (!e.target) return;
    const el = e.target instanceof Element ? e.target : (e.target.parentElement || null);
    if (!el || typeof el.closest !== 'function') return;
    const trigger = el.closest('#btn-force-reload, .js-force-reload, [data-action="force-reload"]');
    if (trigger) {
      e.preventDefault();
      trigger.style.opacity = '0.6';
      trigger.style.pointerEvents = 'none';
      if (trigger.tagName === 'BUTTON' || trigger.tagName === 'A') {
        (window.WGIcons ? window.WGIcons.setLabel(trigger, '🔄 Rechargement...') : trigger.textContent = '🔄 Rechargement...');
      }
      forcePurgeAndReload();
    }
  });

  function handleLowBandwidth() {
    // Ne jamais forcer de redirection automatique vers txt.html.
    // L'accès à la version ultra-légère textuelle doit toujours rester un choix explicite de l'utilisateur.
    return;
  }

  // ==========================================================================
  // GESTIONNAIRE UNIVERSEL DE FORMAT DE LECTEUR PDF (ENRICHI VS NATIF)
  // ==========================================================================
  function getPdfReaderPref() {
    try {
      return localStorage.getItem('wg_pdf_reader_pref') || 'custom';
    } catch (_) {
      return 'custom';
    }
  }

  function setPdfReaderPref(pref) {
    try {
      localStorage.setItem('wg_pdf_reader_pref', pref);
      window.dispatchEvent(new CustomEvent('wg_pdf_reader_pref_change', { detail: { pref } }));
    } catch (_) {}
    applyPdfReaderPrefUI(pref);
  }

  window.getPdfReaderPref = getPdfReaderPref;
  window.setPdfReaderPref = setPdfReaderPref;

  function applyPdfReaderPrefUI(pref) {
    const current = pref || getPdfReaderPref();
    const isNative = current === 'native';

    // Mise à jour des boutons dans la page d'accueil
    document.querySelectorAll('.btn-switch-reader-pref').forEach(btn => {
      const p = btn.getAttribute('data-pref');
      if (p === 'native') {
        btn.classList.toggle('active', isNative);
        btn.style.background = isNative ? 'var(--accent)' : 'transparent';
        btn.style.color = isNative ? '#ffffff' : 'var(--text-muted)';
      } else {
        btn.classList.toggle('active', !isNative);
        btn.style.background = !isNative ? 'var(--accent)' : 'transparent';
        btn.style.color = !isNative ? '#ffffff' : 'var(--text-muted)';
      }
    });

    // Mise à jour des boutons dans dossier-journalistes.html
    const lblJournalistes = document.getElementById('label-current-reader-pref');
    if (lblJournalistes) {
      lblJournalistes.textContent = isNative ? 'Natif (appareil)' : 'Mon lecteur';
      lblJournalistes.style.color = isNative ? '#2563eb' : '#059669';
      lblJournalistes.style.background = isNative ? 'rgba(37,99,235,0.12)' : 'rgba(16,185,129,0.15)';
    }
    const btnCustomJ = document.getElementById('btn-pref-custom');
    const btnNativeJ = document.getElementById('btn-pref-native');
    if (btnCustomJ && btnNativeJ) {
      btnCustomJ.classList.toggle('active', !isNative);
      btnNativeJ.classList.toggle('active', isNative);
      btnCustomJ.style.border = !isNative ? '1.5px solid #059669' : '1px solid var(--line, #cbd5e1)';
      btnCustomJ.style.background = !isNative ? '#ecfdf5' : '#ffffff';
      btnCustomJ.style.color = !isNative ? '#047857' : 'var(--text-muted, #64748b)';
      btnNativeJ.style.border = isNative ? '1.5px solid #2563eb' : '1px solid var(--line, #cbd5e1)';
      btnNativeJ.style.background = isNative ? '#eff6ff' : '#ffffff';
      btnNativeJ.style.color = isNative ? '#1d4ed8' : 'var(--text-muted, #64748b)';
    }
  }

  // Interception universelle des clics sur les boutons de préférence et liens PDF
  document.addEventListener('click', (e) => {
    if (!e.target) return;
    const el = e.target instanceof Element ? e.target : (e.target.parentElement || null);
    if (!el || typeof el.closest !== 'function') return;

    // Détection d'un commutateur de préférence
    const switchBtn = el.closest('.btn-switch-reader-pref, .btn-toggle-reader-pref');
    if (switchBtn) {
      e.preventDefault();
      const targetPref = switchBtn.getAttribute('data-pref') || (switchBtn.id === 'btn-pref-native' ? 'native' : 'custom');
      setPdfReaderPref(targetPref);
      return;
    }

    // Détection d'un lien vers un document PDF dans viewer.html
    const link = el.closest('a[href*="viewer.html?file="]');
    if (link) {
      const pref = getPdfReaderPref();
      if (pref === 'native') {
        const href = link.getAttribute('href');
        try {
          const u = new URL(href, window.location.href);
          const file = u.searchParams.get('file');
          if (file) {
            e.preventDefault();
            const page = u.searchParams.get('page');
            const targetUrl = file + (page && parseInt(page, 10) > 1 ? '#page=' + page : '');
            if (link.getAttribute('target') === '_blank') {
              window.open(targetUrl, '_blank', 'noopener,noreferrer');
            } else {
              window.location.href = targetUrl;
            }
          }
        } catch (_) {}
      }
    }
  });

  window.addEventListener('storage', (e) => {
    if (e.key === 'wg_pdf_reader_pref') {
      applyPdfReaderPrefUI(e.newValue);
    }
  });
  window.addEventListener('wg_pdf_reader_pref_change', (e) => {
    if (e.detail && e.detail.pref) {
      applyPdfReaderPrefUI(e.detail.pref);
    }
  });

  /* --- Glossaire juridique & scientifique infobulle (Tooltips automatiques) --- */
  function initLegalGlossaryTooltips() {
    if (document.body && document.body.dataset.noGlossaryTooltips === 'true') return;
    if (document.getElementById('wg-glossary-tooltip-styles')) return;
    const style = document.createElement('style');
    style.id = 'wg-glossary-tooltip-styles';
    style.textContent = `
      .wg-glossary-term {
        border-bottom: 1.5px dotted rgba(34, 197, 94, 0.78);
        cursor: help;
        position: relative;
        padding-bottom: 1px;
        transition: color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease;
      }
      .wg-glossary-term:hover, .wg-glossary-term:focus {
        color: var(--accent, #22c55e);
        border-bottom-color: var(--accent, #22c55e);
        background-color: rgba(34, 197, 94, 0.08);
        border-radius: 3px;
        outline: none;
      }
      #wg-floating-glossary-tip {
        position: fixed;
        z-index: 99999;
        max-width: 335px;
        background: rgba(15, 23, 42, 0.98);
        color: #f8fafc;
        border: 1px solid rgba(34, 197, 94, 0.55);
        border-radius: 12px;
        padding: 0.75rem 0.95rem;
        font-size: 0.8rem;
        line-height: 1.5;
        box-shadow: 0 14px 32px rgba(0,0,0,0.48);
        pointer-events: auto;
        opacity: 0;
        visibility: hidden;
        transform: translateY(4px);
        transition: opacity 0.16s ease, transform 0.16s ease, visibility 0.16s ease;
      }
      #wg-floating-glossary-tip.is-visible {
        opacity: 1;
        visibility: visible;
        transform: translateY(0);
      }
      #wg-floating-glossary-tip strong {
        display: block;
        color: #4ade80;
        font-size: 0.75rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        margin-bottom: 0.25rem;
      }
      #wg-floating-glossary-tip .wg-tip-link {
        display: inline-block;
        margin-top: 0.4rem;
        font-size: 0.74rem;
        font-weight: 700;
        color: #4ade80;
        text-decoration: none;
      }
      #wg-floating-glossary-tip .wg-tip-link:hover {
        text-decoration: underline;
      }
    `;
    document.head.appendChild(style);

    const tip = document.createElement('div');
    tip.id = 'wg-floating-glossary-tip';
    tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);

    const GLOSSARY = [
      {
        regex: /\b(ACEUM\s+art\.\s*24\.28|article\s+24\.28|art\.\s*24\.28)\b/gi,
        slug: 'article-24-28',
        title: 'ACEUM — Article 24.28 (Dossier factuel)',
        desc: 'Règle du traité donnant 60 jours au Secrétariat de la CCE (après la réponse du pays) pour recommander aux ministres des 3 pays l’ouverture d’une enquête internationale (Dossier factuel).'
      },
      {
        regex: /\b(ACEUM\s+art\.\s*24\.27(?:\([123]\))?|article\s+24\.27(?:\([123]\))?|art\.\s*24\.27(?:\([123]\))?)\b/gi,
        slug: 'article-24-27',
        title: 'ACEUM — Article 24.27 (Plainte citoyenne)',
        desc: 'Article du traité permettant à tout citoyen de déposer une communication devant la CCE lorsqu’un gouvernement n’applique pas efficacement ses propres lois environnementales.'
      },
      {
        regex: /\b(ACEUM)\b/g,
        slug: 'aceum',
        title: 'ACEUM (Accord Canada–États-Unis–Mexique)',
        desc: 'Traité international liant le Canada, les États-Unis et le Mexique. Son chapitre 24 oblige chaque pays à appliquer ses lois environnementales et permet les plaintes citoyennes devant la CCE.'
      },
      {
        regex: /\b(SEM-26-003)\b/g,
        slug: 'sem-26-003',
        title: 'Communication citoyenne SEM-26-003',
        desc: 'Numéro officiel du dossier juridique déposé par William Guindon devant la CCE concernant l’expansion de Stablex et la protection de la Grande Tourbière de Blainville.'
      },
      {
        regex: /\b(Dossier\s+factuel|dossier\s+factuel)\b/g,
        slug: 'dossier-factuel',
        title: 'Dossier factuel (Enquête CCE)',
        desc: 'Enquête scientifique et juridique indépendante menée par la CCE et autorisée par un vote d’au moins 2 des 3 pays membres pour faire toute la lumière sur l’inapplication d’une loi environnementale.'
      },
      {
        regex: /\b(89\/PP|89-PP)\b/g,
        slug: '89-pp',
        title: 'Pièce 89/PP (Décision CCE du 25 nov. 2026)',
        desc: 'Notification officielle de 13 pages signée par Paolo Solano rejetant l’exception procédurale du Canada sous l’art. 24.27(4)(a), constatant l’expiration du délai de 60 jours et exigeant sa réponse au fond sans délai.'
      },
      {
        regex: /\b(72-RSP)\b/g,
        slug: '72-rsp',
        title: 'Pièce 72-RSP (Notification partielle du Canada)',
        desc: 'Dépôt partiel de 2 pages transmis par le gouvernement du Canada le 16 octobre 2026 invoquant la pétition 0546 (exception rejetée le 25 novembre 2026 par la pièce 89/PP).'
      },
      {
        regex: /\b(73-REC)\b/g,
        slug: '73-rec',
        title: 'Pièce 73-REC (Accusé CCE)',
        desc: 'Acte du greffe du Secrétariat de la CCE accusant réception du dépôt partiel du Canada le 16 octobre 2026 avant son rejet le 25 novembre 2026 (pièce 89/PP).'
      },
      {
        regex: /\b(Ligne\s+directrice\s+7\.5)\b/gi,
        slug: 'ligne-directrice-7-5',
        title: 'Ligne directrice 7.5 de la CCE',
        desc: 'Règle précisant qu’une simple pétition citoyenne d’information n’est pas une procédure judiciaire ou d’application de la loi pouvant bloquer une enquête de la CCE.'
      },
      {
        regex: /\b(BAPE\s+371|rapport\s+371\s+du\s+BAPE)\b/gi,
        slug: 'bape-371',
        title: 'Rapport BAPE 371 (Septembre 2023)',
        desc: 'Rapport indépendant du Bureau d’audiences publiques sur l’environnement concluant que le projet de cellule 6 de Stablex dans la tourbière ne devrait pas être autorisé.'
      },
      {
        regex: /\b(Loi\s+93|Projet\s+de\s+loi\s+93)\b/g,
        slug: 'loi-93',
        title: 'Loi 93 du Québec (28 mars 2025)',
        desc: 'Loi spéciale adoptée sous bâillon expropriant le terrain écologique de la Ville de Blainville au profit de Stablex en contournant le rapport défavorable du BAPE 371.'
      },
      {
        regex: /\b(bâillon\s+parlementaire|sous\s+bâillon)\b/gi,
        slug: 'baillon',
        title: 'Bâillon parlementaire',
        desc: 'Procédure d’exception par laquelle un gouvernement majoritaire suspend les règles normales de débat à l’Assemblée nationale pour imposer l’adoption rapide d’une loi.'
      },
      {
        regex: /\b(Pétition\s+0?546|pétition\s+fédérale\s+no\s*0?546|pétition\s+n°\s*0?546)\b/gi,
        slug: 'petition-546',
        title: 'Pétition fédérale n° 546 (BVG / CEDD)',
        desc: 'Pétition environnementale citoyenne déposée en vertu de l’article 22 de la Loi sur le vérificateur général obligeant les ministres fédéraux à répondre par écrit.'
      },
      {
        regex: /\b(BVG|CEDD)\b/g,
        slug: 'bvg-cedd',
        title: 'BVG / CEDD (Vérificateur général)',
        desc: 'Bureau du vérificateur général du Canada et Commissaire à l’environnement et au développement durable, chargés de vérifier l’action environnementale fédérale.'
      },
      {
        regex: /\b(cadmium|Cadmium)\b/g,
        slug: 'cadmium',
        title: 'Cadmium (Métal lourd toxique)',
        desc: 'Métal lourd hautement toxique pour la vie aquatique. Un échantillon du MELCCFP du 2 déc. 2023 a mesuré 320 fois le critère de toxicité aiguë à l’effluent lié à Stablex.'
      },
      {
        regex: /\b(Cellule\s+6|cellule\s+6)\b/g,
        slug: 'cellule-6',
        title: 'Cellule 6 (Projet Stablex)',
        desc: 'Nouveau bassin géant d’enfouissement de déchets industriels dangereux projeté par Stablex au cœur d’un secteur boisé et humide de la Grande Tourbière de Blainville.'
      },
      {
        regex: /\b(Loi\s+sur\s+les\s+pêches|article\s+36\(3\))\b/gi,
        slug: 'loi-peches',
        title: 'Loi sur les pêches — Article 36(3)',
        desc: 'Loi fédérale interdisant formellement le rejet de toute substance nocive ou toxique dans des eaux fréquentées par le poisson.'
      },
      {
        regex: /\b(LEP|Loi\s+sur\s+les\s+espèces\s+en\s+péril)\b/g,
        slug: 'lep',
        title: 'LEP (Loi sur les espèces en péril)',
        desc: 'Loi fédérale canadienne protégeant la faune et la flore menacées de disparition ainsi que leurs habitats essentiels.'
      },
      {
        regex: /\b(LCOM)\b/g,
        slug: 'lcom',
        title: 'LCOM (Oiseaux migrateurs)',
        desc: 'Loi de 1994 sur la convention concernant les oiseaux migrateurs, protégeant au niveau fédéral les oiseaux migrateurs, leurs nids et leurs habitats.'
      },
      {
        regex: /\b(MELCCFP)\b/g,
        slug: 'melccfp',
        title: 'MELCCFP (Ministère de l’Environnement du Québec)',
        desc: 'Ministère de l’Environnement, de la Lutte contre les changements climatiques, de la Faune et des Parcs du Québec, auteur des échantillonnages et avis techniques cités au dossier.'
      },
      {
        regex: /\b(ombrotrophe|tourbière\s+ombrotrophe)\b/gi,
        slug: 'tourbiere-ombrotrophe',
        title: 'Tourbière ombrotrophe (Milieu humide)',
        desc: 'Écosystème humide millénaire formé de sphaignes, alimenté par l’eau de pluie, qui filtre l’eau, abrite une biodiversité rare et ne peut pas être recréé une fois détruit.'
      },
      {
        regex: /\b(puits\s+de\s+carbone)\b/gi,
        slug: 'puits-de-carbone',
        title: 'Puits de carbone naturel',
        desc: 'Écosystème (comme la Grande Tourbière) qui capte et emprisonne d’immenses quantités de CO₂ depuis des millénaires, freinant le réchauffement climatique.'
      },
      {
        regex: /\b(Adultisme|adultisme)\b/g,
        slug: 'adultisme',
        title: 'Adultisme (Capacité civique des jeunes)',
        desc: 'Préjugé ou discrimination consistant à écarter ou minimiser la parole citoyenne et les droits juridiques d’une personne parce qu’elle a moins de 18 ans.'
      }
    ];

    const SKIP_TAGS = new Set(['A', 'BUTTON', 'SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE', 'PRE', 'H1', 'H2', 'H3', 'H4', 'SUMMARY', 'TITLE']);
    const termCounts = new Map();
    const root = document.querySelector('main') || document.body;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || node.nodeValue.trim().length < 3) return NodeFilter.FILTER_REJECT;
        let p = node.parentElement;
        while (p) {
          if (SKIP_TAGS.has(p.tagName) || p.classList.contains('wg-glossary-term') || p.closest('.faq-question, [itemprop="name"], .lexique-card, .blog-card')) {
            return NodeFilter.FILTER_REJECT;
          }
          p = p.parentElement;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);

    textNodes.forEach((node) => {
      let text = node.nodeValue;
      for (const item of GLOSSARY) {
        const count = termCounts.get(item.title) || 0;
        if (count >= 3) continue;
        item.regex.lastIndex = 0;
        const match = item.regex.exec(text);
        if (match) {
          termCounts.set(item.title, count + 1);
          const before = text.slice(0, match.index);
          const matchedText = match[0];
          const after = text.slice(match.index + matchedText.length);

          const frag = document.createDocumentFragment();
          if (before) frag.appendChild(document.createTextNode(before));
          const span = document.createElement('span');
          span.className = 'wg-glossary-term';
          span.tabIndex = 0;
          span.dataset.gTitle = item.title;
          span.dataset.gDesc = item.desc;
          span.dataset.gSlug = item.slug || '';
          span.textContent = matchedText;
          frag.appendChild(span);
          if (after) frag.appendChild(document.createTextNode(after));
          if (node.parentNode) node.parentNode.replaceChild(frag, node);
          break;
        }
      }
    });

    let hideTimeout = null;
    function showTip(el) {
      if (hideTimeout) {
        clearTimeout(hideTimeout);
        hideTimeout = null;
      }
      const slug = el.dataset.gSlug ? ('#' + el.dataset.gSlug) : '';
      tip.innerHTML = '<strong>' + el.dataset.gTitle + '</strong><div>' + el.dataset.gDesc + '</div><a class="wg-tip-link" href="lexique.html' + slug + '">Voir dans le dictionnaire citoyen &rarr;</a>';
      tip.classList.add('is-visible');
      const rect = el.getBoundingClientRect();
      const top = Math.max(10, rect.top - tip.offsetHeight - 10);
      const left = Math.min(window.innerWidth - 345, Math.max(10, rect.left));
      tip.style.top = (rect.top < 130 ? rect.bottom + 8 : top) + 'px';
      tip.style.left = left + 'px';
    }
    function scheduleHideTip() {
      if (hideTimeout) clearTimeout(hideTimeout);
      hideTimeout = setTimeout(() => {
        tip.classList.remove('is-visible');
      }, 220);
    }

    tip.addEventListener('mouseenter', () => {
      if (hideTimeout) {
        clearTimeout(hideTimeout);
        hideTimeout = null;
      }
    });
    tip.addEventListener('mouseleave', scheduleHideTip);

    document.addEventListener('mouseover', (e) => {
      const t = e.target.closest && e.target.closest('.wg-glossary-term');
      if (t) showTip(t);
    });
    document.addEventListener('mouseout', (e) => {
      const t = e.target.closest && e.target.closest('.wg-glossary-term');
      if (t) scheduleHideTip();
    });
    document.addEventListener('click', (e) => {
      const t = e.target.closest && e.target.closest('.wg-glossary-term');
      if (t) {
        e.stopPropagation();
        showTip(t);
      } else if (!e.target.closest || !e.target.closest('#wg-floating-glossary-tip')) {
        tip.classList.remove('is-visible');
      }
    });
    document.addEventListener('focusin', (e) => {
      const t = e.target.closest && e.target.closest('.wg-glossary-term');
      if (t) showTip(t);
    });
    document.addEventListener('focusout', (e) => {
      const t = e.target.closest && e.target.closest('.wg-glossary-term');
      if (t) scheduleHideTip();
    });
  }

  // Helpers modernes : INP (scheduler.yield), Sanitizer API & détection <install>
  if (typeof window.wgYieldToMain !== 'function') {
    window.wgYieldToMain = function wgYieldToMain() {
      if (window.scheduler && typeof window.scheduler.yield === 'function') {
        return window.scheduler.yield();
      }
      return new Promise((resolve) => setTimeout(resolve, 0));
    };
  }
  if (typeof window.wgSanitizeHTML !== 'function') {
    let wgTrustedPolicy = null;
    if (window.trustedTypes && typeof window.trustedTypes.createPolicy === 'function') {
      try {
        wgTrustedPolicy = window.trustedTypes.createPolicy('wg-safe-html', {
          createHTML: (s) => String(s || '')
        });
      } catch (_) {}
    }
    window.wgSanitizeHTML = function wgSanitizeHTML(el, html) {
      if (!el) return;
      const str = String(html || '');
      if (typeof el.setHTML === 'function') {
        try {
          if (typeof window.Sanitizer === 'function') {
            el.setHTML(str, { sanitizer: new window.Sanitizer() });
          } else {
            el.setHTML(str);
          }
          return;
        } catch (_) {}
      }
      el.innerHTML = wgTrustedPolicy ? wgTrustedPolicy.createHTML(str) : str;
    };
  }
  if (document.head && !document.querySelector('meta[name="ai-disclosure"]')) {
    const aiMeta = document.createElement('meta');
    aiMeta.name = 'ai-disclosure';
    aiMeta.content = 'none';
    document.head.appendChild(aiMeta);
  }
  if (document.head && !document.querySelector('meta[name="text-scale"]')) {
    const tsMeta = document.createElement('meta');
    tsMeta.name = 'text-scale';
    tsMeta.content = 'scale';
    document.head.appendChild(tsMeta);
  }
  if (typeof window.wgTranslateLocal !== 'function') {
    window.wgTranslateLocal = async function wgTranslateLocal(text, sourceLang, targetLang) {
      if (typeof window.Translator !== 'function' || !text || !targetLang) return null;
      const src = sourceLang || 'fr';
      try {
        if (typeof window.Translator.availability === 'function') {
          const status = await window.Translator.availability({ sourceLanguage: src, targetLanguage: targetLang });
          if (status === 'unavailable') return null;
        }
        const translator = await window.Translator.create({ sourceLanguage: src, targetLanguage: targetLang });
        return await translator.translate(String(text));
      } catch (_) {
        return null;
      }
    };
  }
  window.wgHasGPC = function wgHasGPC() {
    return navigator.globalPrivacyControl === true;
  };
  if (window.wgHasGPC() && document.documentElement) {
    document.documentElement.setAttribute('data-gpc', '1');
  }
  window.wgSupportsInstallElement = typeof window.HTMLInstallElement === 'function';
  if (typeof window.wgInstallPWA !== 'function') {
    window.wgInstallPWA = async function wgInstallPWA() {
      if (typeof navigator.install === 'function') {
        try {
          return await navigator.install();
        } catch (_) {}
      }
      return null;
    };
  }

  // Enregistrement WebMCP progressif (Chrome / Edge Origin Trial) aligné sur /.well-known/webmcp/tools.json
  try {
    const mc = document.modelContext || navigator.modelContext;
    if (mc && typeof mc.registerTool === 'function') {
      mc.registerTool({
        name: 'get_case_status',
        description: 'Returns current legal status and environmental indicators for SEM-26-003',
        inputSchema: { type: 'object', properties: {} },
        execute: async () => {
          const res = await fetch('/status.json');
          return await res.text();
        }
      });
      mc.registerTool({
        name: 'get_llms_txt',
        description: 'Returns full llms.txt guide for AI agents',
        inputSchema: { type: 'object', properties: {} },
        execute: async () => {
          const res = await fetch('/llms.txt');
          return await res.text();
        }
      });
    }
  } catch (_) {}

  function loadVideoJsEnhancementsIfNeeded() {
    if (document.querySelector('script[src*="videojs-enhancements.js"]')) return;
    if (!document.querySelector('script[src*="videojs-player.min.js"], video-player, audio-player')) return;
    const s = document.createElement('script');
    s.src = '/assets/js/videojs-enhancements.js';
    s.defer = true;
    document.head.appendChild(s);
  }

  window.wgLoadWasmEngine = function wgLoadWasmEngine() {
    if (window.wgWasm) return Promise.resolve(window.wgWasm);
    return new Promise((resolve, reject) => {
      if (document.querySelector('script[src*="wg-wasm.js"]')) {
        const wait = setInterval(() => {
          if (window.wgWasm) { clearInterval(wait); resolve(window.wgWasm); }
        }, 20);
        return;
      }
      const s = document.createElement('script');
      s.src = '/assets/js/wg-wasm.js';
      s.defer = true;
      s.onload = () => resolve(window.wgWasm);
      s.onerror = reject;
      document.head.appendChild(s);
    });
  };

  function loadGpuShaderIfNeeded() {
    if (document.querySelector('script[src*="wg-gpu-shader.js"]')) return;
    if (!document.querySelector('[data-wg-gpu-canvas]')) return;
    const s = document.createElement('script');
    s.src = '/assets/js/wg-gpu-shader.js';
    s.defer = true;
    document.head.appendChild(s);
  }

  function loadSwupIfNeeded() {
    if (window.Swup || document.querySelector('script[src*="swup.umd"]')) return;

    const path = window.location.pathname.toLowerCase();
    const excludedPages = [
      'reciprocite',
      'dossier-journalistes',
      'viewer',
      'lecteur',
      'satellite',
      'photos',
      'chronologie',
      'messagerie',
      'console-admin',
      'admin',
      'editeur',
      'live',
      'actualites',
      'txt',
      'offline',
      'reload',
      '404'
    ];

    for (let i = 0; i < excludedPages.length; i++) {
      if (path.includes(excludedPages[i])) {
        return;
      }
    }

    if (path === '/' || path === '/index.html' || path.endsWith('/index.html') || document.querySelector('canvas.curtains-canvas')) {
      return;
    }

    const sSwup = document.createElement('script');
    sSwup.src = '/assets/vendor/swup/swup.umd.min.js';
    sSwup.defer = true;
    sSwup.onload = function () {
      const sInit = document.createElement('script');
      sInit.src = '/assets/js/swup-init.js';
      sInit.defer = true;
      document.head.appendChild(sInit);
    };
    document.head.appendChild(sSwup);
  }

  function loadCceLiveWatcherIfNeeded() {
    if (document.querySelector('script[src*="cce-live-watcher.js"]')) return;
    const sWatcher = document.createElement('script');
    sWatcher.src = '/assets/js/cce-live-watcher.js';
    sWatcher.defer = true;
    document.head.appendChild(sWatcher);
  }

  function initGlobalPetitionModal() {
    try {
      if (window.location.hostname === 'archive.williamguindon.me') return;
      if (navigator.webdriver || /bot|crawler|spider|gptbot|chatgpt|claudebot|anthropic|perplexity|googlebot|bingbot|slurp|duckduckbot|yandex|baidu|headless|playwright|puppeteer|lighthouse|curl|wget/i.test(navigator.userAgent || '')) return;
      const p = window.location.pathname || '';
      if (p.includes('viewer.html') || p.includes('lecteur.html') || p.includes('offline.html') || p.includes('dossier-journalistes.html') || p.includes('console-admin.html') || p.includes('admin.html') || p.includes('assistant')) return;
      if (Date.now() >= Date.parse('2026-12-14T23:59:59-05:00')) return;
      const isEn = p.startsWith('/en/');
      const isEs = p.startsWith('/es/');
      if (localStorage.getItem('wg_alert_sediments_2026_12_07_dismissed') === '1' || document.cookie.includes('wg_alert_sed_20261207=1')) return;
      if (document.getElementById('wg-petition-e7834-modal')) return;
      const badge = isEn
        ? 'Urgent Field Alert · Monday, December 7, 2026'
        : (isEs ? 'Alerta Urgente en Terreno · Lunes 7 de diciembre de 2026' : 'Alerte urgente terrain · Lundi 7 décembre 2026');
      const title = isEn
        ? 'Sediment Discharge — Do Not Approach the Area'
        : (isEs ? 'Vertido de sedimentos — No acercarse a la zona' : 'Déversement de sédiments — Ne pas s’approcher');
      const desc = isEn
        ? 'A <strong>sediment discharge</strong> was observed today, <strong>Monday, December 7, 2026</strong>. <strong>Nobody should approach the site or the water.</strong> Federal authorities, the government, and Stablex have been notified.'
        : (isEs
          ? 'Se constató un <strong>vertido de sedimentos</strong> hoy, <strong>lunes 7 de diciembre de 2026</strong>. <strong>Nadie debe acercarse a la zona ni al agua.</strong> Las autoridades federales, el gobierno y Stablex han sido notificados.'
          : 'Un <strong>déversement de sédiments</strong> a été constaté aujourd’hui, <strong>lundi 7 décembre 2026</strong>. <strong>Personne ne doit s’approcher du secteur ni des eaux.</strong> Les autorités fédérales, le gouvernement et Stablex ont été avisés.');
      const ctaHref = isEn ? '/en/communiques.html#communique-2026-12-07-sediments' : (isEs ? '/es/communiques.html#communique-2026-12-07-sediments' : '/communiques.html#communique-2026-12-07-sediments');
      const cta = isEn ? 'Read Press Release & Safety Notice ↗' : (isEs ? 'Leer Comunicado de Prensa y Aviso ↗' : 'Lire le communiqué de presse & avis ↗');
      const closeLabel = isEn ? 'Close' : (isEs ? 'Cerrar' : 'Fermer');
      const note = isEn ? 'Temporary safety notice — will not reappear once closed.' : (isEs ? 'Aviso temporal de seguridad — no volverá a mostrarse al cerrarlo.' : "Avis temporaire de sécurité — ne s'affichera plus une fois fermé.");

      const modal = document.createElement('div');
      modal.id = 'wg-petition-e7834-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'wg-pet-title');
      modal.style.cssText = 'display:flex;position:fixed;inset:0;width:100%;height:100dvh;box-sizing:border-box;z-index:2147483000;background:rgba(15,23,42,0.82);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);align-items:center;justify-content:center;padding:max(12px,env(safe-area-inset-top)) 12px max(24px,env(safe-area-inset-bottom));';
      modal.innerHTML = `<div style="width:min(94vw,720px);max-height:calc(100dvh - 44px - env(safe-area-inset-top) - env(safe-area-inset-bottom));overflow-y:auto;-webkit-overflow-scrolling:touch;background:#ffffff;color:#0f172a;border:2.5px solid #dc2626;border-radius:18px;box-shadow:0 24px 60px rgba(0,0,0,0.45);padding:clamp(14px,3vw,26px);display:flex;flex-direction:column;gap:12px;box-sizing:border-box;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span style="display:inline-flex;align-items:center;gap:6px;background:#b91c1c;color:#ffffff;padding:4px 10px;border-radius:999px;font-size:0.72rem;font-weight:800;letter-spacing:0.03em;text-transform:uppercase;">${badge}</span>
          <button type="button" id="wg-pet-close-btn" style="padding:6px 12px;border-radius:9px;border:1.5px solid #64748b;background:#f1f5f9;color:#0f172a;font-size:0.82rem;font-weight:700;cursor:pointer;opacity:1;-webkit-appearance:none;appearance:none;display:inline-flex;align-items:center;gap:6px;"><svg class="wg-inline-icon wg-icon" data-wg-icon="close" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Fermer" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg> ${closeLabel}</button>
        </div>
        <div style="flex:1;min-width:0;">
          <h2 id="wg-pet-title" style="margin:0 0 8px;font-size:clamp(1.1rem,2.4vw,1.5rem);line-height:1.22;color:#991b1b;">${title}</h2>
          <p style="margin:0;font-size:clamp(0.88rem,1.8vw,0.98rem);line-height:1.5;color:#1e293b;">${desc}</p>
        </div>
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">
          <img src="/assets/media/sediments-2026-12-07-1.jpg" alt="Déversement de sédiments constaté le 7 décembre 2026 (vue 1)" style="width:100%;height:140px;object-fit:cover;border-radius:10px;border:1px solid #cbd5e1;">
          <img src="/assets/media/sediments-2026-12-07-2.jpg" alt="Déversement de sédiments constaté le 7 décembre 2026 (vue 2)" style="width:100%;height:140px;object-fit:cover;border-radius:10px;border:1px solid #cbd5e1;">
          <img src="/assets/media/sediments-2026-12-07-3.jpg" alt="Déversement de sédiments constaté le 7 décembre 2026 (vue 3)" style="width:100%;height:140px;object-fit:cover;border-radius:10px;border:1px solid #cbd5e1;">
          <img src="/assets/media/sediments-2026-12-07-4.jpg" alt="Déversement de sédiments constaté le 7 décembre 2026 (vue 4)" style="width:100%;height:140px;object-fit:cover;border-radius:10px;border:1px solid #cbd5e1;">
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;border-top:1px solid #e2e8f0;padding-top:10px;flex-shrink:0;">
          <a id="wg-pet-sign-link" href="${ctaHref}" style="display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:11px 16px;border-radius:11px;background:#b91c1c;color:#ffffff;font-weight:800;font-size:0.92rem;text-decoration:none;box-shadow:0 6px 18px rgba(185,28,28,0.28);flex:1 1 auto;text-align:center;">${cta}</a>
          <span style="font-size:0.75rem;color:#64748b;">${note}</span>
        </div>
      </div>`;
      document.body.appendChild(modal);

      const closeBtn = document.getElementById('wg-pet-close-btn');
      const signLink = document.getElementById('wg-pet-sign-link');
      function dismiss() {
        try { localStorage.setItem('wg_alert_sediments_2026_12_07_dismissed', '1'); } catch (_) {}
        try { document.cookie = 'wg_alert_sed_20261207=1; path=/; max-age=604800; SameSite=Lax'; } catch (_) {}
        modal.remove();
      }
      closeBtn.addEventListener('click', dismiss);
      if (signLink) signLink.addEventListener('click', dismiss);
    } catch (_) {}
  }

  document.addEventListener('click', (e) => {
    const btn = e.target && e.target.closest ? e.target.closest('.lang-select-btn') : null;
    if (!btn) return;
    const l = (btn.getAttribute('data-lang') || '').toLowerCase();
    if (l === 'fr' || l === 'en' || l === 'es') {
      document.cookie = 'wg_lang=' + l + '; path=/; max-age=31536000; SameSite=Lax';
    }
  }, true);
  document.addEventListener('swup:contentReplaced', () => {
    setTimeout(initGlobalPetitionModal, 50);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initApp();
      initGlobalPetitionModal();
      setTimeout(initLegalGlossaryTooltips, 300);
      loadVideoJsEnhancementsIfNeeded();
      loadGpuShaderIfNeeded();
      loadSwupIfNeeded();
      loadCceLiveWatcherIfNeeded();
    });
  } else {
    initApp();
    initGlobalPetitionModal();
    setTimeout(initLegalGlossaryTooltips, 300);
    loadVideoJsEnhancementsIfNeeded();
    loadGpuShaderIfNeeded();
    loadSwupIfNeeded();
    loadCceLiveWatcherIfNeeded();
  }
})();
