import { localDate } from './pagination';
const clamp = (year:number,month:number,day:number) => {
  const first = new Date(year,month,1);
  return new Date(first.getFullYear(),first.getMonth(),Math.min(day,new Date(first.getFullYear(),first.getMonth()+1,0).getDate()));
};
export function closingDate(now:Date,day:number) {
  const close = clamp(now.getFullYear(),now.getMonth(),day);
  return localDate(now)>localDate(close) ? clamp(now.getFullYear(),now.getMonth()+1,day) : close;
}
export function invoicePeriod(now:Date,day:number) {
  const end=closingDate(now,day);
  const start=clamp(end.getFullYear(),end.getMonth()-1,day);
  start.setDate(start.getDate()+1);
  return {inicio:localDate(start),fim:localDate(end)};
}
type Charge={valor:number;data:string;descricao?:string|null;grupo_recorrente_id?:string|null};
type Payment={valor:number;data:string};
// Future instalments are identified by the description format used by both entry screens.
// Planned recurring expenses are not treated as purchases before their date.
export function cardTotals(charges:Charge[], payments:Payment[], today:string, close:string, initial:number) {
  const cents=(v:number)=>Math.round(Number(v)*100);
  const sum=(rows:{valor:number}[])=>rows.reduce((n,r)=>n+cents(r.valor),0);
  const paid=sum(payments.filter(p=>p.data<=today));
  const open=Math.max(0,cents(initial)+sum(charges.filter(c=>c.data<=close))-paid);
  const future=sum(charges.filter(c=>c.data>close && /Parcela\s+\d+\/\d+\s*$/i.test(c.descricao||'') && !c.grupo_recorrente_id));
  return {open:open/100,committed:Math.max(0,cents(initial)+sum(charges.filter(c=>c.data<=close))-paid+future)/100};
}
