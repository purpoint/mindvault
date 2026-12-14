const sharp=require('../../server/node_modules/sharp')
async function variants(bytes){
 const original=await sharp(bytes).resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true}).png().toBuffer()
 const {width,height}=await sharp(original).metadata()
 let seed=20261214;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const {data,info}=await sharp(original).greyscale().raw().toBuffer({resolveWithObject:true})
 for(let i=0;i<data.length;i++){data[i]=Math.max(0,Math.min(255,data[i]+Math.round((random()-.5)*36)));if(random()<.012)data[i]=random()<.5?0:255}
 const noisy=await sharp(data,{raw:info}).blur(.5).jpeg({quality:40}).toBuffer()
 return [{name:'original',bytes:original,angle:0,width,height},{name:'noise',bytes:noisy,angle:0,width,height},{name:'rotated90',bytes:await sharp(original).rotate(90).png().toBuffer(),angle:90,width:height,height:width},{name:'skew7',bytes:await sharp(original).rotate(7,{background:'white'}).png().toBuffer(),angle:7,...await sharp(await sharp(original).rotate(7,{background:'white'}).png().toBuffer()).metadata()}].map(v=>({...v,baseWidth:width,baseHeight:height}))
}
function unrotateBox(b,angle,width,height,outWidth,outHeight){
 const a=-angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
 const points=[[b.x0,b.y0],[b.x1,b.y0],[b.x1,b.y1],[b.x0,b.y1]].map(([x,y])=>{x-=width/2;y-=height/2;return [c*x-s*y+outWidth/2,s*x+c*y+outHeight/2]})
 return {x0:Math.min(...points.map(p=>p[0])),y0:Math.min(...points.map(p=>p[1])),x1:Math.max(...points.map(p=>p[0])),y1:Math.max(...points.map(p=>p[1]))}
}
module.exports={variants,unrotateBox}
