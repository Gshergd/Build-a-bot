const http=require('http'),fs=require('fs'),path=require('path')
http.createServer((req,res)=>{
 req.url=req.url.split('?')[0]
 const file=path.resolve('dist','.'+(req.url==='/'?'/index.html':req.url))
 if(!file.startsWith(path.resolve('dist')+path.sep))return res.writeHead(403).end()
 fs.readFile(file,(err,data)=>err?res.writeHead(404).end():res.writeHead(200,{'Content-Type':({'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.woff2':'font/woff2'})[path.extname(file)]||'text/plain'}).end(data))
}).listen(5178,'127.0.0.1',()=>console.log('http://127.0.0.1:5178'))

