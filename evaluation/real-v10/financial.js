// Preserve source/evidence; exclude rows only when at least one other item survives.
const financial=/^(?:con?total|[o0]tal|sub\s*rest|subtor|sub\s*t[eo]tal|grand\s*total|disc(?:ount)?\s*item|amount|before\s+rounding|items)\b/i
function filterFinancial(lineItems){
 if(lineItems.length<2)return {lineItems,excludedRows:[]}
 const kept=[],excludedRows=[]
 for(const item of lineItems){
  if(financial.test(item.description))excludedRows.push({...item,reason:'Financial or item-count summary; source evidence retained'})
  else kept.push(item)
 }
 return kept.length?{lineItems:kept,excludedRows}:{lineItems,excludedRows:[]}
}
module.exports={filterFinancial}
