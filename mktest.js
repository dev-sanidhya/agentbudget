// shared test helpers: node mktest.js <name>
const fs=require('fs'),vm=require('vm');
module.exports=function load(dir){
  const core=fs.readFileSync(dir+'/core.js','utf8');
  const html=fs.readFileSync(dir+'/index.html','utf8');
  const ctx={Math,JSON,Date,Object,Array,String,Number,RegExp,parseInt,parseFloat,isNaN,Set,Map};
  vm.createContext(ctx); vm.runInContext(core,ctx);
  let pass=0,fail=0;
  const T={
    ctx, html, core,
    eq(n,g,w){const ok=JSON.stringify(g)===JSON.stringify(w);if(ok)pass++;else{fail++;console.log('FAIL',n,'\n  got ',JSON.stringify(g),'\n  want',JSON.stringify(w));}},
    truthy(n,v){T.eq(n,!!v,true)},
    near(n,g,w,t){T.truthy(n+' (got '+g+', want ~'+w+')',Math.abs(g-w)<=(t||1e-9))},
    done(){ T.truthy('core has no raw script end tag (it would break the page)', core.indexOf('</script')<0); T.truthy('page embeds the tested core', html.indexOf(core.trim())>-1); T.truthy('page has core markers', html.indexOf('CORE START')>-1&&html.indexOf('CORE END')>-1); console.log(`${pass} passed, ${fail} failed`); process.exit(fail?1:0);}
  };
  return T;
};
