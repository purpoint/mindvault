function parseMoney(raw){
 let s=String(raw).trim().replace(/^(?:Rp\.?|IDR|USD|EUR|GBP|[$€£₹])\s*/i,'').replace(/\s/g,'')
 if(!/^-?\d[\d.,]*$/.test(s))return null
 if(/^-?\d{1,3}(?:[.,]\d{3})+$/.test(s))s=s.replace(/[.,]/g,'')
 else if(s.includes(',')&&s.includes('.')){const decimal=s.lastIndexOf(',')>s.lastIndexOf('.')?',':'.';s=s.replace(decimal===','?/\./g:/,/g,'').replace(decimal,'.')}
 else if(s.includes(','))s=s.replace(',','.')
 const n=Number(s);return Number.isFinite(n)?n:null
}
module.exports={parseMoney}
