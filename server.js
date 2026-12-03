const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const port = Number(process.env.PORT || 4173);
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8'};

function respond(res, status, body) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'same-origin'});
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/api/analyze') {
    if (!process.env.OPENAI_API_KEY) return respond(res, 503, {error:'Vision analysis is not configured'});
    let raw='';
    req.on('data', chunk => { raw += chunk; if (raw.length > 12_000_000) req.destroy(); });
    req.on('end', async () => {
      try {
        const {image} = JSON.parse(raw);
        if (typeof image !== 'string' || !image.startsWith('data:image/')) return respond(res,400,{error:'Expected a base64 image data URL'});
        const schema = {type:'object',additionalProperties:false,properties:{ingredient_name:{type:'string'},variant:{type:'string'},detected_measure:{type:'string'},estimated_grams:{type:'number'},min_grams:{type:'number'},max_grams:{type:'number'},confidence:{type:'string',enum:['High','Medium','Low']},assumptions:{type:'array',items:{type:'string'}},conversion_notes:{type:'string'},tips_for_accuracy:{type:'array',items:{type:'string'}}},required:['ingredient_name','variant','detected_measure','estimated_grams','min_grams','max_grams','confidence','assumptions','conversion_notes','tips_for_accuracy']};
        const response = await fetch('https://api.openai.com/v1/chat/completions', {method:'POST',headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.VISION_MODEL||'gpt-4o-mini',temperature:0,response_format:{type:'json_schema',json_schema:{name:'mith_app_measurement',strict:true,schema}},messages:[{role:'system',content:'Estimate ingredient mass from the image. Return an honest visual estimate and realistic range in grams. Use visible reference objects only; state uncertainty. If the image is unclear, use low confidence and explain the limitation. This is an estimate, not a precision scale. Never claim a standard vessel size unless supported by visual evidence; make assumptions explicit.'},{role:'user',content:[{type:'text',text:'Identify the ingredient, visible variant, measure or vessel, and estimate total ingredient weight in grams. Mention assumptions and accuracy tips.'},{type:'image_url',image_url:{url:image,detail:'high'}}]}]})});
        const data = await response.json();
        if (!response.ok) return respond(res,response.status,{error:data.error?.message||'Vision provider request failed'});
        return respond(res,200,{analysis:JSON.parse(data.choices[0].message.content)});
      } catch (error) { return respond(res,500,{error:'Could not analyze image'}); }
    });
    return;
  }
  const pathname = new URL(req.url,'http://localhost').pathname;
  const filename = pathname === '/' ? 'index.html' : path.basename(pathname);
  const file = path.join(root, filename);
  if (!['index.html','styles.css','app.js'].includes(filename)) {res.writeHead(404);return res.end('Not found');}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end('Not found');}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(data)});
});
server.listen(port,()=>console.log(`Mith App running at http://localhost:${port}`));
