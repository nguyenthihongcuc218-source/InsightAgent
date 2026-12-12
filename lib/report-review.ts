import type {Spec} from "@json-render/core";

export type Decision = "pending" | "confirmed" | "rejected";
export type ReviewState = { order:string[]; decisions:Record<string,Decision> };

export function reviewItems(spec:Spec) {
  return (spec.elements[spec.root]?.children ?? []).flatMap(themeId=>{
    const theme=spec.elements[themeId];
    if(theme?.type!=="FeedbackTheme") return [];
    const children=theme.children ?? [];
    const opportunityId=children.find(id=>spec.elements[id]?.type==="OpportunityCard");
    return opportunityId && children.some(id=>spec.elements[id]?.type==="EvidenceCard")
      ? [{themeId,opportunityId}] : [];
  });
}

// Keep rejected items' old positions in the underlying order so a decision is reversible.
export function activeOrder(state:ReviewState) {
  return state.order.filter(id=>state.decisions[id]!=="rejected");
}
export function moveOpportunity(state:ReviewState,id:string,direction:-1|1):ReviewState {
  const active=activeOrder(state);
  const rank=active.indexOf(id);
  const other=active[rank+direction];
  if(rank<0 || !other) return state;
  return {...state,order:state.order.map(key=>key===id?other:key===other?id:key)};
}

export function reviewedSpec(spec:Spec,items:ReturnType<typeof reviewItems>,state:ReviewState):Spec {
  const root=spec.elements[spec.root]!;
  const themes=new Map(items.map(item=>[item.opportunityId,item.themeId]));
  const slots=new Set(themes.values());
  const ordered=[...activeOrder(state),...state.order.filter(id=>state.decisions[id]==="rejected")];
  let next=0;
  const children=root.children!.map(id=>slots.has(id)?themes.get(ordered[next++]!)!:id);
  const elements={...spec.elements,[spec.root]:{...root,children}};
  for(const {opportunityId} of items){
    const original=elements[opportunityId]!;
    elements[opportunityId]={...original,props:{...original.props,reviewKey:opportunityId}};
  }
  return {...spec,elements};
}
