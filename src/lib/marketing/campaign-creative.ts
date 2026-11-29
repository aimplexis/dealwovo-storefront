import {editorialTopics} from "./editorial-discovery";
import {validCreative,formats,type Creative} from "./visual-template";
const mapping:Record<string,Creative["theme"]>={unexpected:"essentials",easier:"essentials",discover:"tech",luxuries:"essentials",guides:"essentials",moments:"gifts",weekend:"essentials",seasonal:"holiday"};
export function campaignCreative(topicKey:string,mode:string){
 if(mode!=="internal")return null;
 const topic=editorialTopics.find(t=>t.key===topicKey);
 if(!topic)return null;
 const theme=mapping[topic.key];
 const graphics=(["square","portrait","story","landscape"] as const).map(format=>({format,dimensions:formats[format],legacyTemplate:validCreative(theme,format,"cream")!,studioHref:"/admin/marketing/visual?theme="+theme+"&format="+format+"&palette=cream"}));
 return {topic:topic.key,title:topic.label,destination:topic.href,graphics,brand:{background:"#151625",surface:"#222330",text:"#F7F7FA",accent:"#7350CE",secondary:"#29223B",highlight:"#D93B82"},storyboard:[{start:0,end:4,visual:"Original typography or licensed lifestyle footage; introduce the shopping problem.",voiceover:topic.hook},{start:4,end:21,visual:"Illustrate the advice with original graphics or licensed generic scenes; no implied product test.",voiceover:topic.body},{start:21,end:27,visual:"Dealwovo brand end card and editorial destination.",voiceover:topic.cta+" at Dealwovo.com."}],videoFormat:"9:16 editorial short; target 27 seconds, verify narration timing",reviewRequired:true as const,publicationAllowed:false as const,modelCalls:0,review:"Confirm footage rights, readable captions, narration timing, destination and claims. Legacy SVG templates retain their original palette; new production briefs use the approved palette. No rendered video or AI-generated image is included."};
}
