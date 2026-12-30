import {mountEditor,getEdits} from './editor.js?v=1.1.0';
// Only listen to the host's World Info load event. No keyboard handlers, timers for polling, or DOM observers.
const api=globalThis.SillyTavern;
const ctx=api?.getContext?.();
const hook=(ctx?.eventTypes??ctx?.event_types)?.WORLDINFO_ENTRIES_LOADED;
const version='1.1.0';
mountEditor(api,version);
const label='霍格沃茨夜话';
const book=label+'·按需资料 '+version;
// Only associate each host request with the original card and chat.
// The two listeners can run in either order or in parallel.
const scope=Symbol.for('sillytavern.night.lore-owners.v1');
const owners=globalThis[scope]??=new WeakMap();
let worker,serial=0,told=false,failed=false;
const pending=new Map();
function inform(ok,s){
    if(ok? told : failed)return;
    if(ok)told=true;else failed=true;
    console[ok?'info':'warn']('['+label+'] '+s);
    globalThis.toastr?.[ok?'info':'warning']?.(s,label);
}
// The first release used a general portable marker. Match only its original
// packed book using a format fingerprint, never a character's display name.
let knownLegacy;
function matches(ext){
    if(!ext)return false;
    if(ext.hogwarts_night==='school-zh-v1')return !ext.teyvat_night;
    if(ext.hogwarts_night||ext.teyvat_night!=='portable-zh-v1')return false;
    const data=ext.night_atlas;
    if(typeof data!=='string'||data.length!==158856)return false;
    if(data===knownLegacy)return true;
    let hash=2166136261;
    for(let i=0;i<data.length;i++)hash=Math.imul(hash^data.charCodeAt(i),16777619);
    if((hash>>>0)!==572693776)return false;
    knownLegacy=data;
    return true;
}

function active(c){
    if(!c || (c.groupId!=null && c.groupId!=='' && c.groupId!==false) || c.characterId==null)return false;
    return matches(c.characters?.[c.characterId]?.data?.extensions);
}
function sameChat(c,owner){
    return owner.id===c.characterId && owner.chat===c.chatId && owner.group===c.groupId &&
        owner.avatar===c.characters?.[c.characterId]?.avatar && owner.thread===c.chat;
}
function stop(){
    worker?.terminate();worker=undefined;
    for(const q of pending.values()){clearTimeout(q.timer);q.resolve(null);}
    pending.clear();
}
function fail(){
    stop();
    inform(false,'未能读取随行世界书。请在扩展管理中确认「霍格沃茨夜话」安装完整，更新后刷新页面。');
}
function query(messages,meta){
    if(!worker){
        worker=new Worker(new URL('./worker.js?v=1.1.0',import.meta.url),{type:'module',name:'HogwartsNight'});
        const current=worker;
        worker.onerror=()=>{if(current===worker)fail();};
        worker.onmessageerror=worker.onerror;
        worker.onmessage=({data})=>{
            if(current!==worker)return;
            if(data.error){fail();return;}
            const item=pending.get(data.id);
            if(!item)return;
            pending.delete(data.id);
            clearTimeout(item.timer);
            item.resolve(data.entries);
        };
    }
    const id=++serial;
    return new Promise(resolve=>{
        const timer=setTimeout(fail,10000);
        pending.set(id,{resolve,timer});
        worker.postMessage({id,messages,meta:{...meta,edits:getEdits()}});
    });
}
function lastMessages(c){
    const list=[],chat=c.chat??[],roles=[];
    for(let i=chat.length-1;i>=0 && list.length<24;i--){
        const m=chat[i];
        if(!m || m.is_system || typeof m.mes!=='string' || !m.mes.trim())continue;
        const text=m.mes;
        list.push(list.length>=4&&text.length>2200?text.slice(0,650)+'…'+text.slice(-1550):text);
        roles.push(m.is_user===false?'a':'u');
    }
    return {messages:list.reverse(),meta:{mask:roles.reverse().join('')}};
}
async function onLore(payload){
    if(!Array.isArray(payload?.characterLore))return;
    const c=api.getContext();
    const selected=active(c);
    let owner=owners.get(payload);
    if(!owner){
        // Hold only the array identity here, never traverse a different card's messages.
        const ext=c.characters?.[c.characterId]?.data?.extensions;
        const thread=selected||ext?.teyvat_night||ext?.hogwarts_night?c.chat:null;
        owner={id:c.characterId,chat:c.chatId,group:c.groupId,avatar:c.characters?.[c.characterId]?.avatar,thread};
        owners.set(payload,owner);
    }
    // Wrong card, unrelated character or group: no message scan and no data fetch.
    if(!selected){
        if(worker)stop();
        told=failed=false;
        return;
    }
    if(!sameChat(c,owner)||failed)return;
    const duplicate=()=>payload.characterLore.some(entry=>entry.world===book||entry.world==='随行图志·按需资料 3.3.0');
    if(duplicate())return;
    const {messages,meta}=lastMessages(c);
    try{
        const rows=await query(messages,meta);
        const now=api.getContext();
        if(!rows || !active(now) || !sameChat(now,owner) || duplicate())return;
        const current=lastMessages(now);
        if(current.meta.mask!==meta.mask||current.meta.persona!==meta.persona||current.messages.length!==messages.length || current.messages.some((x,i)=>x!==messages[i]))return;
        for(const row of rows){
            payload.characterLore.push({
                uid:row.uid,world:book,comment:row.comment,content:row.content,order:row.order,
                position:1,constant:true,key:[],keysecondary:[],selective:false,
                excludeRecursion:true,preventRecursion:true,delayUntilRecursion:false,
                probability:100,useProbability:false,disable:false,ignoreBudget:false,
                group:'',scanDepth:1,matchWholeWords:false,displayIndex:row.uid,
            });
        }
        const scene=rows.find(r=>r.comment.startsWith('互动｜'))?.comment.slice(3);
        const cast=rows.filter(r=>r.comment.startsWith('人物｜')).map(r=>r.comment.slice(3)).slice(0,3);
        inform(true,'随行世界书已就绪（'+version+'）。本次匹配 '+rows.length+' 条。'+(scene?'当前场景 '+scene+'。':'')+(cast.length?'人物 '+cast.join('、'):''));
    }catch{fail();}
}
if(ctx?.eventSource && hook){
    ctx.eventSource.on(hook,onLore);
}else{
    inform(false,'当前酒馆缺少世界书加载事件，请更新酒馆。');
}
