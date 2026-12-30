import {makeAtlas} from './atlas.js?v=1.1.0';
let index;
async function load(){
    const response=await fetch(new URL('./catalog.json?v=1.1.0',import.meta.url),{mode:'same-origin',credentials:'same-origin'});
    if(!response.ok)throw new Error('读取本地资料失败 '+response.status);
    return makeAtlas(await response.json());
}
self.onmessage=async ({data:{id,messages,meta}})=>{
    try{
        const select=await (index??=load());
        self.postMessage({id,entries:select(messages,meta)});
    }catch(err){
        self.postMessage({id,error:String(err.message)});
    }
};
