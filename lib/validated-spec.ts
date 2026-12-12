import {insightComponents} from './render/insight-catalog';
import type {Spec} from '@json-render/core';
import {explorerCatalog} from './render/catalog';
// Complete only omitted nullable props; never synthesize data or unknown components.
export function validateInsight(input:Spec, options:{researchReport?:boolean}={}):Spec|null {
 try {
  if(!input.root||!input.elements[input.root]||Object.keys(input.elements).length>100)return null;
  const spec=structuredClone(input);
  for(const element of Object.values(spec.elements)){
   const component=explorerCatalog.data.components[element.type as keyof typeof explorerCatalog.data.components];
   if(!component)return null;
   if(Object.hasOwn(insightComponents,element.type)){
    const card=insightComponents[element.type as keyof typeof insightComponents];
    if(!options.researchReport || !card.props.safeParse(element.props).success)return null;
   }
   const props={...element.props};
   for(const [key,field] of Object.entries(component.props.shape))if(!(key in props)&&field.safeParse(null).success)props[key]=null;
   element.props=props;
  }
  if(!explorerCatalog.validate(spec).success)return null;
  const active=new Set<string>(),visited=new Set<string>();
  const walk=(id:string):boolean=>{if(active.has(id)||!spec.elements[id])return false;if(visited.has(id))return true;active.add(id);for(const child of spec.elements[id]!.children??[])if(!walk(child))return false;active.delete(id);visited.add(id);return true;};
  return walk(spec.root)?spec:null;
 }catch{return null;}
}
