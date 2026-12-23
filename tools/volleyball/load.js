/* 시험용: 앱의 js 파일을 화면 없이 불러와요. */
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = function (files, extra) {
  const ctx = Object.assign({ console, Math, Date, JSON }, extra || {}); ctx.window = ctx; vm.createContext(ctx);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(__dirname, '../../volleyball/js', f + '.js'), 'utf8'), ctx, { filename: f + '.js' });
  return ctx.VB;
};
