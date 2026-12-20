const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const port=Number(process.env.PORT||4511);
const base=new URL(process.env.SITE_URL||'http://127.0.0.1:'+port+'/').origin+'/';
const types={html:'text/html; charset=utf-8',jpg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml',js:'text/javascript',css:'text/css',woff2:'font/woff2',txt:'text/plain'};
http.createServer((req,res)=>{
  const file=req.url.split('?')[0].slice(1)||'index.html';
  if(file==='robots.txt'){res.setHeader('Content-Type','text/plain');return res.end('User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml')}
  if(file==='sitemap.xml'){res.setHeader('Content-Type','application/xml');return res.end('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+base+'</loc></url></urlset>')}
  const valid=/^(index\.html|style\.css|story\.js|assets\/[\w-]+\.(css|js|jpg|webp|woff2|svg|txt))$/.test(file);
  const target=valid&&fs.existsSync(path.join(__dirname,file))?file:'404.html';
  res.writeHead(target==='404.html'?404:200,{'Content-Type':types[target.split('.').pop()]});
  if(target==='index.html')return res.end(fs.readFileSync(path.join(__dirname,target),'utf8').replace('href="./"','href="'+base+'"').replace('content="assets/0.webp"','content="'+base+'assets/0.webp"'));
  fs.createReadStream(path.join(__dirname,target)).pipe(res);
}).listen(port,'127.0.0.1');
