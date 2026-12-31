// Browser-only runtime embedded in V5 exports. No network or new dependencies.
export const WECHAT_SVG_RUNTIME = String.raw`
var svgNS='http://www.w3.org/2000/svg';
var svgItems=[],svgFallbackButton=null;
function findSvgItems(scope){
  return Array.from(scope.querySelectorAll('img,svg')).filter(function(node){
    if(node.closest('.katex,button,.copy-code-button'))return false;
    if(node.localName==='svg')return !node.parentElement.closest('svg');
    return !node.closest('svg')&&(/^data:image\/svg\+xml[;,]/i.test(node.getAttribute('src')||'')||/\.svg(?:[?#]|$)/i.test(node.getAttribute('src')||''));
  });
}
function svgSource(node){
  if(node.localName==='svg')return new XMLSerializer().serializeToString(node);
  var src=node.getAttribute('src')||'', comma=src.indexOf(',');
  if(!/^data:image\/svg\+xml[;,]/i.test(src)||comma<0)throw Error('SVG must be embedded locally');
  var payload=src.slice(comma+1);
  if(/;base64/i.test(src.slice(0,comma))){
    var bytes=Uint8Array.from(atob(payload),function(c){return c.charCodeAt(0);});
    return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  }
  return decodeURIComponent(payload);
}
function parseSvg(source){
  if(/<!DOCTYPE|<!ENTITY/i.test(source))throw Error('SVG document type not supported');
  var doc=new DOMParser().parseFromString(source,'image/svg+xml'),svg=doc.documentElement;
  if(svg.localName!=='svg'||svg.namespaceURI!==svgNS||doc.querySelector('parsererror'))throw Error('Invalid SVG');
  return svg;
}
function makeInlineSvg(source,index){
  var svg=parseSvg(source),nodes=[svg].concat(Array.from(svg.querySelectorAll('*')));
  var tags=new Set('svg g defs path rect circle ellipse line polyline polygon text tspan textPath title desc linearGradient radialGradient stop clipPath mask pattern marker use symbol animate animateTransform animateMotion mpath set'.split(' '));
  var properties=new Set('fill fill-opacity fill-rule stroke stroke-width stroke-opacity stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit opacity color font-family font-size font-weight font-style letter-spacing text-anchor dominant-baseline alignment-baseline visibility display stop-color stop-opacity clip-path mask marker-start marker-mid marker-end vector-effect paint-order transform transform-origin'.split(' '));
  var geometry=new Set('x y x1 y1 x2 y2 cx cy r rx ry width height d points dx dy rotate textLength lengthAdjust viewBox preserveAspectRatio pathLength gradientUnits gradientTransform spreadMethod fx fy fr offset clipPathUnits maskUnits maskContentUnits patternUnits patternContentUnits patternTransform markerUnits markerWidth markerHeight refX refY orient'.split(' '));
  var animation=new Set('attributeName attributeType begin end dur repeatCount repeatDur restart calcMode keyTimes keySplines keyPoints from to by values additive accumulate type path rotate origin'.split(' '));
  var ids=new Map();
  nodes.forEach(function(node){
    if(node.namespaceURI!==svgNS||!tags.has(node.localName))throw Error('Unsupported SVG element');
    var id=node.getAttribute('id');
    if(id){if(ids.has(id))throw Error('Duplicate SVG ID');ids.set(id,'wxsvg'+index+'_'+ids.size);}
  });
  function reference(value){
    if(value.includes(String.fromCharCode(92))||/javascript\s*:|data\s*:|https?\s*:|@import|expression\s*\(|[<>]/i.test(value))throw Error('External or unsafe SVG value');
    var clean=value.replace(/url\(\s*(['"]?)#([^\s)'"]+)\1\s*\)/gi,function(_,q,id){
      if(!ids.has(id))throw Error('Unknown SVG reference');
      return 'url(#'+ids.get(id)+')';
    });
    if(/url\s*\(/i.test(clean.replace(/url\(#wxsvg\d+_\d+\)/g,'')))throw Error('External SVG reference');
    return clean;
  }
  nodes.forEach(function(node){
    var isAnimation=/^(animate|animateTransform|animateMotion|set)$/.test(node.localName);
    Array.from(node.attributes).forEach(function(attr){
      var name=attr.name,value=attr.value;
      if(name==='xmlns'||name==='xmlns:xlink')return;
      if(name==='id'){node.setAttribute('id',ids.get(value));return;}
      if(name==='class'||name==='version'||name==='role'||name.indexOf('aria-')===0){node.removeAttribute(name);return;}
      if(name==='href'||name==='xlink:href'){
        if(value.charAt(0)!=='#'||!ids.has(value.slice(1)))throw Error('External SVG href');
        node.setAttributeNS(attr.namespaceURI,name,'#'+ids.get(value.slice(1)));return;
      }
      if(name==='style'){
        var stylePieces=value.split(';').filter(function(v){return v.trim();});
        stylePieces.forEach(function(piece){
          var colon=piece.indexOf(':'),key=piece.slice(0,colon).trim();
          if(colon<0||!properties.has(key))throw Error('Unsupported SVG CSS');
          node.setAttribute(key,reference(piece.slice(colon+1).trim()));
        });
        node.removeAttribute('style');return;
      }
      if(name==='attributeName'){
        if(!isAnimation||(!properties.has(value)&&!geometry.has(value)))throw Error('Unsupported SVG animation target');
        return;
      }
      if(name==='begin'||name==='end'){
        if(!isAnimation)throw Error('Unsupported SVG timing');
        node.setAttribute(name,value.split(';').map(function(part){
          part=part.trim();
          var match=part.match(/^([^\s.]+)\.(click|begin|end|repeat\(\d+\))(.*)$/);
          if(match){if(!ids.has(match[1]))throw Error('Unknown animation target');return ids.get(match[1])+'.'+match[2]+match[3];}
          if(!/^(?:indefinite|click|[+-]?(?:\d+:)*\d*\.?\d+(?:ms|s|min|h)?)$/.test(part))throw Error('Unsupported SVG timing');
          return part;
        }).join(';'));return;
      }
      if(!(properties.has(name)||geometry.has(name)||(isAnimation&&animation.has(name))))throw Error('Unsupported SVG attribute');
      node.setAttribute(name,reference(value));
    });
  });
  // SVG width is responsive in WeChat; keep original viewport and proportional height.
  var vb=(svg.getAttribute('viewBox')||'').trim().split(/[ ,]+/).map(Number);
  if(vb.length!==4||!vb.every(Number.isFinite)||vb[2]<=0||vb[3]<=0){
    var w=Number((svg.getAttribute('width')||'').replace(/px$/,'')),h=Number((svg.getAttribute('height')||'').replace(/px$/,''));
    if(!(w>0&&h>0))throw Error('Missing SVG dimensions');
    svg.setAttribute('viewBox','0 0 '+w+' '+h);
  }
  svg.setAttribute('xmlns',svgNS);
  svg.setAttribute('width','100%');
  svg.removeAttribute('height');
  svg.setAttribute('style','display:block;width:100%;height:auto;max-width:100%;margin:14px auto 20px;');
  return svg;
}
function rasterSvg(source,node){
  return new Promise(function(resolve,reject){
    var image=new Image(),finished=false,timer;
    function finish(error,result){if(finished)return;finished=true;clearTimeout(timer);if(error)reject(error);else resolve(result);}
    image.onload=function(){try{
      var w=image.naturalWidth,h=image.naturalHeight;
      if(!(w>0&&h>0))throw Error('Invalid SVG dimensions');
      var view=node.getBoundingClientRect(),scale=Math.min(2,2400/Math.max(w,h),Math.sqrt(4000000/(w*h)));
      if(view.width>0)scale=Math.min(2400/Math.max(w,h),Math.sqrt(4000000/(w*h)),Math.max(scale,view.width*2/w));
      var canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
      var ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
      finish(null,canvas.toDataURL('image/png'));
    }catch(e){finish(e);}};
    image.onerror=function(){finish(Error('SVG rasterization failed'));};
    timer=setTimeout(function(){finish(Error('SVG rasterization timed out'));},10000);
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(source);
  });
}
function prepareSvg(){
  svgItems=findSvgItems(root).map(function(node,index){
    var item={inline:null,png:null,alt:node.getAttribute('alt')||'SVG illustration',ready:false};
    try{
      var source=svgSource(node);parseSvg(source);
      try{item.inline=makeInlineSvg(source,index);}catch(e){}
      item.promise=rasterSvg(source,node).then(function(png){item.png=png;},function(){}).then(function(){item.ready=true;});
    }catch(e){item.ready=true;item.promise=Promise.resolve();}
    return item;
  });
  if(!svgItems.length)return;
  svgFallbackButton=document.createElement('button');svgFallbackButton.type='button';svgFallbackButton.textContent='PNG兼容';
  svgFallbackButton.className='theme-toggle';
  svgFallbackButton.style.cssText='top:calc(max(1rem, env(safe-area-inset-top)) + 3rem);right:max(1rem, env(safe-area-inset-right));width:auto;padding:0 12px;border-radius:12px;font-size:12px;';
  svgFallbackButton.title='复制公众号图文（SVG 转为静态 PNG，动画不保留）';
  svgFallbackButton.setAttribute('aria-label',svgFallbackButton.title);
  document.body.appendChild(svgFallbackButton);
  svgFallbackButton.disabled=true; b.disabled=true;
  b.title='正在准备 SVG 图片…';
  Promise.all(svgItems.map(function(item){return item.promise;})).then(function(){b.disabled=false;b.title='复制公众号图文（SVG 矢量）';svgFallbackButton.disabled=false;});
  svgFallbackButton.addEventListener('click',function(){runCopy(true,svgFallbackButton);});
}
function replaceSvgCopies(targets,forcePng){
  var degraded=0;
  if(targets.length!==svgItems.length)throw Error('SVG content changed');
  targets.forEach(function(target,index){
    var item=svgItems[index];
    if(!forcePng&&item.inline){target.replaceWith(document.importNode(item.inline,true));return;}
    if(!item.png)throw Error('第 '+(index+1)+' 张 SVG 无法转换，请先转为 PNG/GIF 或使用本地 SVG 附件');
    var image=document.createElement('img');image.src=item.png;image.alt=item.alt;image.style.cssText='display:block;max-width:100%;height:auto;margin:14px auto 20px;';
    target.replaceWith(image);degraded++;
  });
  return degraded;
}
`;
