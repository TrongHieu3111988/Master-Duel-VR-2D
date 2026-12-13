import type {createLocalDuel} from './local-duel.mjs'
type Seat='a'|'y'
type Deck={main:string[],extra:string[],name?:string}
type Duel=ReturnType<typeof createLocalDuel>
type Base={seat:Seat,version:number}
export type Request={op:'start',viewer:Seat,deckY:Deck,deckA:Deck,first:Seat,level:0|1|2|3,shared:boolean}
 | (Base & ({op:'think'|'resign'|'reveal'}|{op:'choose',id:number}))
export type Frame=Base & {locked:boolean,seq:number,events:ReturnType<Duel['events']>,view:ReturnType<Duel['view']>|null}
export declare function session():{readonly mode:'Inline'|'Worker',send(message:Request):Promise<Frame>,close():void}
