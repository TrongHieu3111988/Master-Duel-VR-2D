import {env} from './core-env.mjs'
import {engine} from '../dist/core/ocg.mjs'
import {decide} from '../dist/core/choices.mjs'
for(let seed=1;seed<=Number(process.argv[2]||1);seed++){
 let game
 try{
 game=engine(env,seed)
 for(let i=0;i<800&&!game.result;i++){
  const p=game.current,a=decide(game.actions(p),i)
  if(process.env.DEBUG)console.log(i,p,game.diagnostics().request,a.label,JSON.stringify(game.view(p).events))
  game.submit(p,a.id)
 }
 console.log(seed,JSON.stringify(game.diagnostics()))
 }catch(e){console.log(seed,'FAIL',e.message.slice(0,300),game?.diagnostics().step)}
 finally{game?.close()}
}
