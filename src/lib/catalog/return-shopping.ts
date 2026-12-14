import {readPreferences,type Preferences} from "./discovery-preferences";
import {readSaved,type SavedProduct} from "./wishlist";
/** Browser-local return shopping summary. Counts saved targets, never claims they have been met. */
export function returnShoppingEdit(prefs:Preferences,saved:readonly SavedProduct[]){
 const safe=readPreferences(JSON.stringify(prefs)),items=readSaved(JSON.stringify(saved));
 return {savedCount:items.length,targetCount:items.filter(i=>i.targetCents!==undefined).length,budgetHref:"/shop?"+new URLSearchParams({budget:safe.budget}).toString()+"#verified-offers"};
}
