var http = require('http');
var https = require('https');
var url = require('url');
var rxjs = require('rxjs');

var PORT = 3003;

function normalizeUrl(addr) {
  addr = addr.trim();
  if (!/^https?:\/\//.test(addr)) {
    addr = 'http://' + addr;
  }
  return addr;
}

function extractTitle(html) {
  var match = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  return match ? match[1].trim() : null;
}

function fetchTitle$(address) {
  return new rxjs.Observable(function(subscriber) {
    var fullUrl = normalizeUrl(address);
    var parsed;

    try {
      parsed = url.parse(fullUrl);
    } catch (e) {
      subscriber.next('NO RESPONSE');
      subscriber.complete();
      return;
    }

    var client = parsed.protocol === 'https:' ? https : http;

    var req = client.get(fullUrl, function(res) {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        fetchTitle$(res.headers.location).subscribe({
          next: function(val) { subscriber.next(val); },
          complete: function() { subscriber.complete(); }
        });
        return;
      }

      var body = '';
      res.on('data', function(chunk) { body += chunk; });
      res.on('end', function() {
        var title = extractTitle(body);
        subscriber.next(title || 'NO RESPONSE');
        subscriber.complete();
      });
    });

    req.on('error', function() {
      subscriber.next('NO RESPONSE');
      subscriber.complete();
    });

    req.setTimeout(5000, function() {
      req.destroy();
      subscriber.next('NO RESPONSE');
      subscriber.complete();
    });
  });
}

function buildHtml(addresses, titles) {
  var items = addresses.map(function(addr, i) {
    return '    <li> ' + addr + ' - "' + titles[i] + '" </li>';
  }).join('\n');

  return [
    '<html>',
    '<head></head>',
    '<body>',
    '  <h1> Following are the titles of given websites: </h1>',
    '  <ul>',
    items,
    '  </ul>',
    '</body>',
    '</html>'
  ].join('\n');
}

var server = http.createServer(function(req, res) {
  var parsed = url.parse(req.url, true);

  var route = parsed.pathname.replace(/\/+$/, '');

  if (req.method !== 'GET' || route !== '/I/want/title') {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('404 Not Found');
    return;
  }

  var addresses = parsed.query.address;
  if (!addresses) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(buildHtml([], []));
    return;
  }

  if (!Array.isArray(addresses)) {
    addresses = [addresses];
  }

  var streams = addresses.map(function(addr) {
    return fetchTitle$(addr);
  });

  rxjs.forkJoin(streams).subscribe(function(titles) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(buildHtml(addresses, titles));
  });
});

server.listen(PORT, function() {
  console.log('Bonus (RxJS) running on http://localhost:' + PORT);
});
