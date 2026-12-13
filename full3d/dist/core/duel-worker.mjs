import {authority} from './authority.mjs'
const dispatch=authority()
self.onmessage=({data})=>{
 try{self.postMessage({value:dispatch(data)})}
 catch(err){self.postMessage({error:err.message})}
}
