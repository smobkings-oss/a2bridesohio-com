export type FareQuote={subtotalCents:number;surchargePercent:number;surchargeCents:number;totalCents:number;label:string;rideTier:'premium'|'standard'|'value'};
// One authoritative fare rule, based on actual road mileage, not client input.
export function timeSurcharge(_date:string,_time:string){return{percent:0,label:'Standard rate'}}
export function priceTrip(miles:number,_minutesValue:number,airport=false,_date='',_time=''):FareQuote{
 if(!Number.isFinite(miles)||miles<0)throw new Error('Invalid road distance.');
 const totalCents=Math.round(1500+Math.max(0,miles-10)*125);
 const rideTier:FareQuote['rideTier']=airport||miles>=50||totalCents>=7500?'premium':totalCents>=3000||miles>=15?'standard':'value';
 return{subtotalCents:totalCents,surchargePercent:0,surchargeCents:0,totalCents,label:'Standard rate',rideTier}
}
