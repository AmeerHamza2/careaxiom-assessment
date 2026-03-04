var http = require('http');
var https = require('https');
var url = require('url');

var PORT = 3000;

function normalizeUrl(addr) {
  addr = addr.trim();
  if (addr.indexOf('http://') !== 0 && addr.indexOf('https://') !== 0) {
    addr = 'http://' + addr;
  }
  return addr;
}

function extractTitle(html) {
  var match = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  if (match && match[1]) {
    return match[1].trim();
  }
  return null;
}

function fetchTitle(address, callback) {
  var fullUrl = normalizeUrl(address);
  var parsed = url.parse(fullUrl);
  var client = parsed.protocol === 'https:' ? https : http;

  var req = client.get(fullUrl, function(res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      fetchTitle(res.headers.location, callback);
      return;
    }

    var body = '';
    res.on('data', function(chunk) {
      body += chunk;
    });
    res.on('end', function() {
      var title = extractTitle(body);
      if (title) {
        callback(null, title);
      } else {
        callback(null, 'NO RESPONSE');
      }
    });
  });

  req.on('error', function() {
    callback(null, 'NO RESPONSE');
  });

  req.setTimeout(5000, function() {
    req.destroy();
    callback(null, 'NO RESPONSE');
  });
}

function buildResponse(addresses, titles) {
  var html = '<html>\n<head></head>\n<body>\n';
  html += '  <h1> Following are the titles of given websites: </h1>\n';
  html += '  <ul>\n';

  for (var i = 0; i < addresses.length; i++) {
    html += '    <li> ' + addresses[i] + ' - "' + titles[i] + '" </li>\n';
  }

  html += '  </ul>\n</body>\n</html>';
  return html;
}

var server = http.createServer(function(req, res) {
  var parsed = url.parse(req.url, true);
  var pathname = parsed.pathname;


  var route = pathname.replace(/\/+$/, '');

  if (req.method !== 'GET' || route !== '/I/want/title') {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('404 Not Found');
    return;
  }

  var addresses = parsed.query.address;


  if (!addresses) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(buildResponse([], []));
    return;
  }


  if (!Array.isArray(addresses)) {
    addresses = [addresses];
  }

  var titles = new Array(addresses.length);
  var completed = 0;

  addresses.forEach(function(addr, idx) {
    fetchTitle(addr, function(err, title) {
      titles[idx] = title;
      completed++;

      if (completed === addresses.length) {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(buildResponse(addresses, titles));
      }
    });
  });
});

server.listen(PORT, function() {
  console.log('Task 1 (Callbacks) running on http://localhost:' + PORT);
});
