/* 아주 작은 ZIP 만들기(압축 없이 담기만, 한글 이름 지원)
   크롬·엣지가 아닌 브라우저에서 걷은 과제를 "한 번에 내려받기" 할 때 써요. */
window.CR = window.CR || {};
(function () {
  var TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(u8) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < u8.length; i++) c = TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function dosTime(d) {
    return {
      time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
      date: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
    };
  }
  // files: [{ path, blob }]
  function make(files) {
    var enc = new TextEncoder(), now = dosTime(new Date());
    return Promise.all(files.map(function (f) { return f.blob.arrayBuffer(); })).then(function (bufs) {
      var parts = [], central = [], offset = 0;
      files.forEach(function (f, i) {
        var name = enc.encode(f.path), data = new Uint8Array(bufs[i]), crc = crc32(data);
        var h = new DataView(new ArrayBuffer(30));
        h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true);
        h.setUint16(8, 0, true); h.setUint16(10, now.time, true); h.setUint16(12, now.date, true);
        h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
        h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
        parts.push(h.buffer, name, data);
        var c = new DataView(new ArrayBuffer(46));
        c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
        c.setUint16(10, 0, true); c.setUint16(12, now.time, true); c.setUint16(14, now.date, true);
        c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
        c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
        central.push(c.buffer, name);
        offset += 30 + name.length + data.length;
      });
      var csize = central.reduce(function (a, b) { return a + (b.byteLength || b.length); }, 0);
      var e = new DataView(new ArrayBuffer(22));
      e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
      e.setUint32(12, csize, true); e.setUint32(16, offset, true);
      return new Blob(parts.concat(central, [e.buffer]), { type: 'application/zip' });
    });
  }
  CR.zip = { make: make, crc32: crc32 };
})();
