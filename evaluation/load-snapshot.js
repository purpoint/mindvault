const fs=require('fs'),path=require('path'),Module=require('module')
// Give unchanged archived CommonJS code access to the project's pinned backend dependencies.
function loadSnapshot(file){const filename=path.resolve(file),m=new Module(filename,module);m.filename=filename;m.paths=[path.join(__dirname,'../server/node_modules'),...Module._nodeModulePaths(path.dirname(filename))];m._compile(fs.readFileSync(filename,'utf8'),filename);return m.exports}
module.exports={loadSnapshot}
